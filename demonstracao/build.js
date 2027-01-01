import { cpSync, writeFileSync, rmSync } from 'node:fs';
const origin = process.env.DEMO_API_ORIGIN?.trim() || '';
if (
  origin &&
  (new URL(origin).origin !== origin || !origin.startsWith('https://'))
)
  throw Error('Use uma origem HTTPS sem caminho em DEMO_API_ORIGIN.');
rmSync('dist', { recursive: true, force: true });
cpSync('web', 'dist', { recursive: true });
writeFileSync(
  'dist/config.js',
  'export const api = ' + JSON.stringify(origin) + ';\n',
);
cpSync('LICENSE', 'dist/LICENSE.txt');
const pkg = 'node_modules/cesium/';
for (const item of ['Cesium.js', 'Assets', 'ThirdParty', 'Workers', 'Widgets'])
  cpSync(pkg + 'Build/Cesium/' + item, 'dist/cesium/' + item, {
    recursive: true,
  });
for (const item of ['LICENSE.md', 'ThirdParty.json', 'ThirdParty.extra.json'])
  cpSync(pkg + item, 'dist/cesium/' + item);
