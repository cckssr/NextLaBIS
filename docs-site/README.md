# Documentation site

Builds the Markdown pages in [`docs/`](../docs/index.md) with [Astro Starlight](https://starlight.astro.build/). The pages themselves are not in this package.

```bash
npm install
npm run dev         # preview on http://localhost:4321/NextLaBIS/
npm run check-docs  # links, code paths, module coverage, decision records
npm run build       # full build into dist/
```

Where information belongs and how to write it: [Documentation workflow](../docs/workflows/documentation.md).

## Overrides

`package.json` overrides `css-what`, `css-select` and `domutils`: SVGO 4.1.0, a dependency of Astro, asks for older versions with known vulnerabilities. Remove the overrides once `npm audit` stays clean without them.
