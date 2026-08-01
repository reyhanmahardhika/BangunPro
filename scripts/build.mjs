import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve('.');
const dist = resolve('dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const item of ['index.html', 'manifest.webmanifest', 'sw.js', 'offline.html', 'src', 'public']) {
  await cp(resolve(root, item), resolve(dist, item), { recursive: true });
}

const packageInfo = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
await writeFile(resolve(dist, 'version.json'), `${JSON.stringify({ version: packageInfo.version }, null, 2)}\n`, 'utf8');

console.log('Build selesai: folder dist/ siap di-deploy.');
