import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { expect, it, vi } from "vitest";
import { verifyRelease } from "./validate-marketplace.mjs";

it("loads the pinned TypeScript parser with the validator's frozen dependencies", () => {
  // 在真实 Node 子进程加载跨仓模块，避免 Vite 的自动扩展名解析掩盖错误。
  const probe = `
    import { loadDesktopParser } from './scripts/validate-marketplace.mjs';
    const parser = await loadDesktopParser(process.argv[1]);
    console.log(JSON.stringify([parser.compareAppVersions('0.1.2', '0.1.1') > 0, typeof parser.loadMarketplaceCatalog]));
  `;
  const stdout = execFileSync(process.execPath, ["--input-type=module", "-e", probe, process.env.DESKTOP_ROOT ?? "../tengen"], { encoding: "utf8" });
  expect(JSON.parse(stdout)).toEqual([true, "function"]);
});

const release = {
  version: "0.1.0",
  artifact: {
    url: "https://github.com/tengen-agent/tengen-plugin-demo/releases/download/v0.1.0/demo-0.1.0.tengenpkg",
    sha256: createHash("sha256").update("verified").digest("hex"),
  },
};

it("refuses unexpected release paths before downloading", async () => {
  const download = vi.fn();
  await expect(verifyRelease("another", release, download)).rejects.toThrow("Unexpected release URL");
  expect(download).not.toHaveBeenCalled();
});

it("accepts only successful downloads with the expected SHA-256", async () => {
  await expect(verifyRelease("demo", release, async () => new Response("verified"))).resolves.toBeUndefined();
  await expect(verifyRelease("demo", release, async () => new Response("modified"))).rejects.toThrow("SHA-256 mismatch");
  await expect(verifyRelease("demo", release, async () => new Response(null, { status: 404 }))).rejects.toThrow("HTTP 404");
});
