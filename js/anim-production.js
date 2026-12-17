/*
  Research page animations: smart production applications.
    prod-scheduling  \u2014 Gantt chart: new orders, machine breakdown, re-optimised makespan
    prod-fab         \u2014 re-entrant fab flow; throughput vs. release rate saturates at capacity
    prod-rms         \u2014 reconfigurable line: demand mix shifts, modules swap, throughput recovers
  Registered through window.ResearchAnimQueue (see js/research-anim.js).
*/
(function () {
  "use strict";
  var Q = (window.ResearchAnimQueue = window.ResearchAnimQueue || []);

  function show(RA, node, o) { node.setAttribute("opacity", RA.clamp(o, 0, 1)); }

  // \u2500\u2500 1. dynamic production scheduling \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  Q.push(["prod-scheduling", function (svg, RA) {
    var C = RA.colors(), el = RA.el, txt = RA.txt, win = RA.win, lerp = RA.lerp;
    var defs = RA.background(svg, "prod-scheduling-grid");
    var hp = el("pattern", { id: "prod-scheduling-hatch", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("rect", { width: 6, height: 6, fill: C.paleOrange }, hp);
    el("line", { x1: 1, y1: 0, x2: 1, y2: 6, stroke: C.red, "stroke-width": 1.6 }, hp);

    RA.card(svg, 18, 28, 444, 238);
    txt(svg, 30, 48, "Dynamic scheduling", { fill: C.navy });
    var status = txt(svg, 450, 48, "", { anchor: "end", size: 10.5 });
    var X = function (u) { return 74 + 27 * u; };
    var RY = function (r) { return 74 + 40 * r; };
    var H = 28, sub = "\u2081\u2082\u2083\u2084";
    for (var r = 0; r < 4; r++) {
      el("rect", { x: 70, y: RY(r), width: 372, height: H, rx: 5, fill: C.bg }, svg);
      txt(svg, 48, RY(r) + 18, "M" + sub.charAt(r), { fill: C.label, anchor: "middle", size: 11.5 });
    }
    el("path", { d: "M70 240H446", stroke: C.line, "stroke-width": 1.4 }, svg);
    el("path", { d: "M440 236L447 240L440 244", fill: "none", stroke: C.line, "stroke-width": 1.4 }, svg);
    txt(svg, 452, 244, "t", { fill: C.muted, size: 11 });

    var view = el("g", {}, svg);
    // breakdown window on machine 3, "now" line
    var down = el("rect", { x: X(4), y: RY(2), height: H, rx: 4, fill: "url(#prod-scheduling-hatch)", stroke: C.red, "stroke-width": 1.6 }, view);
    var now = el("g", {}, view);
    el("line", { x1: X(4), y1: 68, x2: X(4), y2: 236, stroke: C.muted, "stroke-width": 1.4, "stroke-dasharray": "3 3" }, now);
    txt(now, X(4), 64, "now", { fill: C.muted, anchor: "middle", size: 10 });

    // jobs: dur, new order?, states [machine, start] (initial, after breakdown, re-optimised)
    var jobs = [
      { d: 3, s: [[0, 0]] }, { d: 3, s: [[0, 3]] },
      { d: 2, s: [[1, 0]] }, { d: 4, s: [[1, 2]] },
      { d: 2, s: [[2, 0]] }, { d: 2, s: [[2, 2]] },
      { d: 3, s: [[2, 4], [2, 8], [1, 6]], move: [6800, 7800], hit: true },
      { d: 4, s: [[3, 0]] }, { d: 3, s: [[3, 4]] },
      { d: 3, s: [[0, 6]], arrive: 1200 },
      { d: 2, s: [[2, 7], [2, 11], [3, 7]], arrive: 2500, move: [6400, 7400], hit: true }
    ];
    jobs.forEach(function (j) {
      while (j.s.length < 3) j.s.push(j.s[j.s.length - 1]);
      j.node = el("rect", { height: H - 4, rx: 4, width: 27 * j.d - 3, fill: j.arrive ? C.light : C.mid, stroke: C.orange, "stroke-width": 0 }, view);
    });
    var span = el("g", {}, view);
    var spanLine = el("line", { y1: 68, y2: 244, stroke: C.orange, "stroke-width": 2.2 }, span);
    var spanLbl = txt(span, 0, 255, "makespan", { fill: C.orange, anchor: "middle", size: 10 });

    RA.legend(svg, 22, 288, "box", C.mid, "job");
    RA.legend(svg, 86, 288, "box", C.light, "new order");
    el("rect", { x: 189, y: 278, width: 11, height: 11, rx: 2.5, fill: "url(#prod-scheduling-hatch)", stroke: C.red, "stroke-width": 1.2 }, svg);
    txt(svg, 208, 288, "breakdown", { fill: C.red, size: 10.5 });
    RA.legend(svg, 290, 288, "line", C.orange, "makespan");
    RA.legend(svg, 384, 288, "dash", C.muted, "now");

    var T = 12800;
    RA.animate(svg, function (ms) {
      var t = ms % T;
      show(RA, view, win(t, 0, 500) * (1 - win(t, 11900, 12700)));
      var p1 = win(t, 4600, 5400), cmax = 0;
      jobs.forEach(function (j) {
        var p2 = j.move ? win(t, j.move[0], j.move[1]) : 0;
        var m = lerp(lerp(j.s[0][0], j.s[1][0], p1), j.s[2][0], p2);
        var s = lerp(lerp(j.s[0][1], j.s[1][1], p1), j.s[2][1], p2);
        var a = j.arrive ? win(t, j.arrive, j.arrive + 700) : 1;
        j.node.setAttribute("x", X(s) + 1.5);
        j.node.setAttribute("y", RY(m) + 2 - 16 * (1 - a));
        j.node.setAttribute("opacity", a);
        cmax = Math.max(cmax, lerp(7, s + j.d, a));
        var hl = j.hit ? win(t, 4300, 4600) * (1 - win(t, j.move[1] + 200, j.move[1] + 600)) : 0;
        j.node.setAttribute("stroke-width", 2.2 * hl);
      });
      var b = win(t, 4000, 4500);
      down.setAttribute("width", Math.max((X(8) - X(4)) * b, 0.01));
      show(RA, down, b);
      show(RA, now, b);
      var xm = X(cmax);
      spanLine.setAttribute("x1", xm); spanLine.setAttribute("x2", xm);
      spanLbl.setAttribute("x", xm);
      var st = t < 1200 ? ["schedule", C.muted] : t < 4000 ? ["new orders", C.navy] : t < 6400 ? ["breakdown", C.red]
        : t < 7900 ? ["re-optimising", C.orange] : ["re-optimised", C.navy];
      status.textContent = st[0]; status.setAttribute("fill", st[1]);
    }, 9800);
  }]);

  // \u2500\u2500 2. semiconductor fab capacity \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  Q.push(["prod-fab", function (svg, RA) {
    var C = RA.colors(), el = RA.el, txt = RA.txt, win = RA.win, lerp = RA.lerp, clamp = RA.clamp;
    RA.background(svg, "prod-fab-grid");
    var RAMP = 9000, HOLD = 2600, FADE = 700, T = RAMP + HOLD + FADE;
    var R0 = 0.15, R1 = 1.7, SVC = 420, V = 0.14;
    var rate = function (t) { return lerp(R0, R1, clamp(t / RAMP, 0, 1)); };

    // flow panel
    RA.card(svg, 18, 28, 264, 238);
    txt(svg, 30, 48, "Re-entrant flow", { fill: C.navy });
    var trackD = "M42 124H256Q270 124 270 138V190Q270 204 256 204H42Q28 204 28 190V138Q28 124 42 124";
    var track = el("path", { d: trackD, fill: "none", stroke: C.line, "stroke-width": 1.6 }, svg);
    el("path", { d: "M256 124H276M271 120L276 124L271 128", fill: "none", stroke: C.line, "stroke-width": 1.6, "stroke-linejoin": "round" }, svg);
    el("path", { d: "M154 199L148 204L154 209", fill: "none", stroke: C.mid, "stroke-width": 1.6, "stroke-linejoin": "round" }, svg);
    txt(svg, 150, 224, "re-entrant", { fill: C.muted, anchor: "middle", size: 10 });
    var L = track.getTotalLength();

    var view = el("g", {}, svg);
    var lots = [];
    for (var i = 0; i < 64; i++) lots.push(el("rect", { width: 8, height: 8, rx: 2, fill: C.navy, opacity: 0 }, view));
    var names = ["depo", "litho", "etch", "CMP"], hot;
    names.forEach(function (n, k) {
      var x = 52 + 52 * k;
      el("rect", { x: x, y: 106, width: 40, height: 36, rx: 6, fill: C.pale, stroke: C.mid, "stroke-width": 1.6 }, svg);
      if (k === 1) hot = el("rect", { x: x, y: 106, width: 40, height: 36, rx: 6, fill: C.paleOrange, stroke: C.orange, "stroke-width": 2 }, svg);
      txt(svg, x + 20, 128, n, { fill: C.navy, anchor: "middle", size: 10 });
    });
    var queue = [];
    for (i = 0; i < 8; i++) queue.push(el("rect", { x: 114 + 12 * (i % 2), y: 93 - 12 * Math.floor(i / 2), width: 9, height: 9, rx: 2, fill: C.navy }, view));

    txt(svg, 30, 251, "release", { fill: C.label, size: 10.5 });
    el("rect", { x: 82, y: 243, width: 186, height: 8, rx: 4, fill: C.grid }, svg);
    var relBar = el("rect", { x: 82, y: 243, height: 8, rx: 4, fill: C.mid }, svg);
    var capX = 82 + 186 / R1;
    el("line", { x1: capX, y1: 238, x2: capX, y2: 256, stroke: C.muted, "stroke-width": 1.6, "stroke-dasharray": "3 2" }, svg);

    // precompute spawn times (bottleneck-limited flow) and the bottleneck queue
    var spawns = [], qArr = [], phi = 0, q = 0, DT = 20;
    for (var t0 = 0; t0 <= T; t0 += DT) {
      var rr = rate(t0), served = Math.min(rr, 1);
      phi += served * DT / SVC; q += (rr - served) * DT / SVC;
      if (phi >= spawns.length) spawns.push(t0);
      qArr.push(Math.min(q, 8));
    }

    // throughput panel
    RA.card(svg, 292, 28, 170, 238);
    txt(svg, 304, 48, "Throughput", { fill: C.navy });
    var PX = function (r) { return 312 + 136 * r / R1; };
    var PY = function (v) { return 236 - 110 * v; };
    var TH = function (r) { return r / Math.pow(1 + Math.pow(r, 6), 1 / 6); };
    var pv = el("g", {}, svg);
    var band = el("rect", { x: 308, width: 144, fill: C.paleOrange }, pv);
    var estLine = el("line", { x1: 308, x2: 452, stroke: C.orange, "stroke-width": 2 }, pv);
    var estLbl = txt(pv, 450, 0, "estimate", { fill: C.orange, anchor: "end", size: 10 });
    var estMark = el("path", { d: "M0 -5L5 0L0 5L-5 0Z", fill: C.orange }, pv);
    el("line", { x1: 308, y1: PY(1), x2: 452, y2: PY(1), stroke: C.muted, "stroke-width": 1.8, "stroke-dasharray": "5 4" }, svg);
    el("path", { d: "M308 236H452M308 236V70", stroke: C.line, "stroke-width": 1.4 }, svg);
    txt(svg, 452, 252, "release rate", { fill: C.muted, anchor: "end", size: 10 });
    var obs = el("polyline", { fill: "none", stroke: C.navy, "stroke-width": 2.2, "stroke-linejoin": "round" }, pv);
    var NP = 16, rnd = RA.rng(11), pts = [], dots = [];
    for (i = 0; i < NP; i++) {
      var rj = lerp(0.2, R1, i / (NP - 1));
      pts.push({ r: rj, v: TH(rj) + (rnd() - 0.5) * 0.06 });
      dots.push(el("circle", { cx: PX(rj), cy: PY(pts[i].v), r: 3, fill: C.navy }, pv));
    }
    var op = el("circle", { r: 5, fill: C.navy, stroke: C.white, "stroke-width": 2 }, pv);

    RA.legend(svg, 22, 288, "box", C.navy, "lot");
    RA.legend(svg, 80, 288, "line", C.navy, "throughput");
    RA.legend(svg, 186, 288, "dash", C.muted, "capacity");
    RA.legend(svg, 274, 288, "line", C.orange, "capacity estimate");

    RA.animate(svg, function (ms) {
      var t = ms % T, rt = rate(t), k;
      var fo = win(t, 0, 300) * (1 - win(t, RAMP + HOLD, T));
      show(RA, view, fo); show(RA, pv, fo); show(RA, relBar, fo);
      // lots on the loop: two full passes, then out
      var n = 0;
      for (k = 0; k < spawns.length && spawns[k] <= t; k++) {
        var s = (t - spawns[k]) * V, x, y, o = clamp(s / 12, 0, 1);
        if (s < 2 * L) { var p = track.getPointAtLength(s % L); x = p.x; y = p.y; }
        else { x = 42 + s - 2 * L; y = 124; o *= 1 - clamp((x - 258) / 16, 0, 1); }
        if (x > 276 || n >= lots.length) continue;
        lots[n].setAttribute("x", x - 4); lots[n].setAttribute("y", y - 4); lots[n].setAttribute("opacity", o);
        n++;
      }
      for (; n < lots.length; n++) lots[n].setAttribute("opacity", 0);
      var ql = qArr[Math.min(Math.floor(t / 20), qArr.length - 1)];
      queue.forEach(function (b, j) { show(RA, b, ql - j); });
      show(RA, hot, ql / 1.2);
      relBar.setAttribute("width", 186 * rt / R1);
      // throughput curve, operating point, capacity estimate
      var seen = [];
      pts.forEach(function (pt, j) {
        var on = rt >= pt.r;
        dots[j].setAttribute("opacity", on ? 1 : 0);
        if (on) seen.push(PX(pt.r) + "," + PY(pt.v));
      });
      seen.push(PX(rt) + "," + PY(TH(rt)));
      obs.setAttribute("points", seen.join(" "));
      op.setAttribute("cx", PX(rt)); op.setAttribute("cy", PY(TH(rt)));
      var e = win(rt, 0.75, 1.6), c = lerp(1.3, 1.0, e), w = lerp(0.24, 0.025, e), eo = win(rt, 0.4, 0.6);
      band.setAttribute("y", PY(c + w)); band.setAttribute("height", PY(c - w) - PY(c + w));
      estLine.setAttribute("y1", PY(c)); estLine.setAttribute("y2", PY(c));
      estLbl.setAttribute("y", PY(c + w) - 5);
      estMark.setAttribute("transform", "translate(308 " + PY(c) + ")");
      [band, estLine, estLbl, estMark].forEach(function (nd) { show(RA, nd, eo); });
    }, 8400);
  }]);

  // \u2500\u2500 3. reconfigurable manufacturing system \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  Q.push(["prod-rms", function (svg, RA) {
    var C = RA.colors(), el = RA.el, txt = RA.txt, win = RA.win, lerp = RA.lerp, clamp = RA.clamp;
    RA.background(svg, "prod-rms-grid");
    var TYPE = [C.navy, C.mid, C.light], LET = ["A", "B", "C"];
    var HALF = 6500, T = 2 * HALF;
    var mixA = [0.6, 0.2, 0.2], mixB = [0.2, 0.4, 0.4];
    var cfgA = [0, 0, 0, 1, 2], cfgB = [0, 1, 2, 1, 2];
    var swaps = [[1, 2500, 3500], [2, 3300, 4300]];

    // the line
    RA.card(svg, 18, 28, 290, 238);
    txt(svg, 30, 48, "Reconfigurable line", { fill: C.navy });
    var status = txt(svg, 296, 48, "", { anchor: "end", size: 10.5 });
    el("rect", { x: 28, y: 156, width: 270, height: 8, rx: 4, fill: C.grid }, svg);
    el("path", { d: "M290 152L297 160L290 168", fill: "none", stroke: C.line, "stroke-width": 1.6, "stroke-linejoin": "round" }, svg);
    var lotG = el("g", {}, svg), lots = [];
    for (var i = 0; i < 12; i++) lots.push(el("rect", { y: 145, width: 9, height: 9, rx: 2, opacity: 0 }, lotG));
    var mods = [];
    for (i = 0; i < 5; i++) {
      var x = 36 + 54 * i, g = el("g", {}, svg);
      var body = el("rect", { x: x, y: 72, width: 40, height: 64, rx: 6, fill: C.white, stroke: C.mid, "stroke-width": 1.6 }, g);
      var head = el("rect", { x: x + 5, y: 77, width: 30, height: 10, rx: 3 }, g);
      var lt = txt(g, x + 20, 108, "", { fill: C.navy, anchor: "middle", size: 12.5, weight: 700 });
      el("line", { x1: x + 20, y1: 116, x2: x + 20, y2: 124, stroke: C.mid, "stroke-width": 2 }, g);
      el("path", { d: "M" + (x + 15) + " 124H" + (x + 25) + "L" + (x + 20) + " 130Z", fill: C.mid }, g);
      mods.push({ g: g, body: body, head: head, lt: lt });
    }
    // demand vs line mix bars
    function bar(y, name) {
      txt(svg, 30, y + 10, name, { fill: C.label, size: 10.5 });
      var segs = [], lets = [];
      for (var k = 0; k < 3; k++) {
        segs.push(el("rect", { y: y, height: 13, fill: TYPE[k], stroke: C.white, "stroke-width": 1.5 }, svg));
        lets.push(txt(svg, 0, y + 10, LET[k], { fill: k < 2 ? C.white : C.navy, anchor: "middle", size: 9.5, weight: 700 }));
      }
      return function (mix) {
        var x0 = 90;
        for (var k = 0; k < 3; k++) {
          var w = 206 * mix[k];
          segs[k].setAttribute("x", x0); segs[k].setAttribute("width", w);
          lets[k].setAttribute("x", x0 + w / 2);
          x0 += w;
        }
      };
    }
    var demandBar = bar(196, "demand");
    var lineBar = bar(226, "line mix");

    // throughput gauge
    RA.card(svg, 318, 28, 144, 238);
    txt(svg, 330, 48, "Throughput", { fill: C.navy });
    var GX = 390, GY = 178, GR = 50;
    var pt = function (v, r) { var a = Math.PI * (1 - v); return [GX + r * Math.cos(a), GY - r * Math.sin(a)]; };
    var arc = function (v0, v1) {
      var a = pt(v0, GR), b = pt(v1, GR);
      return "M" + a[0] + " " + a[1] + "A" + GR + " " + GR + " 0 0 1 " + b[0] + " " + b[1];
    };
    el("path", { d: arc(0, 1), fill: "none", stroke: C.grid, "stroke-width": 12, "stroke-linecap": "round" }, svg);
    var valArc = el("path", { fill: "none", stroke: C.navy, "stroke-width": 12, "stroke-linecap": "round" }, svg);
    var DEM = 0.85, d0 = pt(DEM, GR - 13), d1 = pt(DEM, GR + 13);
    el("line", { x1: d0[0], y1: d0[1], x2: d1[0], y2: d1[1], stroke: C.muted, "stroke-width": 2, "stroke-dasharray": "3 2" }, svg);
    var needle = el("line", { x1: GX, y1: GY, stroke: C.navy, "stroke-width": 3, "stroke-linecap": "round" }, svg);
    el("circle", { cx: GX, cy: GY, r: 5, fill: C.navy }, svg);
    var gTxt = txt(svg, GX, 214, "", { anchor: "middle", size: 10.5 });

    RA.legend(svg, 22, 288, "box", C.navy, "type A");
    RA.legend(svg, 82, 288, "box", C.mid, "type B");
    RA.legend(svg, 142, 288, "box", C.light, "type C");
    RA.legend(svg, 204, 288, "box", C.orange, "reconfiguring");
    RA.legend(svg, 304, 288, "dash", C.muted, "demand");
    RA.legend(svg, 376, 288, "line", C.navy, "throughput");

    function mixAt(t) {               // demand mix at time t (loop: A -> B -> A)
      var h = t % T, f = h < HALF ? win(h, 1000, 1900) : 1 - win(h - HALF, 1000, 1900);
      return [0, 1, 2].map(function (k) { return lerp(mixA[k], mixB[k], f); });
    }
    function hash(k) { var s = Math.sin(k * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); }
    var SP = 420, VB = 0.075, LIFE = 270 / VB;

    RA.animate(svg, function (ms) {
      var t = ms % T, back = t >= HALF, h = back ? t - HALF : t;
      var from = back ? cfgB : cfgA, to = back ? cfgA : cfgB;
      var cap = [0, 0, 0], busy = false;
      mods.forEach(function (m, i) {
        var p = 0;
        swaps.forEach(function (s) { if (s[0] === i) p = clamp((h - s[1]) / (s[2] - s[1]), 0, 1); });
        var bump = Math.sin(Math.PI * p), cur = p < 0.5 ? from[i] : to[i];
        if (p > 0 && p < 1) busy = true;
        m.g.setAttribute("transform", "translate(0 " + (-14 * RA.ease(bump * 1.2)) + ")");
        m.g.setAttribute("opacity", 1 - 0.75 * RA.ease(bump * 1.25));
        m.head.setAttribute("fill", TYPE[cur]);
        m.lt.textContent = LET[cur];
        var hl = clamp(bump * 3, 0, 1);
        m.body.setAttribute("stroke", hl > 0.02 ? C.orange : C.mid);
        m.body.setAttribute("stroke-width", 1.6 + 0.8 * hl);
        m.body.setAttribute("fill", hl > 0.02 ? C.paleOrange : C.white);
        var f = win(p, 0.3, 0.7);
        cap[from[i]] += (1 - f) / 5; cap[to[i]] += f / 5;
      });
      var dm = mixAt(t);
      demandBar(dm); lineBar(cap);
      var tv = 0.5 * (Math.abs(dm[0] - cap[0]) + Math.abs(dm[1] - cap[1]) + Math.abs(dm[2] - cap[2]));
      var v = DEM - 0.9 * tv;
      valArc.setAttribute("d", arc(0, Math.max(v, 0.001)));
      var nd = pt(v, GR - 16);
      needle.setAttribute("x2", nd[0]); needle.setAttribute("y2", nd[1]);
      gTxt.textContent = tv < 0.02 ? "meets demand" : "below demand";
      gTxt.setAttribute("fill", tv < 0.02 ? C.navy : C.label);
      var st = h < 1000 ? ["steady", C.muted] : busy || (h > 2500 && h < 4300) ? ["reconfiguring", C.orange]
        : h < 4300 ? ["demand shift", C.navy] : ["matched", C.navy];
      status.textContent = st[0]; status.setAttribute("fill", st[1]);
      // lots on the conveyor, product types follow the line mix
      var k1 = Math.floor(ms / SP), n = 0;
      for (var k = k1; k >= 0 && ms - k * SP < LIFE && n < lots.length; k--) {
        var u = hash(k), mx = mixAt(k * SP), ty = u < mx[0] ? 0 : u < mx[0] + mx[1] ? 1 : 2;
        var xx = 30 + (ms - k * SP) * VB;
        lots[n].setAttribute("x", xx); lots[n].setAttribute("fill", TYPE[ty]);
        lots[n].setAttribute("opacity", clamp((xx - 30) / 10, 0, 1) * (1 - clamp((xx - 274) / 12, 0, 1)));
        n++;
      }
      for (; n < lots.length; n++) lots[n].setAttribute("opacity", 0);
    }, 3000);
  }]);
})();
