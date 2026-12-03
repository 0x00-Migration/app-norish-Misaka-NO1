import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// A .deb is an ar container, which GNU tar does not read (Windows bsdtar does).
// Extract only its named data member, then let tar handle the compressed tar stream.
export function extractDebData(archive, destination) {
  const bytes = readFileSync(archive);
  if (bytes.toString('ascii', 0, 8) !== '!<arch>\n') throw new Error('Invalid Debian ar archive');
  for (let offset = 8; offset < bytes.length;) {
    if (offset + 60 > bytes.length || bytes.toString('ascii', offset + 58, offset + 60) !== '`\n') {
      throw new Error('Invalid Debian ar member header');
    }
    const name = bytes.toString('ascii', offset, offset + 16).trim().replace(/\/$/, '');
    const sizeText = bytes.toString('ascii', offset + 48, offset + 58).trim();
    const size = Number(sizeText);
    const start = offset + 60;
    if (!/^\d+$/.test(sizeText) || !Number.isSafeInteger(size) || start + size > bytes.length) {
      throw new Error('Invalid Debian ar member size');
    }
    if (/^data\.tar\.(?:gz|xz|zst|bz2)$/.test(name)) {
      const output = join(destination, name);
      writeFileSync(output, bytes.subarray(start, start + size));
      return output;
    }
    offset = start + size + size % 2;
  }
  throw new Error('Debian archive has no supported data.tar member');
}
