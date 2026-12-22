// "Show raw" for the review page: draws a scan's whole point cloud (from raw-cloud.js) in a canvas you can turn by
// dragging. Every point is a 3 mm square of the surface the camera saw, lined up and levelled, before any cutting.
// Colour = height (dark low, light high). The withers end is marked.
(function () {
  window.TSN_drawRaw = function (box, cloud) {
    var p = cloud.points, n = p.length / 4;
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (var i = 0; i < n; i++) for (var k = 0; k < 3; k++) { var v = p[i * 4 + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
    var c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], span = Math.max(mx[0] - mn[0], mx[1] - mn[1], 1);
    box.innerHTML = '<canvas style="width:100%;height:100%;display:block;touch-action:none;cursor:grab"></canvas>';
    var cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
    var yaw = -0.6, pitch = 0.5, W = 0, H = 0;
    var cols = [];
    for (var t = 0; t < 64; t++) { var a = t / 63; cols.push('rgb(' + Math.round(40 + 200 * a) + ',' + Math.round(70 + 170 * a) + ',' + Math.round(110 + 120 * a) + ')'); }
    var proj = new Float32Array(n * 3), order = new Uint32Array(n);
    function draw() {
      var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#1c1c1c'; ctx.fillRect(0, 0, W, H);
      var s = Math.min(W, H * 1.6) / span * 0.9, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      function pr(x, y, z, o) { // x along, y across, z height (up)
        x -= c[0]; y -= c[1]; z -= c[2];
        var x1 = x * cy + y * sy, y1 = -x * sy + y * cy;
        var zz = z * cp - y1 * sp, d = z * sp + y1 * cp;
        o[0] = W / 2 + x1 * s; o[1] = H / 2 - zz * s; o[2] = d;
      }
      var q = [0, 0, 0];
      for (var i = 0; i < n; i++) { pr(p[i * 4], p[i * 4 + 1], p[i * 4 + 2], q); proj[i * 3] = q[0]; proj[i * 3 + 1] = q[1]; proj[i * 3 + 2] = q[2]; order[i] = i; }
      order.sort(function (a, b) { return proj[b * 3 + 2] - proj[a * 3 + 2]; });
      var sz = Math.max(1.2, 3 * s);
      for (var k2 = 0; k2 < n; k2++) {
        var j = order[k2], hh = (p[j * 4 + 2] - mn[2]) / Math.max(mx[2] - mn[2], 1);
        ctx.fillStyle = cols[Math.max(0, Math.min(63, Math.round(hh * 63)))];
        ctx.fillRect(proj[j * 3] - sz / 2, proj[j * 3 + 1] - sz / 2, sz, sz);
      }
      pr(mn[0] - 15, c[1], mx[2], q);
      ctx.fillStyle = '#fa953d'; ctx.font = '600 12px -apple-system,Helvetica,Arial,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('withers end', q[0], q[1]);
      ctx.fillStyle = '#c5d1cb'; ctx.textAlign = 'left'; ctx.font = '11px -apple-system,Helvetica,Arial,sans-serif';
      ctx.fillText(n.toLocaleString() + ' points (3 mm), from ' + Math.round(cloud.raw).toLocaleString() + ' readings · drag to turn', 8, 16);
    }
    var down = null, raf = 0;
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY }; });
    cv.addEventListener('pointermove', function (e) {
      if (!down) return;
      yaw += (e.clientX - down.x) * 0.01; pitch = Math.max(-1.5, Math.min(1.5, pitch + (e.clientY - down.y) * 0.01));
      down = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); });
    });
    cv.addEventListener('pointerup', function () { down = null; });
    cv.addEventListener('pointercancel', function () { down = null; });
    draw();
  };
})();
