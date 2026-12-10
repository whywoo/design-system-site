// Turns tokens/*.tokens.json (DTCG format, same shape Figma's native export uses)
// into site/css/tokens.css. Run with: npm run build
import StyleDictionary from 'style-dictionary';

// Figma exports colors and dimensions as objects. Flatten them to CSS values.
StyleDictionary.registerTransform({
  name: 'dtcg/to-css',
  type: 'value',
  transitive: true,
  filter: (t) => typeof (t.$value ?? t.value) === 'object' || t.$type === 'fontFamily',
  transform: (t) => {
    const v = t.$value ?? t.value;
    if (t.$type === 'fontFamily') {
      const fam = Array.isArray(v) ? v.join(', ') : v;
      return `"${fam}", system-ui, sans-serif`;
    }
    if (v && v.hex) {
      if (v.alpha !== undefined && v.alpha < 1) {
        const [r, g, b] = v.components.map((n) => Math.round(n * 255));
        return `rgba(${r}, ${g}, ${b}, ${v.alpha})`;
      }
      return v.hex.toLowerCase();
    }
    if (v && v.unit !== undefined) return `${v.value}${v.unit}`;
    return v;
  },
});

const transforms = ['attribute/cti', 'name/kebab', 'dtcg/to-css'];

const modes = [
  { mode: 'light', selector: ':root' },
  { mode: 'dark', selector: '[data-theme="dark"]' },
];

for (const { mode, selector } of modes) {
  const sd = new StyleDictionary({
    source: ['tokens/primitives.tokens.json', `tokens/semantic.${mode}.tokens.json`],
    usesDtcg: true,
    log: { verbosity: 'silent' },
    platforms: {
      css: {
        transforms,
        buildPath: 'site/css/',
        files: [
          {
            destination: `tokens.${mode}.css`,
            format: 'css/variables',
            // Primitives only go in the light (base) file; dark only overrides semantics.
            filter: mode === 'light' ? undefined : (t) => !t.filePath.includes('primitives'),
            options: { selector, outputReferences: true },
          },
        ],
      },
    },
  });
  await sd.buildAllPlatforms();
}
console.log('Tokens built -> site/css/tokens.light.css, site/css/tokens.dark.css');
