// Turns tokens/*.tokens.json (DTCG format, same shape Figma's native export uses)
// into site/css/tokens.css. Run with: npm run build
import StyleDictionary from 'style-dictionary';

// Figma exports cross-collection aliases (Semantic -> Primitives) as copied
// values, keeping the link only in $extensions. Turn them back into references
// so a primitive change flows through without re-exporting Semantic.
StyleDictionary.registerPreprocessor({
  name: 'figma/restore-aliases',
  preprocessor: (dictionary) => {
    const walk = (node) => {
      for (const [key, val] of Object.entries(node)) {
        if (!val || typeof val !== 'object' || key.startsWith('$')) continue;
        const target = val.$extensions?.['com.figma.aliasData']?.targetVariableName;
        if ('$value' in val && target) val.$value = `{${target.split('/').join('.')}}`;
        else walk(val);
      }
    };
    walk(dictionary);
    return dictionary;
  },
});

// Figma's native export has no units: every Number variable comes out as
// { "$type": "number", "$value": 16 }. These token groups need px in CSS.
const PX_GROUPS = [['space'], ['radius'], ['font', 'size']];
const startsWith = (path, prefix) => prefix.every((p, i) => path[i] === p);

// Turn token values (hand-written DTCG or Figma export) into CSS values.
StyleDictionary.registerTransform({
  name: 'dtcg/to-css',
  type: 'value',
  transitive: true,
  transform: (t) => {
    const v = t.$value ?? t.value;
    const isFamily = t.$type === 'fontFamily' || startsWith(t.path, ['font', 'family']);
    if (isFamily) {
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
    if (typeof v === 'number') {
      const n = Math.round(v * 1000) / 1000; // Figma exports 1.55 as 1.5499999523
      return PX_GROUPS.some((g) => startsWith(t.path, g)) ? `${n}px` : `${n}`;
    }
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
    preprocessors: ['figma/restore-aliases'],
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
