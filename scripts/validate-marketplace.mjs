import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// 保留固定提交的 Desktop 实现作为唯一解析器。只对它的源码恢复 TS 的 .js → .ts
// 引用，并从校验工程解析运行依赖，不要求另一个仓库预先安装整套工作区。
export async function loadDesktopParser(desktopRoot) {
  const root = `${pathToFileURL(resolve(desktopRoot, "apps/desktop/src/main")).href}/`;
  const modules = `${root}abilities/open-marketplace/`;
  const hooks = registerHooks({
    load(url, context, nextLoad) {
      if (!url.startsWith(root) || !url.endsWith(".ts")) return nextLoad(url, context);
      // Desktop 使用构造器参数属性，Node 24 默认的 strip-only 模式不能处理。
      const source = stripTypeScriptTypes(readFileSync(new URL(url), "utf8"), { mode: "transform", sourceUrl: url });
      return { format: "module", source, shortCircuit: true };
    },
    resolve(specifier, context, nextResolve) {
      if (context.parentURL?.startsWith(root)) {
        if (specifier === "adm-zip" || specifier === "zod") {
          return nextResolve(specifier, { ...context, parentURL: import.meta.url });
        }
        if (specifier.startsWith(".") && specifier.endsWith(".js")) {
          return nextResolve(`${specifier.slice(0, -3)}.ts`, context);
        }
      }
      return nextResolve(specifier, context);
    },
  });
  try {
    const { parseMarketplaceManifest } = await import(`${modules}marketplace-schema.ts`);
    const { loadMarketplaceCatalog } = await import(`${modules}marketplace-catalog.ts`);
    const { compareAppVersions } = await import(`${modules}marketplace-compatibility.ts`);
    return { parseMarketplaceManifest, loadMarketplaceCatalog, compareAppVersions };
  } finally {
    hooks.deregister();
  }
}

export async function verifyRelease(slug, release, download = fetch) {
  const { version, artifact } = release;
  const url = new URL(artifact.url);
  const file = `${slug}-${version}.tengenpkg`;
  if (url.origin !== "https://github.com" || url.search ||
      !/^\/tengen-agent\/tengen-plugin-[a-z0-9-]+\/releases\/download\//.test(url.pathname) ||
      !url.pathname.endsWith(`/releases/download/v${version}/${file}`)) {
    throw new Error(`Unexpected release URL for ${slug}@${version}`);
  }
  const response = await download(url, { signal: AbortSignal.timeout(90000) });
  if (!response.ok || !response.body) throw new Error(`${file}: HTTP ${response.status}`);
  const hash = createHash("sha256");
  for await (const chunk of response.body) hash.update(chunk);
  if (hash.digest("hex") !== artifact.sha256) throw new Error(`${file}: SHA-256 mismatch`);
  console.log(`Verified ${file}`);
}

if (import.meta.main) {
  const [desktopRoot, base] = process.argv.slice(2);
  if (!desktopRoot || !/^[0-9a-f]{40}$/.test(base)) {
    throw new Error("Usage: node scripts/validate-marketplace.mjs <desktop-repo> <previous-commit-sha>");
  }
  const { parseMarketplaceManifest, loadMarketplaceCatalog, compareAppVersions } = await loadDesktopParser(desktopRoot);
  const manifest = parseMarketplaceManifest(JSON.parse(readFileSync(".tengen/marketplace.json", "utf8")));
  const catalog = loadMarketplaceCatalog(process.cwd(), manifest);
  const previous = JSON.parse(execFileSync("git", ["show", `${base}:.tengen/marketplace.json`], { encoding: "utf8" })).marketplaceVersion;
  // Desktop fingerprints the whole archive, including documentation and CI files.
  if (compareAppVersions(manifest.marketplaceVersion, previous) <= 0) {
    throw new Error(`marketplaceVersion must increase from ${previous}, got ${manifest.marketplaceVersion}`);
  }

  // The resolved catalog also includes plugins distributed exclusively as bundle members.
  for (const ability of catalog.abilities) {
    if (ability.type !== "plugin") continue;
    if (!ability.releases?.length) throw new Error(`Missing releases for ${ability.slug}`);
    for (const release of ability.releases) await verifyRelease(ability.slug, release);
  }
  console.log(`Marketplace ${manifest.marketplaceVersion}: ${catalog.listedSlugs.size} listed, ${catalog.abilities.length} resolved`);
}
