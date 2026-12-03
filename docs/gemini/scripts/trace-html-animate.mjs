import { Acde } from '/opt/acdev/matched-tools/versions/1.2.3/lib/acdev/dist/driver/index.js';

process.chdir('/opt/acdev/norish');
const acde = await Acde.attach({ cwd: process.cwd() });
const rows = (await acde.windows()).filter((w) => w.app === 'norish');
const w4 = rows.find((w) => w.id === 1048579) ?? rows[0];
const app = acde.window({ id: w4.id });
await app.focus();
await new Promise((r) => setTimeout(r, 200));

// Navigate w4 back to '/' cleanly via full load
await acde.evaluate('norish', 'location.assign("/")');
await new Promise((r) => setTimeout(r, 3000));

console.log('ON HOME:', await acde.evaluate('norish', `(() => {
  window.__animateCalls = [];
  const origAnimate = Element.prototype.animate;
  Element.prototype.animate = function(keyframes, options) {
    if (this === document.documentElement || this === document.body) {
      window.__animateCalls.push({
        tag: this.tagName,
        keyframes,
        options,
        stack: new Error().stack,
      });
    }
    return origAnimate.apply(this, arguments);
  };
  return {
    href: location.href,
    htmlStyle: document.documentElement.getAttribute('style'),
    op: getComputedStyle(document.documentElement).opacity,
  };
})()`));

// First try Calendar
await app.getByRole('link', { name: 'Calendar', exact: true }).click();
await new Promise((r) => setTimeout(r, 1500));

console.log('AFTER CALENDAR:', await acde.evaluate('norish', `({
  href: location.href,
  htmlStyle: document.documentElement.getAttribute('style'),
  op: getComputedStyle(document.documentElement).opacity,
  animateCalls: window.__animateCalls,
})`));

// Now try Groceries
await app.getByRole('link', { name: 'Groceries', exact: true }).click();
await new Promise((r) => setTimeout(r, 1500));

console.log('AFTER GROCERIES:', await acde.evaluate('norish', `({
  href: location.href,
  htmlStyle: document.documentElement.getAttribute('style'),
  op: getComputedStyle(document.documentElement).opacity,
  animateCalls: window.__animateCalls,
})`));

process.exit(0);
