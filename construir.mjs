// Compila el motor 3D (src/mundo + three.js) en un único archivo: vendor/mundo.js
// Solo hace falta ejecutarlo si cambias algo dentro de src/mundo:   node construir.mjs
import { build } from 'esbuild';

await build({
  entryPoints: ['src/mundo/index.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2020',
  legalComments: 'none',
  outfile: 'vendor/mundo.js',
});
console.log('✔ vendor/mundo.js generado');
