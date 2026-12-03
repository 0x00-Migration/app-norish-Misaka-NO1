import assert from 'node:assert/strict';
import test from 'node:test';
import { mountTypeForPath, nixLdLibraryPath, resolvePersistentDataRoot, shouldReexecForNixLd } from '../src/nixld-sandbox.ts';

const SAMPLE_MOUNTINFO = [
  '592 574 0:67 / /home/tester rw,nosuid,nodev,relatime - tmpfs tmpfs rw,mode=755,inode64',
  '593 592 254:2 /home/tester/.cache/acde/apps/norish /home/tester/.cache/acde/apps/norish rw,nosuid,nodev,relatime master:1 - acfs /dev/vda2 rw,branch=main',
  '594 592 254:2 /home/tester/.local/share/acde/storage/app-norish /home/tester/.local/share/acde/storage/app-norish rw,nosuid,nodev,relatime master:1 - acfs /dev/vda2 rw,branch=main',
].join('\n');

test('mountTypeForPath picks the longest matching mount point', () => {
  assert.equal(mountTypeForPath('/home/tester/.local/share/acde/apps/norish', SAMPLE_MOUNTINFO), 'tmpfs');
  assert.equal(mountTypeForPath('/home/tester/.cache/acde/apps/norish', SAMPLE_MOUNTINFO), 'acfs');
  assert.equal(mountTypeForPath('/home/tester/.local/share/acde/storage/app-norish/cookies.sqlite3', SAMPLE_MOUNTINFO), 'acfs');
});

test('resolvePersistentDataRoot falls back to XDG_CACHE_HOME or HOME cache only when ACDE_APP_DATA is on tmpfs', () => {
  const original = '/home/tester/.local/share/acde/apps/norish';
  const cache = '/home/tester/.cache/acde/apps/norish';
  const expected = cache.replaceAll('/', process.platform === 'win32' ? '\\' : '/') + (process.platform === 'win32' ? '\\app-data' : '/app-data');
  assert.equal(resolvePersistentDataRoot(original, cache, () => SAMPLE_MOUNTINFO, 'linux'), expected);
  assert.equal(resolvePersistentDataRoot(original, undefined, () => SAMPLE_MOUNTINFO, 'linux', { HOME: '/home/tester', ACDE_APP_ID: 'norish' }), expected);
  const realMountInfo = '100 1 8:1 / /home/tester rw - ext4 /dev/sda1 rw\n';
  assert.equal(resolvePersistentDataRoot(original, cache, () => realMountInfo, 'linux'), original);
  assert.equal(resolvePersistentDataRoot(original, cache, () => SAMPLE_MOUNTINFO, 'win32'), original);
});

test('shouldReexecForNixLd triggers only on Linux without /lib64 loader and with nix-ld lib dir', () => {
  const nixSandbox = (path: string) => path === '/run/current-system/sw/share/nix-ld/lib';
  const standardLinux = (path: string) => path === '/lib64/ld-linux-x86-64.so.2';
  assert.equal(shouldReexecForNixLd(nixSandbox, {}, 'linux'), true);
  assert.equal(shouldReexecForNixLd(nixSandbox, { NORISH_NIXLD_REEXEC: '1' }, 'linux'), false);
  assert.equal(shouldReexecForNixLd(standardLinux, {}, 'linux'), false);
  assert.equal(shouldReexecForNixLd(nixSandbox, {}, 'win32'), false);
  assert.equal(nixLdLibraryPath('/custom/lib'), '/run/current-system/sw/share/nix-ld/lib:/custom/lib');
});
