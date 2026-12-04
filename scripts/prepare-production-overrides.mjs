import { cpSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function prepareProductionOverrides(root, target, manifest) {
  const names = ['server-only', 'client-only', 'heic-convert'];
  manifest.overrides = { ...manifest.overrides };
  for (const name of names) {
    const destination = join(target, 'vendor', name);
    mkdirSync(destination, { recursive: true });
    cpSync(join(root, 'src/runtime-packages', name), destination, { recursive: true });
    copyFileSync(join(root, 'LICENSE'), join(destination, 'LICENSE'));
    const metadata = JSON.parse(readFileSync(join(destination, 'package.json'), 'utf8'));
    if (metadata.name !== name || !metadata.version.endsWith('-dopame.1') || metadata.license !== 'AGPL-3.0-only') {
      throw new Error('Invalid local production adapter: ' + name);
    }
    manifest.overrides[name] = `file:./vendor/${name}`;
  }
  writeFileSync(join(target, 'vendor/README.md'), '# Norish Dopame runtime adapters\n\nIndependent implementations maintained in src/runtime-packages in the migration repository. They are not the original npm marker or HEIC wrapper releases. Each has its own version ending -dopame.1 and carries the project AGPL-3.0 text. HEIF decoding remains libheif-js; encoding uses sharp. Both retain their own licenses. The frontend build externalizes heic-convert so the installed implementation is used.\n');
}
