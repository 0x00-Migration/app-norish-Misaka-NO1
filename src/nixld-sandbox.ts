import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';

const NIX_LD_DIR = '/run/current-system/sw/share/nix-ld/lib';
const STANDARD_LOADER = '/lib64/ld-linux-x86-64.so.2';

function unescapeMountField(raw: string): string {
  return raw.replace(/\\([0-7]{3})/g, (_, oct: string) => String.fromCharCode(Number.parseInt(oct, 8)));
}

/** Finds the filesystem type of the longest matching mount point in /proc/self/mountinfo. */
export function mountTypeForPath(targetPath: string, mountInfoText: string): string | null {
  const normalized = posix.resolve(targetPath);
  let bestLength = -1;
  let bestType: string | null = null;
  for (const line of mountInfoText.split('\n')) {
    if (!line.trim()) continue;
    const sep = line.indexOf(' - ');
    if (sep === -1) continue;
    const left = line.slice(0, sep).split(' ');
    const right = line.slice(sep + 3).split(' ');
    if (left.length < 5 || right.length < 1) continue;
    const mountPoint = unescapeMountField(left[4]);
    const fsType = right[0];
    const matches = mountPoint === '/'
      ? normalized.startsWith('/')
      : normalized === mountPoint || normalized.startsWith(mountPoint + '/');
    if (matches && mountPoint.length > bestLength) {
      bestLength = mountPoint.length;
      bestType = fsType;
    }
  }
  return bestType;
}

/**
 * Some acdes sandboxes mount an ephemeral tmpfs over $HOME without bind-mounting
 * ACDE_APP_DATA, while binding XDG_CACHE_HOME (~/.cache/acde/apps/<id>) to disk.
 * Fall back to a persistent subdirectory under XDG_CACHE_HOME when that happens.
 */
export function resolvePersistentDataRoot(
  dataRoot: string,
  xdgCacheHome: string | undefined,
  readMountInfo: () => string = () => readFileSync('/proc/self/mountinfo', 'utf8'),
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = process.env,
): string {
  if (platform !== 'linux') return dataRoot;
  let mountInfo: string;
  try {
    mountInfo = readMountInfo();
  } catch {
    return dataRoot;
  }
  const dataFs = mountTypeForPath(dataRoot, mountInfo);
  if (dataFs !== 'tmpfs') return dataRoot;
  const cacheCandidates = [
    xdgCacheHome,
    env.HOME && env.ACDE_APP_ID ? posix.join(env.HOME, '.cache/acde/apps', env.ACDE_APP_ID) : undefined,
  ];
  for (const candidate of cacheCandidates) {
    if (!candidate) continue;
    const cacheFs = mountTypeForPath(candidate, mountInfo);
    if (cacheFs && cacheFs !== 'tmpfs') return join(candidate, 'app-data');
  }
  return dataRoot;
}

export function shouldReexecForNixLd(
  exists: (path: string) => boolean,
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
): boolean {
  return (
    platform === 'linux'
    && !env.NORISH_NIXLD_REEXEC
    && !exists(STANDARD_LOADER)
    && exists(NIX_LD_DIR)
  );
}

export function nixLdLibraryPath(existing?: string): string {
  return [NIX_LD_DIR, existing].filter(Boolean).join(':');
}
