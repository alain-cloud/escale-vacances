import {cp, mkdir} from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const bundle = new URL('mobile-web/', root);
await mkdir(bundle, {recursive: true});
for (const path of ['index.html', 'manifest.webmanifest', 'assets', 'css', 'data', 'js']) {
  await cp(new URL(path, root), new URL(path, bundle), {
    recursive: true,
    filter: source => !source.endsWith('.DS_Store') && !source.endsWith('/tests.js')
  });
}
