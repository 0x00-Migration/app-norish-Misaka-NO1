type AuthRouter = { replace(href: string): void; refresh(): void };
let leaving = false;

export function isNativeAuthRuntime(origin = globalThis.location?.origin): boolean {
  return origin === "http://acde.local";
}

/** Keep server-authenticated routes without replacing the native Web thread. */
export async function completeNativeAuthentication(
  router: AuthRouter,
  destination: string,
  refreshSession: () => Promise<boolean>,
): Promise<boolean> {
  if (!isNativeAuthRuntime()) return false;
  if (!(await refreshSession())) throw new Error("The authenticated session could not be confirmed");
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
