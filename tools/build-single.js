#!/usr/bin/env node
'use strict';

/**
 * Builds dist/what-the-wok.html: one self-contained HTML file
 * (CSS, data/game_data.json, and all ES modules inlined) that runs directly
 * from disk (file://) or any static host with zero external files.
 *
 * Usage: node tools/build-single.js
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const safeScript = (s) => s.replace(/<\/script/gi, '<\\/script');

function stripStaticImports(src) {
  return src.replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
}

function collectExportedNames(src) {
  const names = [];
  for (const m of src.matchAll(/^\s*export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z0-9_$]+)/gm)) {
    names.push(m[1]);
  }
  return Array.from(new Set(names));
}

function stripExportKeywords(src) {
  return src
    .replace(/^\s*export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, '')
    .replace(/^\s*export\s*\{[^}]*\};?\s*$/gm, '');
}

function wrapModule(varName, relPath, importBindings = '', transformFn = null) {
  let src = read(relPath);
  const exportsList = collectExportedNames(src);
  src = stripStaticImports(src);
  src = stripExportKeywords(src);
  if (transformFn) src = transformFn(src);
  return `const ${varName} = (function() {\n${importBindings}\n${src}\nreturn { ${exportsList.join(', ')} };\n})();`;
}

function build() {
  const css = read('css/style.css');
  const gameDataObj = JSON.parse(read('data/game_data.json'));
  const gameDataJson = JSON.stringify(gameDataObj);

  const engineBundle = wrapModule('__engine', 'js/engine.js');
  const artBundle = wrapModule('__art', 'js/art.js');
  const audioBundle = wrapModule('__audio', 'js/audio.js');

  const uiExportsFromEngine = collectExportedNames(read('js/engine.js'));
  const uiBundle = wrapModule(
    '__ui',
    'js/ui.js',
    `const { ${uiExportsFromEngine.join(', ')} } = __engine;`
  );

  const uiExports = collectExportedNames(read('js/ui.js'));
  const mainBundle = wrapModule(
    '__main',
    'js/main.js',
    `const { ${uiExportsFromEngine.join(', ')} } = __engine;\nconst { ${uiExports.join(', ')} } = __ui;`,
    (src) => {
      // Replace loadGameData() and fetchRemoteGameMeta() with offline single-file versions
      let out = src.replace(
        /function loadGameData\(\)\s*\{[\s\S]*?\n\}/,
        'function loadGameData() {\n  return Promise.resolve(window.__GAME_DATA__);\n}'
      );
      out = out.replace(
        /function fetchRemoteGameMeta\(\)\s*\{[\s\S]*?\n\}/,
        'function fetchRemoteGameMeta() {\n  return Promise.resolve(null);\n}'
      );
      // Replace dynamic imports of ./art.js and ./audio.js with bundled modules
      out = out.replace(
        /loadOptionalModule\(['"]\.\/art\.js['"],\s*createFallbackArt\)/,
        'Promise.resolve(__art)'
      );
      out = out.replace(
        /loadOptionalModule\(['"]\.\/audio\.js['"],\s*createFallbackAudio\)/,
        'Promise.resolve(__audio)'
      );
      return out;
    }
  );

  const combinedScript = [
    '(function() {',
    '"use strict";',
    engineBundle,
    artBundle,
    audioBundle,
    uiBundle,
    mainBundle,
    '})();'
  ].join('\n\n');

  // Verify bundled JS parses cleanly without syntax errors
  try {
    new Function(combinedScript);
  } catch (err) {
    console.error('[build-single] Syntax error in bundled JS:', err.message);
    process.exit(1);
  }

  let html = read('index.html');
  html = html.replace(
    /<link\s+rel="stylesheet"\s+href="css\/style\.css(?:\?[^"]*)?"\s*\/?>/,
    () => `<style>\n${css}\n</style>`
  );
  html = html.replace(
    /<script\s+type="module"\s+src="js\/main\.js(?:\?[^"]*)?"><\/script>/,
    () => `<script>window.__GAME_DATA__ = ${safeScript(gameDataJson)};</script>\n  <script>\n${safeScript(combinedScript)}\n  </script>`
  );

  // Sanity check: ensure no local asset links remain
  if (/(src|href)="(css|js|data)\//.test(html)) {
    throw new Error('Unresolved local asset reference left in single-file build');
  }
  if (/fetch\(['"]\.\/data\/game_data\.json['"]\)/.test(html)) {
    throw new Error('Unreplaced fetch(game_data.json) left in single-file build');
  }

  const distDir = path.join(ROOT, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const outPath = path.join(distDir, 'what-the-wok.html');
  fs.writeFileSync(outPath, html, 'utf8');
  console.log(`wrote dist/what-the-wok.html (${Buffer.byteLength(html, 'utf8')} bytes)`);
}

build();
