# Fieldwork Design System Site

A learning prototype: Figma variables → design tokens (JSON) → CSS → live site on GitHub Pages.

```
Figma Variables ──export──▶ tokens/*.tokens.json ──Style Dictionary──▶ site/css/tokens.*.css ──▶ GitHub Pages
        ▲                          │
        └──────── import ──────────┘   (devs edit JSON, designers re-import)
```

## How it fits together

| Folder / file | What it is |
|---|---|
| `tokens/primitives.tokens.json` | Raw values: colors, type scale, spacing, radius. Maps to the Figma collection **Primitives** (1 mode). |
| `tokens/semantic.light.tokens.json` | Purpose-named tokens for light mode. Maps to Figma collection **Semantic**, mode **Light**. |
| `tokens/semantic.dark.tokens.json` | Same tokens, dark mode values. Figma collection **Semantic**, mode **Dark**. |
| `build-tokens.mjs` | Style Dictionary config. Reads the JSON and writes CSS variables. |
| `site/` | The website. Components only use `var(--token)` values. |
| `.github/workflows/deploy.yml` | On every push to `main`: build tokens, deploy to GitHub Pages. |

Token files use the DTCG format (the W3C Design Tokens spec), which is the format Figma's native variable export uses.

## Run it locally

```bash
npm install
npm run dev     # builds tokens, serves site at http://localhost:3000
```

## Change a token (developer flow)

1. Edit a value in `tokens/*.tokens.json`. Example: change `color.cobalt.500` hex.
2. `npm run build` to preview locally.
3. Commit and push to `main` (or open a PR and merge).
4. GitHub Actions rebuilds and deploys. The live site updates in about a minute.

## Change a token (designer flow, Figma Pro)

Figma's Variables REST API is Enterprise-only, so on Pro the sync is a file export, not an automatic pull.

1. In Figma, edit the variable.
2. Export the collection (Local variables > collection menu > Export). Figma gives one JSON file per mode.
3. Replace the matching file in `tokens/` and commit it (GitHub web upload works fine).
4. Push. The site rebuilds.

To bring developer changes back into Figma, import the JSON files into the same collections.

## Rules that keep this working

- Never put a raw hex or px value in `site/css/components.css`. Add or reuse a token instead.
- Components reference **semantic** tokens. Semantic tokens reference **primitives**.
- Keep token names identical in Figma and JSON (`color/bg/surface` in Figma = `color.bg.surface` in JSON).
- Figma exports numbers without units. The build adds `px` to anything under `space`, `radius` and `font.size`, so name new size tokens inside those groups (or add the group to `PX_GROUPS` in `build-tokens.mjs`).
- Typography is stored as separate tokens (family, size, weight, line height), not composite text styles, because Figma's export doesn't cover composite tokens reliably.
