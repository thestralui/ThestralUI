# `@thestralui/language-service`

Shared flat-value tooling for editors, ESLint, and `thestralui check`.

The package reads the `.thestralui/thestralui.config.json` artifact emitted by the
compiler. Its entry points project the same grammar into completion,
diagnostic, hover, color, and project-checking APIs:

| entry | purpose |
| --- | --- |
| `@thestralui/language-service` | browser-safe core, document, and extractor APIs |
| `@thestralui/language-service/core` | tooling for one property and value |
| `@thestralui/language-service/document` | tooling mapped to source offsets |
| `@thestralui/language-service/extract-sucrase` | token-stream JSX extraction |
| `@thestralui/language-service/extract-estree` | ESTree JSX extraction |
| `@thestralui/language-service/check` | Node project checker used by `thestralui check` |

Editor integration is owned by the standalone Rust language server in
`@thestralui/lsp`. It speaks standard LSP and does not load TypeScript or install a
tsserver plugin. The VS Code extension is a thin client for the same binary used
by other editors.

```bash
npm install --save-dev @thestralui/lsp
```

For CI and pre-commit checks:

```bash
thestralui check
```
