import { Acde } from '/opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js';

process.chdir('/opt/acdev/norish');

const acde = await Acde.attach({ cwd: process.cwd() });
const rows = (await acde.windows()).filter((w) => w.app === 'norish');
console.log('NORISH WINDOWS:', JSON.stringify(rows, null, 2));

const expr = `(() => {
  const html = document.documentElement;
  const cs = getComputedStyle(html);
  const rules = [];
  for (const sheet of document.styleSheets) {
    try {
      for (const r of sheet.cssRules) {
        const txt = String(r.cssText || '');
        if (txt.includes('acde-animation') || txt.includes('view-transition')) {
          rules.push(txt.slice(0, 200));
        }
      }
    } catch {}
  }
  return {
    href: location.href,
    readyState: document.readyState,
    htmlStyleAttr: html.getAttribute('style'),
    htmlOpacity: cs.opacity,
    htmlAnimationName: cs.animationName,
    htmlAnimationFillMode: cs.animationFillMode,
    bodyOpacity: getComputedStyle(document.body).opacity,
    bodyTextLen: document.body.innerText.length,
    startViewTransitionNative: typeof document.startViewTransition === 'function'
      ? document.startViewTransition.toString()
      : null,
    vtAndAcdeRules: rules,
  };
})()`;

for (let i = 0; i < rows.length; i++) {
  const row = rows[i];
  const win = acde.window({ id: row.id });
  let info = null;
  let used = null;
  for (const candidate of [`norish#${row.id}`, `norish#${i + 1}`]) {
    try {
      info = await acde.evaluate(candidate, expr);
      used = candidate;
      break;
    } catch (e) {
      // try next
    }
  }
  if (!info && typeof win.evaluate === 'function') {
    info = await win.evaluate(expr);
    used = `window({id:${row.id}})`;
  }
  console.log(`=== WINDOW id=${row.id} ref=${row.ref} via=${used} ===`);
  console.log(JSON.stringify(info, null, 2));
}
process.exit(0);
