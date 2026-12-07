import fs from 'node:fs';
import path from 'node:path';
import AdmZip from 'adm-zip';

const distDir = path.resolve('dist');
if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Error: dist/index.html no existe. Ejecuta "npm run build" primero.');
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf-8'));
const releaseDir = path.resolve('release');
fs.mkdirSync(releaseDir, { recursive: true });

const zip = new AdmZip();
zip.addLocalFolder(distDir, '');

const outZip = path.join(releaseDir, 'nodo-ota-bundle.zip');
zip.writeZip(outZip);

console.log(`✓ Paquete OTA Nodo v${pkg.version} generado en: ${outZip}`);
