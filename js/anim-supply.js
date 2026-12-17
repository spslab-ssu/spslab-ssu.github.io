/*
  Supply-chain application animations (registered into research-anim.js):
    <svg data-anim="scm-clsc">     closed-loop supply chain: forward flow, returns and recovery per scenario
    <svg data-anim="scm-picking">  warehouse order picking: naive tour vs optimised picker route
    <svg data-anim="scm-fleet">    liner fleet deployment: a larger vessel cascades to a growing loop
*/
(function () {
  "use strict";
  var Q = (window.ResearchAnimQueue = window.ResearchAnimQueue || []);

  // point at fraction f of the arc length of polyline pts; also the partial polyline up to it
  function polyLen(pts) {
    var L = [0];
    for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return L;
  }
  function pointAt(pts, L, f) {
    var d = Math.max(0, Math.min(1, f)) * L[L.length - 1];
    for (var i = 1; i < pts.length; i++) {
      if (d <= L[i] || i === pts.length - 1) {
        var s = L[i] > L[i - 1] ? (d - L[i - 1]) / (L[i] - L[i - 1]) : 0;
        s = Math.max(0, Math.min(1, s));
        return { p: [pts[i - 1][0] + s * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + s * (pts[i][1] - pts[i - 1][1])], i: i };
      }
    }
    return { p: pts[0], i: 1 };
  }
  function partial(pts, L, f) {
    var r = pointAt(pts, L, f), out = [];
    for (var k = 0; k < r.i; k++) out.push(pts[k][0] + "," + pts[k][1]);
    out.push(r.p[0] + "," + r.p[1]);
    return { str: out.join(" "), head: r.p };
  }
  function ptsStr(pts) { return pts.map(function (p) { return p[0] + "," + p[1]; }).join(" "); }
  function op(node, o) { node.setAttribute("opacity", Math.max(0, Math.min(1, o))); }

  // -- 1. closed-loop supply chain -----------------------------------------
  Q.push(["scm-clsc", function (svg, RA) {
    var C = RA.colors(), el = RA.el, txt = RA.txt, win = RA.win, lerp = RA.lerp, clamp = RA.clamp;
    RA.background(svg, "scm-clsc-grid");

    RA.card(svg, 18, 28, 302, 238);
    txt(svg, 30, 48, "Closed-loop supply chain", { fill: C.navy });
    var P = [62, 128], D = [136, 128], R1 = [210, 98], R2 = [210, 158];
    var Cu = [[282, 86], [282, 128], [282, 170]];
    var RC = [196, 228];
    txt(svg, 210, 76, "Retail", { fill: C.muted, anchor: "middle", size: 10.5 });
    txt(svg, 282, 70, "Customers", { fill: C.muted, anchor: "middle", size: 10.5 });

    var routesF = [[P, D, R1, Cu[0]], [P, D, R1, Cu[1]], [P, D, R2, Cu[1]], [P, D, R2, Cu[2]]];
    var routesR = Cu.map(function (c) { return [c, [304, c[1]], [304, RC[1]], [RC[0] + 40, RC[1]]]; });
    var routeV = [[RC[0] - 40, RC[1]], [P[0], RC[1]], [P[0], P[1] + 16]];

    var edges = el("g", { fill: "none", "stroke-linejoin": "round" }, svg);
    routesF.forEach(function (r) { el("polyline", { points: ptsStr(r), stroke: C.line, "stroke-width": 2 }, edges); });
    routesR.forEach(function (r) { el("polyline", { points: ptsStr(r), stroke: C.soft, "stroke-width": 1.6, "stroke-opacity": 0.45, "stroke-dasharray": "4 3" }, edges); });
    el("polyline", { points: ptsStr(routeV), stroke: C.teal, "stroke-width": 1.8, "stroke-opacity": 0.5, "stroke-dasharray": "4 3" }, edges);
    txt(svg, 110, 220, "recovery", { fill: C.teal, anchor: "middle", size: 10 });

    var parts = el("g", {}, svg);
    function mk(routes, n, color) {
      return routes.map(function (r) {
        var L = polyLen(r), ds = [];
        for (var i = 0; i < n; i++) ds.push(el("circle", { r: 3.4, fill: color }, parts));
        return { pts: r, L: L, dots: ds };
      });
    }
    var fwd = mk(routesF, 3, C.navy), ret = mk(routesR, 4, C.orange), rec = mk([routeV], 5, C.teal);

    // nodes on top
    el("rect", { x: P[0] - 22, y: P[1] - 15, width: 44, height: 30, rx: 6, fill: C.pale, stroke: C.navy, "stroke-width": 1.8 }, svg);
    txt(svg, P[0], P[1] + 4, "Plant", { fill: C.navy, anchor: "middle", size: 10.5 });
    el("rect", { x: D[0] - 17, y: D[1] - 13, width: 34, height: 26, rx: 6, fill: C.white, stroke: C.mid, "stroke-width": 1.8 }, svg);
    txt(svg, D[0], D[1] + 4, "DC", { fill: C.navy, anchor: "middle", size: 10.5 });
    [R1, R2].forEach(function (r) { el("circle", { cx: r[0], cy: r[1], r: 9, fill: C.white, stroke: C.mid, "stroke-width": 1.8 }, svg); });
    Cu.forEach(function (c) { el("circle", { cx: c[0], cy: c[1], r: 6, fill: C.light, stroke: C.white, "stroke-width": 1.4 }, svg); });
    var rcBox = el("rect", { x: RC[0] - 40, y: RC[1] - 14, width: 80, height: 28, rx: 7, fill: C.paleOrange, stroke: C.orange, "stroke-width": 1.8 }, svg);
    txt(svg, RC[0], RC[1] + 4, "Return center", { fill: C.orange, anchor: "middle", size: 10.5 });

    // scenario panel
    RA.card(svg, 332, 28, 130, 238);
    txt(svg, 344, 48, "Return volume", { fill: C.navy });
    var S = [0.32, 0.78, 0.5, 1.0], base = 232, H = 128;
    var bars = [], hot = [];
    for (var s = 0; s < 4; s++) {
      var bx = 351 + s * 26;
      bars.push(el("rect", { x: bx, y: base - H * S[s], width: 16, height: H * S[s], rx: 3, fill: C.light }, svg));
      hot.push(el("rect", { x: bx, y: base - H * S[s], width: 16, height: H * S[s], rx: 3, fill: C.orange, opacity: 0 }, svg));
    }
    el("path", { d: "M344 " + base + "H452", stroke: C.line, "stroke-width": 1.4 }, svg);
    var capY = base - H * 1.08;
    el("line", { x1: 344, y1: capY, x2: 452, y2: capY, stroke: C.navy, "stroke-width": 1.6, "stroke-dasharray": "4 3" }, svg);
    txt(svg, 452, capY - 6, "capacity", { fill: C.navy, anchor: "end", size: 10 });
    txt(svg, 397, 252, "scenarios", { fill: C.muted, anchor: "middle", size: 10.5 });

    RA.legend(svg, 18, 288, "line", C.navy, "forward flow");
    RA.legend(svg, 124, 288, "line", C.orange, "returns");
    RA.legend(svg, 208, 288, "line", C.teal, "recovery");
    RA.legend(svg, 296, 288, "dash", C.navy, "recovery capacity");

    var SC = 2600, T = SC * 4, PER = 2600;
    function flow(set, ms, vol, phase) {
      set.forEach(function (r, k) {
        var n = r.dots.length;
        r.dots.forEach(function (d, i) {
          var f = ((ms / PER) + i / n + k * 0.17 + phase) % 1;
          var q = pointAt(r.pts, r.L, f).p;
          d.setAttribute("cx", q[0]); d.setAttribute("cy", q[1]);
          op(d, Math.min(1, f * 12, (1 - f) * 12) * clamp(vol * n - i, 0, 1));
        });
      });
    }
    RA.animate(svg, function (ms) {
      var t = ms % T, k = Math.floor(t / SC), u = t - k * SC;
      var v = lerp(S[(k + 3) % 4], S[k], win(u, 0, 700));
      for (var s = 0; s < 4; s++) {
        var a = s === k ? win(u, 0, 500) : (s === (k + 3) % 4 ? 1 - win(u, 0, 500) : 0);
        op(hot[s], a);
      }
      flow(fwd, ms, 1, 0);
      flow(ret, ms, v, 0.05);
      flow(rec, ms, v, 0.3);
      rcBox.setAttribute("stroke-width", 1.4 + 1.8 * v);
    }, SC * 3 + 1500);
  }]);

  // -- 2. warehouse order picking ------------------------------------------
  Q.push(["scm-picking", function (svg, RA) {
    var C = RA.colors(), el = RA.el, txt = RA.txt, win = RA.win, lerp = RA.lerp;
    RA.background(svg, "scm-picking-grid");

    RA.card(svg, 18, 28, 302, 238);
    txt(svg, 30, 48, "Order picking", { fill: C.navy });
    var status = txt(svg, 308, 48, "", { fill: C.muted, anchor: "end", size: 10.5 });
    var AX = [62, 110, 158, 206, 254], CROSS = [146, 240];
    var blocks = [[66, 136], [156, 226]];
    for (var c = 0; c < 6; c++) {
      var cx = 38 + 48 * c;
      blocks.forEach(function (b) {
        el("rect", { x: cx - 8, y: b[0], width: 16, height: b[1] - b[0], rx: 2, fill: C.pale, stroke: C.line, "stroke-width": 1 }, svg);
        for (var y = b[0] + 10; y < b[1]; y += 10) el("line", { x1: cx - 8, y1: y, x2: cx + 8, y2: y, stroke: C.line, "stroke-width": 0.8 }, svg);
      });
    }
    var depot = { x: 62, y: 256 };
    // picks: aisle, y, side of the aisle; listed in the order they appear on the pick list
    var picks = [[3, 80, 1], [0, 205, -1], [4, 110, 1], [1, 92, -1], [3, 212, 1], [0, 120, 1], [2, 180, -1]].map(function (p) {
      return { x: AX[p[0]], y: p[1], side: p[2] };
    });
    function dist(a, b) {
      if (a.x === b.x) return Math.abs(a.y - b.y);
      var best = Infinity;
      CROSS.forEach(function (yc) { best = Math.min(best, Math.abs(a.y - yc) + Math.abs(b.y - yc) + Math.abs(a.x - b.x)); });
      return best;
    }
    function leg(a, b, o) {
      if (a.x === b.x) return [[b.x, b.y]];
      var yc = Math.abs(a.y - CROSS[0]) + Math.abs(b.y - CROSS[0]) <= Math.abs(a.y - CROSS[1]) + Math.abs(b.y - CROSS[1]) ? CROSS[0] : CROSS[1];
      return [[a.x, yc + o], [b.x, yc + o], [b.x, b.y]];
    }
    // spread > 0 offsets repeated cross-aisle trips so the retraced travel stays visible
    function tour(order, spread) {
      var pts = [[depot.x, depot.y]], prev = depot;
      order.concat([-1]).forEach(function (i, k) {
        var nx = i < 0 ? depot : picks[i];
        pts = pts.concat(leg(prev, nx, spread * ((k % 3) - 1))); prev = nx;
      });
      return pts;
    }
    function tourLen(order) {
      var s = 0, prev = depot;
      order.forEach(function (i) { s += dist(prev, picks[i]); prev = picks[i]; });
      return s + dist(prev, depot);
    }
    // exact shortest tour by enumeration (seven picks)
    var naive = [0, 1, 2, 3, 4, 5, 6], best = null, bestL = Infinity;
    (function perm(arr, k) {
      if (k === arr.length) { var l = tourLen(arr); if (l < bestL) { bestL = l; best = arr.slice(); } return; }
      for (var i = k; i < arr.length; i++) {
        var tmp = arr[k]; arr[k] = arr[i]; arr[i] = tmp;
        perm(arr, k + 1);
        tmp = arr[k]; arr[k] = arr[i]; arr[i] = tmp;
      }
    })(naive.slice(), 0);
    var L0 = tourLen(naive), L1 = bestL;
    var nPts = tour(naive, 3.5), nL = polyLen(nPts), oPts = tour(best, 0), oL = polyLen(oPts);

    var naiveLine = el("polyline", { fill: "none", stroke: C.mid, "stroke-width": 1.8, "stroke-dasharray": "5 3", "stroke-linejoin": "round" }, svg);
    var optLine = el("polyline", { fill: "none", stroke: C.orange, "stroke-width": 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    var slots = picks.map(function (p) {
      return el("rect", { x: p.x + p.side * 24 - 7, y: p.y - 5, width: 14, height: 10, rx: 2, fill: C.navy }, svg);
    });
    el("rect", { x: depot.x - 7, y: depot.y - 7, width: 14, height: 14, rx: 3, fill: C.white, stroke: C.navy, "stroke-width": 2 }, svg);
    var picker = el("circle", { r: 5, fill: C.orange, stroke: C.white, "stroke-width": 2 }, svg);

    // distance panel
    RA.card(svg, 332, 28, 130, 238);
    txt(svg, 344, 48, "Travel distance", { fill: C.navy });
    var base = 234, H = 160, bx = 378, bw = 36;
    el("path", { d: "M350 " + base + "H446", stroke: C.line, "stroke-width": 1.4 }, svg);
    var ghost = el("rect", { x: bx, y: base - H, width: bw, height: H, rx: 4, fill: "none", stroke: C.muted, "stroke-width": 1.4, "stroke-dasharray": "4 3" }, svg);
    var bar = el("rect", { x: bx, width: bw, rx: 4, fill: C.mid }, svg);
    var barHot = el("rect", { x: bx, width: bw, rx: 4, fill: C.orange }, svg);
    var saveTxt = txt(svg, bx + bw + 6, base - H * (1 + L1 / L0) / 2 + 4, "saving", { fill: C.orange, size: 10 });
    var cap = txt(svg, bx + bw / 2, 252, "", { fill: C.muted, anchor: "middle", size: 10.5 });

    RA.legend(svg, 18, 288, "box", C.navy, "pick location");
    RA.legend(svg, 128, 288, "dash", C.mid, "naive tour");
    RA.legend(svg, 226, 288, "line", C.orange, "optimised route");
    RA.legend(svg, 352, 288, "ring", C.navy, "depot");

    var T = 12000;
    function setBar(node, h) { node.setAttribute("y", base - h); node.setAttribute("height", Math.max(h, 0.01)); }
    RA.animate(svg, function (ms) {
      var t = ms % T, out = 1 - win(t, 11100, 11900);
      slots.forEach(function (s, i) { op(s, win(t, 150 + i * 140, 400 + i * 140) * out); });
      // naive tour
      var fn = win(t, 1300, 4600);
      var pn = partial(nPts, nL, fn);
      naiveLine.setAttribute("points", pn.str);
      op(naiveLine, (1 - 0.6 * win(t, 5400, 6000)) * out);
      // optimised route
      var fo = win(t, 5600, 8700);
      var po = partial(oPts, oL, fo);
      optLine.setAttribute("points", fo > 0 ? po.str : "");
      op(optLine, out);
      var head = t < 5400 ? pn.head : po.head;
      picker.setAttribute("cx", head[0]); picker.setAttribute("cy", head[1]);
      op(picker, win(t, 1000, 1300) * out);
      if (t > 4800 && t < 5600) op(picker, 1 - win(t, 4800, 5100) + win(t, 5300, 5600));
      // distance bar: grows with the naive tour, then shrinks to the optimised length
      var hN = H * fn, hO = lerp(H, H * L1 / L0, win(t, 5600, 8700));
      var h = t < 5400 ? hN : hO;
      setBar(bar, h); setBar(barHot, h);
      op(bar, out); op(barHot, win(t, 5400, 6000) * out);
      op(ghost, win(t, 5400, 6000) * out);
      op(saveTxt, win(t, 8400, 8900) * out);
      cap.textContent = t < 5400 ? "naive tour" : "optimised";
      cap.setAttribute("fill", t < 5400 ? C.mid : C.orange);
      op(cap, win(t, 1300, 1600) * out);
      status.textContent = t < 5400 ? "pick list order" : (t < 8700 ? "optimising route" : "shorter tour");
      status.setAttribute("fill", t < 5400 ? C.muted : C.orange);
      op(status, win(t, 1300, 1600) * out);
    }, 9800);
  }]);

  // -- 3. liner fleet deployment -------------------------------------------
  Q.push(["scm-fleet", function (svg, RA) {
    var C = RA.colors(), el = RA.el, txt = RA.txt, win = RA.win, lerp = RA.lerp, clamp = RA.clamp;
    RA.background(svg, "scm-fleet-grid");

    RA.card(svg, 18, 28, 302, 238);
    txt(svg, 30, 48, "Service network", { fill: C.navy });
    var status = txt(svg, 308, 48, "", { fill: C.orange, anchor: "end", size: 10.5 });
    var loops = [
      { name: "A", cx: 96, cy: 116, rx: 60, ry: 36, dir: 1, ports: [0.4, 1.9, 3.3, 4.8] },
      { name: "B", cx: 236, cy: 116, rx: 60, ry: 36, dir: -1, ports: [0.9, 2.5, 4.1, 5.6] },
      { name: "C", cx: 168, cy: 208, rx: 112, ry: 34, dir: -1, ports: [0.2, 1.5, 2.8, 3.7, 5.0] }
    ];
    var loopPaths = loops.map(function (L) {
      var p = el("ellipse", { cx: L.cx, cy: L.cy, rx: L.rx, ry: L.ry, fill: "none", stroke: C.light, "stroke-width": 2 }, svg);
      txt(svg, L.cx, L.cy + 4, "Loop " + L.name, { fill: C.muted, anchor: "middle", size: 10.5 });
      L.ports.forEach(function (a) {
        el("circle", { cx: L.cx + L.rx * Math.cos(a), cy: L.cy + L.ry * Math.sin(a), r: 3.6, fill: C.white, stroke: C.mid, "stroke-width": 1.6 }, svg);
      });
      return p;
    });
    var transfer = el("path", { fill: "none", stroke: C.orange, "stroke-width": 1.6, "stroke-dasharray": "4 3" }, svg);

    var OMEGA = 2 * Math.PI / 6000;
    function onLoop(li, off, ms) {
      var L = loops[li], a = off + L.dir * OMEGA * ms;
      return [L.cx + L.rx * Math.cos(a), L.cy + L.ry * Math.sin(a)];
    }
    function velLoop(li, off, ms) {
      var L = loops[li], a = off + L.dir * OMEGA * ms;
      return [-L.dir * L.rx * Math.sin(a), L.dir * L.ry * Math.cos(a)];
    }
    // ships: [loop, phase, size, loop after cascade, phase after]; the larger vessel moves A -> C,
    // a smaller one from C takes its place on A
    var SW0 = 5200, SW1 = 7800, T = 12000;
    var ships = [[0, -4.545, 1.8, 2, 12.168], [0, -2.615, 1.2], [1, 1.2, 1.2], [1, 1.2 + Math.PI, 1.2],
                 [2, 10.745, 1.2, 0, -6.968], [2, 14.598, 1.2]];
    function pos(i, ms) {
      var s = ships[i], t = ms % T;
      if (s.length < 4 || t < SW0) return onLoop(s[0], s[1], ms);
      if (t >= SW1) return onLoop(s[3], s[4], ms);
      var c0 = ms - t, a = onLoop(s[0], s[1], c0 + SW0), b = onLoop(s[3], s[4], c0 + SW1);
      var va = velLoop(s[0], s[1], c0 + SW0), vb = velLoop(s[3], s[4], c0 + SW1);
      var ch = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.2, na = Math.hypot(va[0], va[1]), nb = Math.hypot(vb[0], vb[1]);
      var u = (t - SW0) / (SW1 - SW0), u2 = u * u, u3 = u2 * u;
      var h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
      return [0, 1].map(function (k) { return h00 * a[k] + h10 * ch * va[k] / na + h01 * b[k] + h11 * ch * vb[k] / nb; });
    }
    var hull = "M-8 -3.2L4 -3.2L8.5 0L4 3.2L-8 3.2Z";
    var shipNodes = ships.map(function (s, i) {
      var g = el("g", {}, svg);
      el("path", { d: hull, fill: i === 0 ? C.orange : C.navy, stroke: C.white, "stroke-width": 1.2 / s[2], "stroke-linejoin": "round" }, g);
      return g;
    });

    // demand vs capacity panel
    RA.card(svg, 332, 28, 130, 238);
    txt(svg, 344, 48, "Demand", { fill: C.navy });
    var base = 230, U = 40;
    el("path", { d: "M344 " + base + "H452", stroke: C.line, "stroke-width": 1.4 }, svg);
    var dBars = [], capLines = [];
    var cap0 = [3, 2, 2], cap1 = [2, 2, 3], dem0 = [1.7, 1.6, 1.3], dem1 = [1.7, 1.6, 2.7];
    for (var k = 0; k < 3; k++) {
      var bx = 356 + k * 34;
      dBars.push(el("rect", { x: bx, width: 20, rx: 3, fill: k === 2 ? C.soft : C.light }, svg));
      capLines.push(el("line", { x1: bx - 5, x2: bx + 25, stroke: C.navy, "stroke-width": 2.2, "stroke-linecap": "round" }, svg));
      txt(svg, bx + 10, 248, loops[k].name, { fill: C.muted, anchor: "middle", size: 10.5 });
    }

    RA.legend(svg, 18, 288, "box", C.navy, "vessel");
    RA.legend(svg, 92, 288, "box", C.orange, "larger vessel");
    RA.legend(svg, 200, 288, "dash", C.orange, "cascade");
    RA.legend(svg, 280, 288, "box", C.light, "demand").setAttribute("fill", C.label);
    RA.legend(svg, 360, 288, "line", C.navy, "capacity");

    RA.animate(svg, function (ms) {
      var t = ms % T, fade = win(t, 0, 600) * (1 - win(t, 11300, 12000));
      // demand on loop C grows, then the cascade lifts its capacity
      var g = win(t, 1200, 4400), sw = win(t, SW0, SW1);
      for (var k = 0; k < 3; k++) {
        var d = lerp(dem0[k], dem1[k], g), c = lerp(cap0[k], cap1[k], sw);
        dBars[k].setAttribute("y", base - U * d); dBars[k].setAttribute("height", U * d);
        capLines[k].setAttribute("y1", base - U * c); capLines[k].setAttribute("y2", base - U * c);
        op(dBars[k], fade); op(capLines[k], fade);
      }
      var short = g > 0.55 && sw < 0.5;
      loopPaths[2].setAttribute("stroke", t > 2600 && t < SW1 + 400 ? C.soft : C.light);
      // transfer path
      var e0 = clamp((t - SW0 + 500) / 500, 0, 1) * (1 - clamp((t - SW1) / 500, 0, 1));
      if (t > SW0 - 500 && t < SW1 + 500) {
        var c0 = ms - t, tp = [];
        for (var j = 0; j <= 40; j++) { var pp = pos(0, c0 + lerp(SW0 + 1, SW1 - 1, j / 40)); tp.push(pp[0].toFixed(1) + "," + pp[1].toFixed(1)); }
        transfer.setAttribute("d", "M" + tp.join("L"));
      }
      op(transfer, e0 * 0.8);
      status.textContent = short ? "capacity short" : (t >= SW0 - 300 && t < SW1 ? "cascade" : (t >= SW1 ? "redeployed" : ""));
      status.setAttribute("fill", t >= SW1 ? C.navy : C.orange);
      op(status, fade);
      shipNodes.forEach(function (n, i) {
        var p = pos(i, ms), q = pos(i, ms + 40);
        var ang = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
        n.setAttribute("transform", "translate(" + p[0].toFixed(1) + " " + p[1].toFixed(1) + ") rotate(" + ang.toFixed(1) + ") scale(" + ships[i][2] + ")");
        op(n, fade);
      });
    }, 9200);
  }]);
})();
