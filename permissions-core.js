// Permission calculations used by permissions.html (as window.PermCore)
// and by the tests (as a CommonJS module). No DOM access here.
(function (root) {
  'use strict';

  const KEYS = ['ur', 'uw', 'ux', 'gr', 'gw', 'gx', 'or', 'ow', 'ox'];

  function bitsToStr(r, w, x) { return (r ? 'r' : '-') + (w ? 'w' : '-') + (x ? 'x' : '-'); }
  function bitsToOct(r, w, x) { return (r ? 4 : 0) + (w ? 2 : 0) + (x ? 1 : 0); }

  function octalBits(n) { return [(n & 4) ? 'r' : '-', (n & 2) ? 'w' : '-', (n & 1) ? 'x' : '-'].join(''); }
  function octalSum(n) {
    const p = [];
    if (n & 4) p.push('4');
    if (n & 2) p.push('2');
    if (n & 1) p.push('1');
    return p.length ? p.join('+') : '0';
  }

  // One octal digit from an input field: anything outside 0-7 is clamped.
  function clampDigit(value) { return Math.min(7, Math.max(0, parseInt(value, 10) || 0)); }

  // checks: {ur, uw, ux, gr, gw, gx, or, ow, ox} -> {str: '-rw-r--r--', oct: '644'}
  function fromChecks(c, type) {
    return {
      str: (type || '-') + bitsToStr(c.ur, c.uw, c.ux) + bitsToStr(c.gr, c.gw, c.gx) + bitsToStr(c.or, c.ow, c.ox),
      oct: '' + bitsToOct(c.ur, c.uw, c.ux) + bitsToOct(c.gr, c.gw, c.gx) + bitsToOct(c.or, c.ow, c.ox),
    };
  }

  // 'drwxr-xr-x' -> {ur: true, uw: true, ux: true, gr: true, gw: false, ...}
  function checksFromString(str) {
    const bits = str.slice(1);
    const c = {};
    KEYS.forEach((k, i) => { c[k] = bits[i] === 'rwx'[i % 3]; });
    return c;
  }

  function fromDigits(d1, d2, d3) {
    return { str: '-' + octalBits(d1) + octalBits(d2) + octalBits(d3), oct: '' + d1 + d2 + d3 };
  }

  const api = { KEYS, bitsToStr, bitsToOct, octalBits, octalSum, clampDigit, fromChecks, checksFromString, fromDigits };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PermCore = api;
})(this);
