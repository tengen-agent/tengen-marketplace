import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Run from the distribution root. Import the pinned Desktop parser rather than duplicating its schema.
const [desktopRoot, base] = process.argv.slice(2);
if (!desktopRoot || !/^[0-9a-f]{40}$/.test(base)) {
  throw new Error("Usage: bun scripts/validate-marketplace.mjs <desktop-repo> <previous-commit-sha>");
}
const modules = resolve(desktopRoot, "apps/desktop/src/main/abilities/open-marketplace");
const { parseMarketplaceManifest } = await import(pathToFileURL(resolve(modules, "marketplace-schema.ts")).href);
const { loadMarketplaceCatalog } = await import(pathToFileURL(resolve(modules, "marketplace-catalog.ts")).href);
const { compareAppVersions } = await import(pathToFileURL(resolve(modules, "marketplace-compatibility.ts")).href);
const readJson = path => JSON.parse(readFileSync(path, "utf8"));
const manifest = parseMarketplaceManifest(readJson(".tengen/marketplace.json"));
const catalog = loadMarketplaceCatalog(process.cwd(), manifest);
const previous = JSON.parse(execFileSync("git", ["show", `${base}:.tengen/marketplace.json`], { encoding: "utf8" })).marketplaceVersion;
// Desktop fingerprints the whole archive, including documentation and CI files.
if (compareAppVersions(manifest.marketplaceVersion, previous) <= 0) {
  throw new Error(`marketplaceVersion must increase from ${previous}, got ${manifest.marketplaceVersion}`);
}

async function verifyRelease(slug, release) {
  const { version, artifact } = release;
  const url = new URL(artifact.url);
  const file = `${slug}-${version}.tengenpkg`;
  if (url.origin !== "https://github.com" || url.search ||
      !/^\/tengen-agent\/tengen-plugin-[a-z0-9-]+\/releases\/download\//.test(url.pathname) ||
      !url.pathname.endsWith(`/releases/download/v${version}/${file}`)) {
    throw new Error(`Unexpected release URL for ${slug}@${version}`);
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
  if (!response.ok || !response.body) throw new Error(`${file}: HTTP ${response.status}`);
  const hash = createHash("sha256");
  for await (const chunk of response.body) hash.update(chunk);
  if (hash.digest("hex") !== artifact.sha256) throw new Error(`${file}: SHA-256 mismatch`);
  console.log(`Verified ${file}`);
}

// The resolved catalog also includes plugins distributed exclusively as bundle members.
for (const ability of catalog.abilities) {
  if (ability.type !== "plugin") continue;
  if (!ability.releases?.length) throw new Error(`Missing releases for ${ability.slug}`);
  for (const release of ability.releases) await verifyRelease(ability.slug, release);
}
console.log(`Marketplace ${manifest.marketplaceVersion}: ${catalog.listedSlugs.size} listed, ${catalog.abilities.length} resolved`);
