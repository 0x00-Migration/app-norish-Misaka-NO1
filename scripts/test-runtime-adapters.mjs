import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const [runtimeArg, fixtureArg, baselineArg, reportArg] = process.argv.slice(2);
if (!runtimeArg || !fixtureArg) throw Error('Pass an isolated runtime/norish directory and a HEIC fixture file.');
const runtime = resolve(runtimeArg);
const requireRuntime = createRequire(join(runtime, 'packages/shared-server/package.json'));
const converterPath = requireRuntime.resolve('heic-convert');
const converterMetadata = JSON.parse(readFileSync(join(dirname(converterPath), 'package.json'), 'utf8'));
assert.equal(converterMetadata.version, '2.1.0-dopame.1');
assert.equal(converterMetadata.license, 'AGPL-3.0-only');
const convert = requireRuntime('heic-convert');
const sharp = requireRuntime('sharp');
const fixture = readFileSync(fixtureArg);
const digest = value => createHash('sha256').update(value).digest('hex');
assert.equal(digest(fixture), '7f8b363e4936c0666a25f64f3a92fda10bd8e5453be4592530b65a55dd98f3f2');
const png = await convert({ buffer: fixture, format: 'PNG' });
const jpeg = await convert({ buffer: fixture, format: 'JPEG', quality: 0.9 });
const pngMeta = await sharp(png).metadata(), jpegMeta = await sharp(jpeg).metadata();
assert.equal(pngMeta.format, 'png'); assert.equal(jpegMeta.format, 'jpeg');
assert.equal(pngMeta.width, jpegMeta.width); assert.equal(pngMeta.height, jpegMeta.height);
assert.ok(pngMeta.width > 0 && pngMeta.height > 0);
const actualPixels = await sharp(png).ensureAlpha().raw().toBuffer();
let referenceComparison = null;
if (baselineArg) {
  const baseline = createRequire(join(resolve(baselineArg), 'packages/shared-server/package.json'))('heic-convert');
  const originalPng = await baseline({ buffer: fixture, format: 'PNG' });
  const originalPixels = await sharp(Buffer.from(originalPng)).ensureAlpha().raw().toBuffer();
  assert.equal(digest(actualPixels), digest(originalPixels), 'PNG pixels changed from the accepted upstream wrapper.');
  const originalJpeg = await baseline({ buffer: fixture, format: 'JPEG', quality: 0.9 });
  const oldJpegPixels = await sharp(Buffer.from(originalJpeg)).removeAlpha().raw().toBuffer();
  const newJpegPixels = await sharp(jpeg).removeAlpha().raw().toBuffer();
  assert.equal(oldJpegPixels.length, newJpegPixels.length);
  let totalError = 0;
  for (let i = 0; i < oldJpegPixels.length; i++) totalError += Math.abs(oldJpegPixels[i] - newJpegPixels[i]);
  const jpegMeanAbsoluteError = totalError / oldJpegPixels.length;
  assert.ok(jpegMeanAbsoluteError < 12, 'JPEG encoders differ beyond the visual tolerance.');
  referenceComparison = { pngPixelsIdentical: true, jpegMeanAbsoluteError };
}
for (let i = 0; i < 3; i++) assert.equal(digest(await convert({ buffer: fixture, format: 'PNG' })), digest(png));
await assert.rejects(convert({ buffer: Buffer.alloc(0), format: 'PNG' }));
await assert.rejects(convert({ buffer: Buffer.from('not a HEIF image'), format: 'PNG' }));
await assert.rejects(convert({ buffer: fixture, format: 'GIF' }));
await assert.rejects(convert({ buffer: fixture, format: 'JPEG', quality: 2 }));
const markers = [];
for (const reactServer of [false, true]) {
  for (const name of ['server-only', 'client-only']) {
    const code = `require(${JSON.stringify(name)})`;
    const result = spawnSync(process.execPath, [...(reactServer ? ['--conditions=react-server'] : []), '-e', code], {
      cwd: join(runtime, 'vendor', name), encoding: 'utf8', timeout: 10000,
    });
    const accepted = result.status === 0;
    assert.equal(accepted, name === 'server-only' ? reactServer : !reactServer);
    markers.push({ name, reactServer, accepted, passed: true });
  }
}
const prohibited = readdirSync(join(runtime, 'node_modules/.bun')).filter(name =>
  /^(?:heic-decode|drizzle-kit)@/.test(name) || /^(?:heic-convert@2\.1\.0|(?:server|client)-only@0\.0\.1)(?:$|\+)/.test(name));
assert.deepEqual(prohibited, [], 'Original unverified wrappers or build-only CLI remain in production.');
const report = { time: new Date().toISOString(), passed: true, fixture: {
  url: 'https://raw.githubusercontent.com/strukturag/libheif/v1.23.5/examples/example.heic', sha256: digest(fixture), redistributedInApplication: false,
}, converterVersion: converterMetadata.version, png: { width: pngMeta.width, height: pngMeta.height, pixelSha256: digest(actualPixels) },
  jpeg: { width: jpegMeta.width, height: jpegMeta.height }, referenceComparison, repeatedConversions: 3,
  invalidInputsRejected: 4, markers, prohibitedProductionPackages: prohibited, bundledFrontendChecked: false };
if (reportArg) writeFileSync(reportArg, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
