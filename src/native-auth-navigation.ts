type AuthRouter = { replace(href: string): void; refresh(): void };
let leaving = false;

export function isNativeAuthRuntime(origin = globalThis.location?.origin): boolean {
  return origin === "http://acde.local";
}

/** Keep server-authenticated routes without replacing the native Web thread. */
export function completeNativeAuthentication(router: AuthRouter, destination: string): boolean {
  if (!isNativeAuthRuntime()) return false;
  leaving = false;
  router.replace(destination);
  router.refresh();
  return true;
}

/** The caller has ended the session and cleared its offline data before leaving. */
export function leaveNativeAuthentication(router: AuthRouter, destination: string): void {
  if (leaving) return;
  leaving = true;
  router.replace(destination);
  router.refresh();
}
