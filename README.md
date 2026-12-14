# tengen-marketplace

Official ability marketplace index and static distribution repository for [Tengen](https://github.com/tengen-agent/tengen).

## Distribution Format

Tengen Desktop reads `.tengen/marketplace.json` (Schema v3) from the `gh-pages` branch. Each marketplace plugin lives in its own standalone repository under `tengen-agent` and publishes immutable `.tengenpkg` GitHub Releases verified by SHA-256.

## Release checks

Bump `marketplaceVersion` whenever the distribution archive changes. Keep existing plugin releases immutable. Use Node.js 24.24.0 and pnpm 12.29.0. From this repository, run `pnpm install --frozen-lockfile --ignore-scripts`, `pnpm run test`, then `pnpm run validate ../tengen "$(git rev-parse origin/gh-pages)"` against the Desktop commit pinned in the validation workflow. The Desktop checkout requires no dependency installation. The check uses the Desktop parser, resolves bundle members, and downloads every referenced plugin to verify SHA-256 without executing it. Wait for validation on `main` before fast-forwarding `gh-pages` to that exact commit.

## Standalone Plugin Repositories

- [`tengen-agent/tengen-plugin-chinese-chess`](https://github.com/tengen-agent/tengen-plugin-chinese-chess) (`chinese-chess` v0.1.0)
- [`tengen-agent/tengen-plugin-cowart`](https://github.com/tengen-agent/tengen-plugin-cowart) (`cowart-tengen` v0.1.0)
- [`tengen-agent/tengen-plugin-global-slot-demo`](https://github.com/tengen-agent/tengen-plugin-global-slot-demo) (`global-slot-demo` v0.1.0)
- [`tengen-agent/tengen-plugin-kanban`](https://github.com/tengen-agent/tengen-plugin-kanban) (`kanban` v0.1.0)
- [`tengen-agent/tengen-plugin-mobile-ui-preview`](https://github.com/tengen-agent/tengen-plugin-mobile-ui-preview) (`mobile-ui-preview` v0.1.0)
- [`tengen-agent/tengen-plugin-security-probe`](https://github.com/tengen-agent/tengen-plugin-security-probe) (`security-probe` v0.1.0)
- [`tengen-agent/tengen-plugin-build-apple-apps`](https://github.com/tengen-agent/tengen-plugin-build-apple-apps) (`build-apple-apps` v0.1.0)
- [`tengen-agent/tengen-plugin-chart-renderer`](https://github.com/tengen-agent/tengen-plugin-chart-renderer) (`chart-renderer` v0.1.0)
- [`tengen-agent/tengen-plugin-cli-proxy-api`](https://github.com/tengen-agent/tengen-plugin-cli-proxy-api) (`cli-proxy-api` v0.1.0)
- [`tengen-agent/tengen-plugin-ego`](https://github.com/tengen-agent/tengen-plugin-ego) (`ego` v0.1.0)
- [`tengen-agent/tengen-plugin-feishu`](https://github.com/tengen-agent/tengen-plugin-feishu) (`feishu` v0.1.0)
- [`tengen-agent/tengen-plugin-generation-speed`](https://github.com/tengen-agent/tengen-plugin-generation-speed) (`generation-speed` v0.1.0)
- [`tengen-agent/tengen-plugin-gh-workbench`](https://github.com/tengen-agent/tengen-plugin-gh-workbench) (`gh-workbench` v0.1.0)
- [`tengen-agent/tengen-plugin-rea`](https://github.com/tengen-agent/tengen-plugin-rea) (`rea` v0.1.0)
- [`tengen-agent/tengen-plugin-shimo`](https://github.com/tengen-agent/tengen-plugin-shimo) (`shimo-reader` v0.1.0)
- [`tengen-agent/tengen-plugin-side-chat`](https://github.com/tengen-agent/tengen-plugin-side-chat) (`side-chat` v0.1.0)
- [`tengen-agent/tengen-plugin-generative-ui`](https://github.com/tengen-agent/tengen-plugin-generative-ui) (`tengen-generative-ui` v0.1.0)
- [`tengen-agent/tengen-plugin-memory`](https://github.com/tengen-agent/tengen-plugin-memory) (`tengen-memory` v0.1.1)
- [`tengen-agent/tengen-plugin-tihu`](https://github.com/tengen-agent/tengen-plugin-tihu) (`tengen-tihu` v0.1.0)
- [`tengen-agent/tengen-plugin-web-access`](https://github.com/tengen-agent/tengen-plugin-web-access) (`web-access` v0.1.0)
- [`tengen-agent/tengen-plugin-xiaohongshu`](https://github.com/tengen-agent/tengen-plugin-xiaohongshu) (`xiaohongshu` v0.1.0)

## License

Apache License 2.0. See [LICENSE](./LICENSE).
