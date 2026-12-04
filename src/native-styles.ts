/** Retry only a native page's missing, same-origin Next stylesheet. Never reload the page. */
export function recoverNativeStylesheets() {
  let stopped = false;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const pending = new Set<HTMLLinkElement>();
  const later = (run: () => void, ms: number) => {
    const timer = setTimeout(() => { timers.delete(timer); if (!stopped) run(); }, ms);
    timers.add(timer);
  };
  const state = (value: string) => { document.documentElement.dataset.norishStylesheetRecovery = value; };

  later(() => {
    for (const original of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')) {
      const url = new URL(original.href, location.href);
      if (original.sheet || url.origin !== location.origin || !url.pathname.startsWith('/_next/static/css/')) continue;
      let attempt = 0;
      const retry = () => {
        if (!original.parentNode || original.sheet) return;
        attempt++;
        state('retrying');
        const replacement = document.createElement('link');
        for (const name of ['rel', 'media', 'crossorigin', 'integrity', 'nonce']) {
          const value = original.getAttribute(name);
          if (value !== null) replacement.setAttribute(name, value);
        }
        const next = new URL(url.href);
        next.searchParams.set('norish-style-retry', `${Date.now()}-${attempt}`);
        replacement.href = next.href;
        pending.add(replacement);
        original.parentNode.insertBefore(replacement, original.nextSibling);
        const started = Date.now();
        const check = () => {
          if (original.sheet) {
            replacement.remove(); pending.delete(replacement); state('original-loaded'); return;
          }
          if (replacement.sheet) {
            original.remove(); pending.delete(replacement); state('recovered'); return;
          }
          if (Date.now() - started < 3000) { later(check, 200); return; }
          replacement.remove(); pending.delete(replacement);
          if (attempt < 2) retry();
          else { state('failed'); console.warn('Norish stylesheet could not be loaded after two retries.'); }
        };
        later(check, 200);
      };
      retry();
    }
  }, 3000);

  return () => {
    stopped = true;
    for (const timer of timers) clearTimeout(timer);
    for (const link of pending) { if (!link.sheet) link.remove(); }
  };
}
