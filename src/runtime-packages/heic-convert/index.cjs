// SPDX-License-Identifier: AGPL-3.0-only
// Independent implementation of the JPEG/PNG conversion interface used by Norish.
// Decoder API: https://github.com/catdad-experiments/libheif-js/blob/master/README.md
const sharp = require('sharp');
let decoderModule;

module.exports = async function convert({ buffer, format, quality = 1 }) {
  if (format !== 'JPEG' && format !== 'PNG') throw new TypeError('Expected JPEG or PNG output.');
  if (!Number.isFinite(quality) || quality < 0 || quality > 1) throw new RangeError('Quality must be between zero and one.');
  const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : buffer;
  if (!ArrayBuffer.isView(bytes) || !bytes.byteLength) throw new TypeError('Expected non-empty HEIF bytes.');
  decoderModule ??= Promise.resolve(require('libheif-js/wasm-bundle'));
  const libheif = await decoderModule;
  const decoder = new libheif.HeifDecoder();
  let images = [];
  try {
    images = decoder.decode(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    const image = images.find(item => item.is_primary?.()) ?? images[0];
    if (!image) throw new Error('No image found in HEIF input.');
    const width = image.get_width(), height = image.get_height();
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 || !Number.isSafeInteger(width * height * 4)) {
      throw new Error('Invalid HEIF dimensions.');
    }
    const raw = await new Promise((resolve, reject) => {
      image.display({ width, height, data: new Uint8ClampedArray(width * height * 4) }, result => {
        if (!result) reject(new Error('HEIF decoder could not produce pixels.'));
        else resolve(result);
      });
    });
    const output = sharp(Buffer.from(raw.data.buffer, raw.data.byteOffset, raw.data.byteLength), { raw: { width, height, channels: 4 } });
    return format === 'PNG' ? await output.png().toBuffer() : await output.jpeg({ quality: Math.max(1, Math.round(quality * 100)) }).toBuffer();
  } finally {
    for (const image of images) image.free?.();
    decoder.free?.();
  }
};
