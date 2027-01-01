// Shared look: colours and fonts from the design tokens, plus the few elements every page builds.
// Canvases cannot use var(), so the tokens are read once here. Change data-tone on body and everything follows.
const css = getComputedStyle(document.body);
const token = (name) => css.getPropertyValue('--' + name).trim();

export const C = {
  paper: token('paper'), ink: token('ink'), muted: token('muted'), hover: token('hover'),
  rule: token('rule'), ruleStrong: token('control-rule-strong'),
  data1: token('data-1'), data2: token('data-2'), data3: token('data-3'), data4: token('data-4'), context: token('data-context'),
  ok: token('ok'), warn: token('warn'), danger: token('danger'),
  pink: token('tourmaline-pink'), lime: token('tourmaline'), emerald: token('emerald'), sapphire: token('sapphire'), amethyst: token('amethyst-soft'),
};
export const FONT = `11px ${token('font-mono')}`;
export const fade = (hex, a) => hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
export const stillness = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- value shading: data-3 through stone-900 to data-1, mixed in OKLab ----------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lin = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const gam = (c) => Math.round(255 * Math.max(0, Math.min(1, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
const mul = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const toLab = (c) => mul([[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]],
  mul([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]], c.map(lin)).map(Math.cbrt));
const fromLab = (c) => mul([[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.707614701]],
  mul([[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]], c).map((x) => x ** 3)).map(gam);
const ramp = (hex) => {
  const a = toLab(rgb(token('stone-900'))), b = toLab(rgb(hex));
  return Array.from({ length: 101 }, (_, i) => fromLab(a.map((x, k) => x + (b[k] - x) * i / 100)));
};
const POS = ramp(C.data1), NEG = ramp(C.data3);
export const shade = (v) => (v < 0 ? NEG : POS)[Math.round(Math.min(1, Math.abs(v)) * 100)]; // v from -1 to 1
export const fill = (v) => `rgb(${shade(v)})`;
const lum = (c) => { const [r, g, b] = c.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05; };
const INK = lum(rgb(C.ink)), PAPER = lum(rgb(C.paper));
export const textOn = (v) => { const l = lum(shade(v)); return l / PAPER > INK / l ? C.paper : C.ink; }; // Whichever contrasts more.

// ---------- elements ----------
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const btn = (html, primary) => {
  const b = el('button', 'pf-btn', html);
  b.dataset.size = 'app';
  if (primary) b.dataset.kind = 'primary';
  return b;
};
export const chip = (on, html) => { const b = el('button', 'pf-chip', html); b.setAttribute('aria-pressed', !!on); return b; };
export const trow = (tag, on, html) => { const r = el(tag, 'tr', html); if (on) r.setAttribute('aria-current', 'true'); return r; };
export const legend = (items) => el('ul', 'pf-legend', items.map(([color, text, style = '']) => `<li><i style="--series:${color};${style}"></i>${esc(text)}</li>`).join(''));
export const signs = () => legend([[C.data1, 'positive'], [C.data3, 'negative']]);

// Left and right arrows move through a set of tabs or radios and pick as they go.
export function arrowKeys(box) {
  box.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], all = [...box.querySelectorAll('button')], i = all.indexOf(document.activeElement);
    if (!d || i < 0) return;
    e.preventDefault();
    const b = all[(i + d + all.length) % all.length];
    b.focus();
    b.click();
  });
}
// One choice out of a set: marks button i and makes it the only tab stop.
export const choose = (box, attr, i) => [...box.querySelectorAll('button')].forEach((b, k) => { b.setAttribute(attr, k === i); b.tabIndex = k === i ? 0 : -1; });

export function tabs(nav, names, pick) {
  names.forEach((name, i) => {
    const b = el('button', null, `<i>${i + 1}</i>${esc(name)}`);
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'stage');
    b.onclick = () => pick(i);
    nav.append(b);
  });
  arrowKeys(nav);
}
