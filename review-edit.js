// Grid editor for the review page: select any of the 10 x 9 scan points, move them with a 3D gizmo,
// or apply a built-in action (Mirror, Fill from neighbours, Smooth, Remove). Saved under an action name.
// Point format: [along cm, height cm, across cm, flag]. flag 0 = unseen, 1 = seen, 3 = filled/edited.
(function () {
  var NU = 10, NV = 9;
  function clone(g) { return g.map(function (r) { return r.map(function (q) { return q.slice(); }); }); }
  function key(i, j) { return i * NV + j; }

  window.TSNEdit = function (opts) {
    // opts: { grid, names, onSave(points, edited, name) -> Promise, onClose() }
    var orig = clone(opts.base || opts.grid), G = clone(opts.grid), sel = {}, undo = [];
    var T18 = opts.mode === 't18', anchorX = opts.anchorX == null ? null : opts.anchorX;
    var wrap = document.createElement('div'); wrap.className = 'ed-wrap';
    wrap.innerHTML =
      '<div class="ed">' +
      '<div class="ed-top"><b>' + (T18 ? 'Mark T13–15' : 'Edit points') + '</b><span class="ed-help">' + (T18 ? 'Drag to rotate. The spine is the thick white line.' : 'Click a point to select it. Shift-click to add or remove. Shift-drag on empty space to box-select. Drag elsewhere to rotate. Drag a gizmo arrow to move the selected points.') + '</span><button class="ed-x" title="Close">×</button></div>' +
      '<canvas class="ed-cv"></canvas>' +
      (T18 ? '<div class="ed-save"><span class="ed-help" style="color:#fff">Click on the spine line where T13–15 is. The orange line shows your mark.</span><button class="ed-t18">Save T13–15 mark</button></div>' : '') +
      '<div class="ed-bar"' + (T18 ? ' hidden' : '') + '>' +
      '<button data-a="mirror">Mirror</button><button data-a="fill">Fill from neighbours</button><button data-a="smooth">Smooth</button><button data-a="remove">Remove</button>' +
      '<span class="ed-sp"></span><button data-a="all">Select all</button><button data-a="none">Select none</button><button data-a="undo">Undo</button><button data-a="reset">Reset</button>' +
      '</div>' +
      '<div class="ed-save"' + (T18 ? ' hidden' : '') + '><input class="ed-name" list="ed-names" placeholder="Name this edit, e.g. Hide mane on one side of withers"><datalist id="ed-names"></datalist><button class="ed-ok">Save edit</button></div>' +
      '<p class="ed-msg" hidden></p>' +
      '</div>';
    document.body.appendChild(wrap);
    var dl = wrap.querySelector('datalist');
    (opts.names || []).concat(['Mirror', 'Fill from neighbours', 'Smooth', 'Remove']).filter(function (n, k, a) { return a.indexOf(n) === k; })
      .forEach(function (n) { var o = document.createElement('option'); o.value = n; dl.appendChild(o); });
    var cv = wrap.querySelector('.ed-cv'), ctx = cv.getContext('2d'), msg = wrap.querySelector('.ed-msg');
    var yaw = -0.62, pitch = 0.5, W = 0, H = 0, S = 10, CX = 22.5, CY = 0, OX = 0, OY = 0, lastBuiltin = '';

    function centre() {
      var mn = 1e9, mx = -1e9, n = 0, s = 0;
      G.forEach(function (r) { r.forEach(function (q) { if (q[3] !== 0) { mn = Math.min(mn, q[1]); mx = Math.max(mx, q[1]); s += q[1]; n++; } }); });
      CY = n ? (mn + mx) / 2 : 0;
    }
    centre();
    function proj(p) {
      var x = p[0] - CX, y = p[1] - CY, z = p[2];
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      var f = 95 / (95 - z2);
      return [OX + x1 * S * f, OY - y2 * S * f, z2];
    }
    function resize() {
      var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      fit(); draw();
    }
    // Fit the whole grid in view: measure at scale 1, then scale and centre
    function bounds() { var b = [1e9, 1e9, -1e9, -1e9]; G.forEach(function (r) { r.forEach(function (q) { var p = proj(q); b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); }); return b; }
    function fit() { S = 1; OX = 0; OY = 0; var b = bounds(); S = Math.min(W / ((b[2] - b[0]) * 1.2 || 1), H / ((b[3] - b[1]) * 1.25 || 1)); recentre(); }
    function recentre() { OX = 0; OY = 0; var b = bounds(); OX = W / 2 - (b[0] + b[2]) / 2; OY = H / 2 - (b[1] + b[3]) / 2; }
    function changed(i, j) { var a = G[i][j], b = orig[i][j]; return a[3] !== b[3] || Math.abs(a[0] - b[0]) > 1e-6 || Math.abs(a[1] - b[1]) > 1e-6 || Math.abs(a[2] - b[2]) > 1e-6; }
    function selList() { return Object.keys(sel).map(Number); }
    function centroid() {
      var l = selList(); if (!l.length) return null; var c = [0, 0, 0];
      l.forEach(function (k) { var q = G[Math.floor(k / NV)][k % NV]; c[0] += q[0]; c[1] += q[1]; c[2] += q[2]; });
      return [c[0] / l.length, c[1] / l.length, c[2] / l.length];
    }
    var AX = [{ d: [1, 0, 0], c: '#e5322d', n: 'along' }, { d: [0, 1, 0], c: '#3fbf6a', n: 'up' }, { d: [0, 0, 1], c: '#3d8bfd', n: 'across' }], AL = 6;
    function gizmo() {
      var c = centroid(); if (!c) return null; var p0 = proj(c);
      return AX.map(function (a) { var p1 = proj([c[0] + a.d[0] * AL, c[1] + a.d[1] * AL, c[2] + a.d[2] * AL]); return { a: a, p0: p0, p1: p1 }; });
    }
    function line(a, b, col, w) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var P = G.map(function (r) { return r.map(proj); });
      for (var i = 0; i < NU; i++) for (var j = 0; j < NV; j++) {
        var q = G[i][j];
        if (j < NV - 1) line(P[i][j], P[i][j + 1], (q[3] && G[i][j + 1][3]) ? 'rgba(214,236,226,0.55)' : 'rgba(229,50,45,0.35)', i % 1 === 0 ? 1.2 : 1);
        if (i < NU - 1) line(P[i][j], P[i + 1][j], (q[3] && G[i + 1][j][3]) ? 'rgba(214,236,226,0.25)' : 'rgba(229,50,45,0.2)', 1);
      }
      if (T18) { var m = Math.floor(NV / 2); for (var si = 0; si < NU - 1; si++) if (G[si][m][3] && G[si + 1][m][3]) line(P[si][m], P[si + 1][m], '#fff', 4); }
      var order = []; for (var a = 0; a < NU; a++) for (var b = 0; b < NV; b++) order.push([a, b, P[a][b][2]]);
      order.sort(function (x, y) { return x[2] - y[2]; });
      order.forEach(function (o) {
        var i = o[0], j = o[1], p = P[i][j], q = G[i][j], k = key(i, j);
        var col = q[3] === 0 ? '#e5322d' : changed(i, j) ? '#f2c94c' : '#7acec4';
        ctx.beginPath(); ctx.arc(p[0], p[1], sel[k] ? 7 : 5, 0, 6.2832); ctx.fillStyle = col; ctx.fill();
        ctx.lineWidth = sel[k] ? 2.5 : 1.2; ctx.strokeStyle = sel[k] ? '#fff' : '#1c1c1c'; ctx.stroke();
      });
      var gz = gizmo();
      if (gz) gz.forEach(function (g) {
        line(g.p0, g.p1, g.a.c, 3);
        ctx.beginPath(); ctx.arc(g.p1[0], g.p1[1], 7, 0, 6.2832); ctx.fillStyle = g.a.c; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '11px -apple-system,Arial'; ctx.fillText(g.a.n, g.p1[0] + 9, g.p1[1] + 4);
      });
      if (anchorX != null) {
        var a0 = spineAt(anchorX); if (a0) { var L = [anchorX, a0, -18], R = [anchorX, a0, 18], pl = proj(L), pr = proj(R), pm = proj([anchorX, a0 + 2, 0]);
          line(pl, pr, '#fa953d', 3); ctx.fillStyle = '#fa953d'; ctx.font = 'bold 14px -apple-system,Arial'; ctx.fillText('T13–15', pm[0] + 6, pm[1] - 6); }
      }
      if (box) { ctx.strokeStyle = '#fff'; ctx.setLineDash([4, 4]); ctx.strokeRect(box[0], box[1], box[2] - box[0], box[3] - box[1]); ctx.setLineDash([]); }
    }
    // Height of the spine (middle point of each cut) at a position along the back
    function spineAt(x) {
      var m = Math.floor(NV / 2), pts = G.map(function (r) { return r[m]; }).filter(function (q) { return q[3] !== 0; });
      if (!pts.length) return null; if (x <= pts[0][0]) return pts[0][1];
      for (var k = 0; k < pts.length - 1; k++) if (x <= pts[k + 1][0]) { var t = (x - pts[k][0]) / (pts[k + 1][0] - pts[k][0]); return pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t; }
      return pts[pts.length - 1][1];
    }
    // Where along the back a click lands: the closest spot on the spine line on screen
    function spinePick(x, y) {
      var m = Math.floor(NV / 2), best = null, bd = 40;
      for (var i = 0; i < NU - 1; i++) {
        var a = G[i][m], b = G[i + 1][m]; if (!a[3] || !b[3]) continue;
        var pa = proj(a), pb = proj(b), dx = pb[0] - pa[0], dy = pb[1] - pa[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - pa[0]) * dx + (y - pa[1]) * dy) / l)) : 0;
        var d = Math.hypot(x - (pa[0] + t * dx), y - (pa[1] + t * dy)); if (d < bd) { bd = d; best = a[0] + (b[0] - a[0]) * t; }
      }
      return best;
    }
    function nearestPoint(x, y) {
      var best = -1, bd = 12;
      for (var i = 0; i < NU; i++) for (var j = 0; j < NV; j++) { var p = proj(G[i][j]), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = key(i, j); } }
      return best;
    }
    function push() { undo.push(clone(G)); if (undo.length > 50) undo.shift(); }

    var down = null, box = null;
    cv.addEventListener('pointerdown', function (e) {
      var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; cv.setPointerCapture(e.pointerId);
      if (T18) { var ax = spinePick(x, y); if (ax != null) { anchorX = ax; draw(); down = null; return; } down = { mode: 'rot', x: x, y: y }; return; }
      var gz = gizmo();
      if (gz) for (var n = 0; n < 3; n++) if (Math.hypot(gz[n].p1[0] - x, gz[n].p1[1] - y) < 12) { push(); down = { mode: 'axis', g: gz[n], x: x, y: y }; return; }
      var k = nearestPoint(x, y);
      if (k >= 0) {
        if (e.shiftKey) { if (sel[k]) delete sel[k]; else sel[k] = 1; } else { sel = {}; sel[k] = 1; }
        lastBuiltin = ''; draw(); down = null; return;
      }
      down = e.shiftKey ? { mode: 'box', x: x, y: y } : { mode: 'rot', x: x, y: y };
    });
    cv.addEventListener('pointermove', function (e) {
      if (!down) return; var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (down.mode === 'rot') { yaw += (x - down.x) * 0.011; pitch = Math.max(-1.45, Math.min(1.45, pitch + (y - down.y) * 0.011)); down.x = x; down.y = y; recentre(); draw(); }
      else if (down.mode === 'box') { box = [Math.min(down.x, x), Math.min(down.y, y), Math.max(down.x, x), Math.max(down.y, y)]; draw(); }
      else if (down.mode === 'axis') {
        var g = down.g, sx = g.p1[0] - g.p0[0], sy = g.p1[1] - g.p0[1], l2 = sx * sx + sy * sy; if (l2 < 1) return;
        var t = ((x - down.x) * sx + (y - down.y) * sy) / l2 * AL; down.x = x; down.y = y;
        selList().forEach(function (k) { var q = G[Math.floor(k / NV)][k % NV]; q[0] += g.a.d[0] * t; q[1] += g.a.d[1] * t; q[2] += g.a.d[2] * t; if (q[3] === 0) q[3] = 3; else if (q[3] === 1) q[3] = 3; });
        lastBuiltin = ''; draw();
      }
    });
    function up() {
      if (down && down.mode === 'box' && box) {
        for (var i = 0; i < NU; i++) for (var j = 0; j < NV; j++) { var p = proj(G[i][j]); if (p[0] >= box[0] && p[0] <= box[2] && p[1] >= box[1] && p[1] <= box[3]) sel[key(i, j)] = 1; }
        lastBuiltin = '';
      }
      down = null; box = null; draw();
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    function seen(i, j) { return i >= 0 && j >= 0 && i < NU && j < NV && G[i][j][3] !== 0 && !sel[key(i, j)]; }
    var acts = {
      mirror: function () {
        selList().forEach(function (k) { var i = Math.floor(k / NV), j = k % NV, s = G[i][NV - 1 - j]; if (s[3] === 0 || sel[key(i, NV - 1 - j)]) return; G[i][j] = [s[0], s[1], -s[2], 3]; });
      },
      fill: function () {
        selList().forEach(function (k) {
          var i = Math.floor(k / NV), j = k % NV, a = j - 1, b = j + 1, q = G[i][j];
          while (a >= 0 && !seen(i, a)) a--; while (b < NV && !seen(i, b)) b++;
          if (a >= 0 && b < NV) { var t = (j - a) / (b - a); q[1] = G[i][a][1] + (G[i][b][1] - G[i][a][1]) * t; q[3] = 3; return; }
          var c = i - 1, d = i + 1; while (c >= 0 && !seen(c, j)) c--; while (d < NU && !seen(d, j)) d++;
          if (c >= 0 && d < NU) { var u = (i - c) / (d - c); q[1] = G[c][j][1] + (G[d][j][1] - G[c][j][1]) * u; q[3] = 3; return; }
          var n = a >= 0 ? G[i][a] : b < NV ? G[i][b] : c >= 0 ? G[c][j] : d < NU ? G[d][j] : null; if (n) { q[1] = n[1]; q[3] = 3; }
        });
      },
      smooth: function () {
        var src = clone(G);
        selList().forEach(function (k) {
          var i = Math.floor(k / NV), j = k % NV, s = 0, n = 0;
          [[i, j], [i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].forEach(function (o) { var a = o[0], b = o[1]; if (a >= 0 && b >= 0 && a < NU && b < NV && src[a][b][3] !== 0) { s += src[a][b][1]; n++; } });
          if (n) { G[i][j][1] = s / n; G[i][j][3] = 3; }
        });
      },
      remove: function () { selList().forEach(function (k) { G[Math.floor(k / NV)][k % NV][3] = 0; }); }
    };
    var NAMES = { mirror: 'Mirror', fill: 'Fill from neighbours', smooth: 'Smooth', remove: 'Remove' };
    wrap.querySelectorAll('.ed-bar button').forEach(function (bt) {
      bt.onclick = function () {
        var a = bt.getAttribute('data-a'); msg.hidden = true;
        if (acts[a]) { if (!selList().length) { msg.textContent = 'Select points first.'; msg.hidden = false; return; } push(); acts[a](); lastBuiltin = NAMES[a]; if (!wrap.querySelector('.ed-name').value) wrap.querySelector('.ed-name').value = NAMES[a]; }
        else if (a === 'all') { for (var k = 0; k < NU * NV; k++) sel[k] = 1; }
        else if (a === 'none') sel = {};
        else if (a === 'undo') { if (undo.length) G = undo.pop(); }
        else if (a === 'reset') { push(); G = clone(orig); }
        draw();
      };
    });
    function close() { window.removeEventListener('resize', resize); wrap.remove(); if (opts.onClose) opts.onClose(); }
    wrap.querySelector('.ed-x').onclick = close;
    wrap.querySelector('.ed-ok').onclick = function () {
      var name = wrap.querySelector('.ed-name').value.trim(), edited = [];
      for (var i = 0; i < NU; i++) for (var j = 0; j < NV; j++) if (changed(i, j)) edited.push(key(i, j));
      if (!edited.length) { msg.textContent = 'Nothing has changed yet.'; msg.hidden = false; return; }
      if (!name) { msg.textContent = 'Name this edit before saving.'; msg.hidden = false; return; }
      var bt = wrap.querySelector('.ed-ok'); bt.disabled = true;
      opts.onSave(G, edited, name).then(close).catch(function () { bt.disabled = false; msg.textContent = 'That didn’t save. Try again.'; msg.hidden = false; });
    };
    var t18b = wrap.querySelector('.ed-t18');
    if (t18b) t18b.onclick = function () {
      if (anchorX == null) { msg.textContent = 'Click on the spine line first.'; msg.hidden = false; return; }
      t18b.disabled = true;
      opts.onSave(anchorX).then(close).catch(function () { t18b.disabled = false; msg.textContent = 'That didn’t save. Try again.'; msg.hidden = false; });
    };
    window.addEventListener('resize', resize);
    requestAnimationFrame(resize);
  };
})();
