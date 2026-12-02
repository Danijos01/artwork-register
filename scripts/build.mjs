import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFile(path.join(root, name), 'utf8');
let html = await read('index.html');
const css = await read('src/style.css');
html = html.replace('<link rel="stylesheet" href="src/style.css">', () => '<style>\n' + css + '\n</style>');
for (const name of ['core', 'app']) {
  const source = (await read(`src/${name}.js`)).replace(/<\/script/gi, '<\\/script');
  // Callbacks preserve literal dollar signs in source files.
  html = html.replace(`<script src="src/${name}.js"></script>`, () => '<script>\n' + source + '\n</script>');
}
await mkdir(path.join(root, 'dist'), { recursive: true });
await writeFile(path.join(root, 'dist', 'Artwork_Register.html'), html);
console.log('Built dist/Artwork_Register.html — one file, no network dependencies.');
