import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const root = process.cwd();
const dist = join(root, 'dist');

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(join(root, 'src'), dist, { recursive: true });

const version = async (file) => createHash('sha256').update(await readFile(join(dist, file))).digest('hex').slice(0, 12);
const appPath = join(dist, 'app.js');
const app = await readFile(appPath, 'utf8');
await writeFile(appPath, app.replace("'./trivia.js'", `'./trivia.js?v=${await version('trivia.js')}'`));

for (const [page, assets] of [
  ['index.html', ['styles.css', 'app.js', 'suggestions.js']],
  ['admin/index.html', ['admin.css', 'admin.js']],
]) {
  const pagePath = join(dist, page);
  let html = await readFile(pagePath, 'utf8');
  for (const asset of assets) {
    html = html.replaceAll(`${asset}"`, `${asset}?v=${await version(asset)}"`);
  }
  await writeFile(pagePath, html);
}
console.log('Built static site into dist/');
