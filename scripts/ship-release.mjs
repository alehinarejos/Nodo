import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const arg = process.argv[2] || 'patch';
const pkgPath = path.resolve('package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));

const [maj, min, pat] = String(pkg.version || '1.0.0')
  .split('.')
  .map((n) => parseInt(n, 10) || 0);

let nextVersion = arg.replace(/^v/i, '');
if (arg === 'patch') nextVersion = `${maj}.${min}.${pat + 1}`;
else if (arg === 'minor') nextVersion = `${maj}.${min + 1}.0`;
else if (arg === 'major') nextVersion = `${maj + 1}.0.0`;

if (!/^\d+\.\d+\.\d+$/.test(nextVersion)) {
  console.error(
    'Uso: npm run ship <patch | minor | major | X.Y.Z>  (ej: npm run ship 1.0.1)'
  );
  process.exit(1);
}

pkg.version = nextVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf-8');
console.log(`✓ package.json actualizado a v${nextVersion}`);

try {
  execSync('git add -A', { stdio: 'inherit' });
  execSync(`git commit -m "release: v${nextVersion}"`, { stdio: 'inherit' });
  execSync(`git tag v${nextVersion}`, { stdio: 'inherit' });
  execSync('git push && git push --tags', { stdio: 'inherit' });
  console.log(
    `🚀 Release v${nextVersion} enviado a GitHub. En ~30 segundos estará disponible por OTA en Mac, Windows e iPhone.`
  );
} catch {
  console.log(
    `\nNota: Cuando tengas configurado tu repositorio git remoto en GitHub, este comando hará commit, tag v${nextVersion} y push automáticamente.`
  );
}
