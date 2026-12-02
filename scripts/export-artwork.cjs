// Run from dicey-mobile with the reference web client installed beside it.
require('tsx/cjs');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { Resvg } = require('@resvg/resvg-js');
const web = createRequire(path.resolve('../dicey/client/package.json'));
const h = web('react').createElement;
const render = web('react-dom/server').renderToStaticMarkup;
const component = (file, name) => web('./src/game/' + file + '.tsx')[name];
const Defs = component('piece/PawnDefs', 'PawnDefs');
const Pawn = component('piece/PawnSvg', 'PawnSvg');
const css = fs.readFileSync('../dicey/client/src/styles/base.css', 'utf8');
function exportImage(name, content, size, theme = 'light', box = '0 0 600 600') {
  const colors = Object.fromEntries(
    [...css.matchAll(new RegExp('--([a-z-]+)-' + theme + ': ([^;]+);', 'g'))].map((m) => [
      m[1],
      m[2],
    ]),
  );
  const svg = render(
    h(
      'svg',
      { xmlns: 'http://www.w3.org/2000/svg', viewBox: box, width: size, height: size },
      ...content,
    ),
  )
    .replace(
      /var\(--([\w-]+),\s*(rgba?\([^)]*\)|[^)]+)\)/g,
      (_, name, fallback) => colors[name] || fallback,
    )
    .replaceAll('system-ui, sans-serif', 'Arial');
  fs.writeFileSync(
    'assets/images/' + name + '.png',
    new Resvg(svg, { font: { defaultFontFamily: 'Arial' } }).render().asPng(),
  );
}
for (const color of ['red', 'green', 'yellow', 'blue']) {
  exportImage(
    'pawn-' + color,
    [h('defs', null, h(Defs)), h(Pawn, { color })],
    96,
    'light',
    '-24 -32 48 48',
  );
  exportImage(
    'pawn-body-' + color,
    [h('defs', null, h(Defs)), h('style', null, '.pawn-shadow { display: none }'), h(Pawn, { color })],
    96,
    'light',
    '-24 -32 48 48',
  );
}
exportImage(
  'pawn-shadow',
  [h('defs', null, h(Defs)), h('style', null, '.pawn-body { display: none }'), h(Pawn, { color: 'blue' })],
  96,
  'light',
  '-24 -32 48 48',
);
