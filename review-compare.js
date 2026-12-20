// Comparison for the review page (Veera's rule, 20 Dec 2026):
// 1. The two backs are lined up at the anatomical mark: the marks sit at exactly the same height.
// 2. Then b slides along the back only (forward/back), up to 5 cm either way in 0.5 cm steps, as the app does.
//    The height never changes during the slide. The slide where the spine lines (middle point of each cut) differ
//    least wins (a bigger slide must be at least 0.05 cm better). The match % is then over the whole back.
// Match % uses the app's formula: 100 * exp(-(rms / 1.89)^2).
(function () {
  var SAMPLE = 2.5, STEP = 0.5, MAX_SLIDE = 5, MIN_OVERLAP = 30, SPREAD = 1.89;
  function seen(q) { return q[3] !== 0; }
  function extent(p) { return [p[0][0][0], p[p.length - 1][0][0]]; }
  function rowAt(p, x) {
    var i = 0; while (i < p.length - 2 && x > p[i + 1][0][0]) i++;
    var x0 = p[i][0][0], x1 = p[i + 1][0][0], f = Math.min(1, Math.max(0, (x - x0) / ((x1 - x0) || 1)));
    return p[i].map(function (q, j) { var r = p[i + 1][j]; return [x, q[1] + (r[1] - q[1]) * f, q[2] + (r[2] - q[2]) * f, seen(q) && seen(r) ? 1 : 0]; });
  }
  // height level and sideways lean only (as the app's search does): h = c + q*z
  function fitPlane(s) {
    var n = s.length, sz = 0, sh = 0, szz = 0, szh = 0;
    s.forEach(function (e) { sz += e.z; sh += e.h; szz += e.z * e.z; szh += e.z * e.h; });
    var den = n * szz - sz * sz, q = Math.abs(den) < 1e-9 ? 0 : (n * szh - sz * sh) / den;
    return { c: (sh - q * sz) / n, q: q };
  }
  // Height difference with the height offset fixed (dz = how much b is raised so the marks sit at the same height):
  // nothing is fitted, the slide along the back is the only thing that moves.
  // spineOnly: only the middle point of each cut (the spine line) counts
  function diff(ra, rb, dz, spineOnly) {
    var d = [], mid = Math.floor(ra[0].length / 2);
    ra.forEach(function (r, i) { r.forEach(function (q, j) { if (spineOnly && j !== mid) return; var o = rb[i][j]; if (seen(q) && seen(o)) d.push(o[1] + dz - q[1]); }); });
    if (d.length < (spineOnly ? 5 : 20)) return null;
    var ss = 0; d.forEach(function (v) { ss += v * v; });
    return { rms: Math.sqrt(ss / d.length) };
  }
  // a, b: grids. base: where b's mark sits relative to a's mark (b.x - a.x), so b at x + base lines the marks up.
  window.TSNCompare = function (a, b, base, dz) {
    var A = extent(a), B = extent(b);
    function win(s) { var lo = Math.max(A[0], B[0] - s), hi = Math.min(A[1], B[1] - s); return [lo, hi - lo]; }
    var slides = [];
    for (var k = -Math.round(MAX_SLIDE / STEP); k <= Math.round(MAX_SLIDE / STEP); k++) { var s = base + k * STEP; if (win(s)[1] >= MIN_OVERLAP - 1e-9) slides.push(s); }
    slides.sort(function (x, y) { return Math.abs(x - base) - Math.abs(y - base) || x - y; });
    function rows(s) { var w = win(s), n = Math.floor(w[1] / SAMPLE + 1e-9) + 1, ra = [], rb = []; for (var i = 0; i < n; i++) { var x = w[0] + i * SAMPLE; ra.push(rowAt(a, x)); rb.push(rowAt(b, x + s)); } return { ra: ra, rb: rb, len: w[1] }; }
    // The slide is chosen on the spine line only; the match % is then taken over the whole back at that slide
    var best = null;
    slides.forEach(function (s) {
      var R = rows(s), r = diff(R.ra, R.rb, dz, true);
      if (r && (!best || r.rms < best.spine - 0.05)) best = { s: s, spine: r.rms, length: R.len };
    });
    if (!best) return null;
    var F = rows(best.s), full = diff(F.ra, F.rb, dz, false); if (!full) return null;
    best.rms = full.rms;
    best.slide = best.s - base; // extra slide on top of the mark alignment, cm
    best.score = Math.max(0, Math.min(99, Math.round(100 * Math.exp(-Math.pow(best.rms / SPREAD, 2)))));
    return best;
  };
})();
