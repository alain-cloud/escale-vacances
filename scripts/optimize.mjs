import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
const check = process.argv.includes('--check');
for (const [input, output, banner] of [
  ['js/app.js', 'js/app.min.js'],
  ['css/styles.css', 'css/styles.min.css'],
  [
    'node_modules/qrcode-generator/dist/qrcode.mjs',
    'js/components/qr36.js',
    {
      js: '/*! QR Code Generator, Copyright (c) 2009 Kazuhiko Arase. MIT license, see docs/qr-license.txt */',
    },
  ],
]) {
  const {
    outputFiles: [file],
  } = await build({
    entryPoints: [input],
    outfile: output,
    write: false,
    format: 'esm',
    target: 'es2022',
    minify: true,
    banner,
  });
  if (check) {
    if ((await readFile(output, 'utf8')) !== file.text)
      throw Error('Run npm run optimize to refresh ' + output);
  } else await writeFile(output, file.contents);
}
