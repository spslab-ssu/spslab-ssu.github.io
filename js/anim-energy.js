/*
  Application animations: energy systems.
    <svg data-anim="energy-peak">   \u2014 EV charging shifted to the night valley, V2G shaves the evening peak
    <svg data-anim="energy-ess">    \u2014 storage charges in cheap periods and discharges in expensive ones
    <svg data-anim="energy-robot">  \u2014 mobile charging robots route through a parking lot
  Registers through window.ResearchAnimQueue (see js/research-anim.js).
*/
(function () {
  "use strict";
  var Q = (window.ResearchAnimQueue = window.ResearchAnimQueue || []);

  function gauss(x, c, s) { var z = (x - c) / s; return Math.exp(-0.5 * z * z); }

  // \u2500\u2500 1. peak shaving with smart charging and V2G \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  Q.push(["energy-peak", function (svg, RA) {
    var C = RA.colors(), el = RA.el, txt = RA.txt, win = RA.win, lerp = RA.lerp, clamp = RA.clamp;
    RA.background(svg, "energy-peak-grid");

    RA.card(svg, 18, 28, 444, 238);
    txt(svg, 30, 48, "System load over a day", { fill: C.navy });
    var status = txt(svg, 450, 48, "", { fill: C.muted, anchor: "end", size: 10.5 });

    var N = 96;
    var X = function (x) { return 48 + 396 * x; };
    var Y = function (v) { return 240 - 190 * v; };
    // base load: morning rise, midday plateau, evening peak, night valley
    var base = function (x) {
      return 0.18 + 0.16 * gauss(x, 0.12, 0.07) + 0.2 * gauss(x, 0.35, 0.13) + 0.34 * gauss(x, 0.57, 0.075) + 0.04 * gauss(x, 1.02, 0.08);
    };
    var CAP = 0.45;                                   // V2G shaves the base load above this level

    el("path", { d: "M44 240H448", stroke: C.line, "stroke-width": 1.4 }, svg);
    [["morning", 0.12], ["midday", 0.35], ["evening", 0.57], ["night", 0.82]].forEach(function (a) {
      txt(svg, X(a[1]), 256, a[0], { fill: C.muted, anchor: "middle", size: 10 });
    });

    var baseArea = el("polygon", { fill: C.pale }, svg);
    var evArea = el("polygon", { fill: C.teal, "fill-opacity": 0.45, stroke: C.teal, "stroke-width": 1.2, "stroke-linejoin": "round" }, svg);
    var v2gArea = el("polygon", { fill: C.orange, "fill-opacity": 0.35 }, svg);
    var net = el("polyline", { fill: "none", stroke: C.navy, "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    var ghost = el("line", { x1: 48, x2: 444, stroke: C.muted, "stroke-width": 1.4, "stroke-dasharray": "5 4" }, svg);
    var peak = el("line", { x1: 48, x2: 444, stroke: C.navy, "stroke-width": 1.6, "stroke-dasharray": "5 4" }, svg);
    var peakLbl = txt(svg, 444, 0, "peak", { fill: C.navy, anchor: "end", size: 10 });
    var arrow = el("path", { fill: "none", stroke: C.orange, "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);

    RA.legend(svg, 22, 288, "line", C.navy, "net system load");
    RA.legend(svg, 146, 288, "box", C.teal, "EV charging");
    RA.legend(svg, 248, 288, "box", C.orange, "V2G discharge");
    RA.legend(svg, 364, 288, "dash", C.navy, "peak level");

    function poly(lo, hi) {
      var p = [], i;
      for (i = 0; i <= N; i++) p.push(X(i / N) + "," + Y(hi[i]));
      for (i = N; i >= 0; i--) p.push(X(i / N) + "," + Y(lo[i]));
      return p.join(" ");
    }

    var T = 12000;
    var peak0 = 0;
    for (var i = 0; i <= N; i++) peak0 = Math.max(peak0, base(i / N) + 0.17 * gauss(i / N, 0.6, 0.055));

    RA.animate(svg, function (ms) {
      var t = ms % T;
      var m = win(t, 0, 900) * (1 - win(t, 10800, T));           // EV load grows in, fades out at loop end
      var shift = win(t, 1800, 4600);                            // evening -> night valley
      var s = win(t, 5400, 7800);                                // V2G discharge
      var c = lerp(0.6, 0.84, shift), amp = m * (0.17 + 0.05 * s);
      var b = [], nb = [], top = [], pk = 0;
      for (var i = 0; i <= N; i++) {
        var x = i / N, bv = base(x), v = m * s * Math.max(0, bv - CAP);
        b.push(bv); nb.push(bv - v);
        top.push(bv - v + amp * gauss(x, c, 0.055));
        pk = Math.max(pk, top[i]);
      }
      var zero = b.map(function () { return 0; });
      baseArea.setAttribute("points", poly(zero, nb));
      evArea.setAttribute("points", poly(nb, top));
      v2gArea.setAttribute("points", poly(nb, b));
      v2gArea.setAttribute("opacity", s > 0.001 && m > 0.001 ? 1 : 0);
      net.setAttribute("points", top.map(function (v, i) { return X(i / N) + "," + Y(v); }).join(" "));

      peak.setAttribute("y1", Y(pk)); peak.setAttribute("y2", Y(pk));
      peakLbl.setAttribute("y", Y(pk) - 5);
      var drop = clamp((peak0 - pk) / (peak0 - CAP), 0, 1);
      var show = m * clamp(drop * 6, 0, 1);
      ghost.setAttribute("y1", Y(peak0)); ghost.setAttribute("y2", Y(peak0));
      ghost.setAttribute("opacity", show);
      var ax = 412, y0 = Y(peak0) + 4, y1 = Y(pk) - 14;
      arrow.setAttribute("d", y1 - y0 > 8 ? "M" + ax + " " + y0 + "V" + y1 + "M" + (ax - 4) + " " + (y1 - 5) + "L" + ax + " " + y1 + "L" + (ax + 4) + " " + (y1 - 5) : "");
      arrow.setAttribute("opacity", show);

      status.textContent = t < 1800 ? "uncontrolled charging" : (t < 5400 ? "smart charging" : "smart charging + V2G");
      status.setAttribute("fill", t < 1800 ? C.muted : (t < 5400 ? C.teal : C.orange));
      status.setAttribute("opacity", m);
    }, 9200);
  }]);

  // \u2500\u2500 2. energy storage scheduling under time-of-use prices \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  Q.push(["energy-ess", function (svg, RA) {
    var C = RA.colors(), el = RA.el, txt = RA.txt, win = RA.win, lerp = RA.lerp, clamp = RA.clamp;
    RA.background(svg, "energy-ess-grid");

    var level = [1, 1, 1, 2, 3, 3, 2, 1, 1, 3, 3, 2];
    var delta = [0.25, 0.25, 0.25, 0, -0.35, -0.35, 0, 0.25, 0.25, -0.275, -0.275, 0];
    var S = level.length, soc = [0.15];
    for (var k = 0; k < S; k++) soc.push(soc[k] + delta[k]);
    var x0 = 42, x1 = 350, w = (x1 - x0) / S;
    var X = function (u) { return x0 + (x1 - x0) * u; };
    var mode = function (k) { return delta[k] > 0 ? 1 : (delta[k] < 0 ? -1 : 0); };
    var modeColor = function (md) { return md > 0 ? C.teal : (md < 0 ? C.orange : C.mid); };
    var socAt = function (u) {
      var f = clamp(u, 0, 1) * S, j = Math.min(Math.floor(f), S - 1);
      return lerp(soc[j], soc[j + 1], f - j);
    };

    // price panel
    RA.card(svg, 18, 28, 344, 100);
    txt(svg, 30, 48, "Time-of-use price", { fill: C.navy });
    el("path", { d: "M38 118H354", stroke: C.line, "stroke-width": 1.4 }, svg);
    var barFill = [null, C.light, C.mid, C.navy];
    var bars = level.map(function (lv, j) {
      var h = 16 * lv + 4;
      return el("rect", { x: x0 + j * w + 1.5, y: 118 - h, width: w - 3, height: h, rx: 2.5, fill: barFill[lv] }, svg);
    });

    // state-of-charge panel
    RA.card(svg, 18, 138, 344, 128);
    txt(svg, 30, 158, "State of charge", { fill: C.navy });
    var Y = function (v) { return 252 - 78 * v; };
    var bands = [];
    for (k = 0; k < S; k++) {
      var md = mode(k);
      bands.push(md ? el("rect", { x: x0 + k * w, y: Y(1) - 4, height: Y(0) - Y(1) + 4, width: 0, fill: modeColor(md), "fill-opacity": 0.12 }, svg) : null);
    }
    el("path", { d: "M38 252H354", stroke: C.line, "stroke-width": 1.4 }, svg);
    el("path", { d: "M" + x0 + " " + Y(1) + "H" + x1, stroke: C.muted, "stroke-width": 1.2, "stroke-dasharray": "4 3" }, svg);
    txt(svg, x1, Y(1) - 6, "capacity", { fill: C.muted, anchor: "end", size: 10 });
    var segs = [];
    for (k = 0; k < S; k++) segs.push(el("polyline", { fill: "none", stroke: modeColor(mode(k)), "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg));

    var cursor = el("line", { y1: 56, y2: 256, stroke: C.navy, "stroke-width": 1.3, "stroke-dasharray": "3 3" }, svg);
    var dot = el("circle", { r: 5, stroke: C.white, "stroke-width": 2 }, svg);

    // battery gauge
    RA.card(svg, 374, 28, 88, 238);
    txt(svg, 418, 48, "Battery", { fill: C.navy, anchor: "middle" });
    el("rect", { x: 409, y: 68, width: 18, height: 8, rx: 2, fill: C.navy }, svg);
    el("rect", { x: 396, y: 75, width: 44, height: 140, rx: 7, fill: C.white, stroke: C.navy, "stroke-width": 2 }, svg);
    var gauge = el("rect", { x: 401, width: 34, rx: 4 }, svg);
    for (k = 1; k < 4; k++) el("path", { d: "M396 " + (75 + 35 * k) + "h6M434 " + (75 + 35 * k) + "h6", stroke: C.line, "stroke-width": 1.2 }, svg);
    var modeTxt = txt(svg, 418, 240, "", { anchor: "middle", size: 10.5 });

    RA.legend(svg, 22, 288, "box", C.light, "off-peak price").setAttribute("fill", C.mid);
    RA.legend(svg, 132, 288, "box", C.navy, "peak price");
    RA.legend(svg, 226, 288, "line", C.teal, "charge");
    RA.legend(svg, 300, 288, "line", C.orange, "discharge");

    var T = 12000, A = 500, B = 9500;
    RA.animate(svg, function (ms) {
      var t = ms % T;
      var u = clamp((t - A) / (B - A), 0, 1);
      var fade = 1 - win(t, 11000, T), on = win(t, 0, A) * fade;
      var cx = X(u), j = Math.min(Math.floor(u * S), S - 1), sv = socAt(u), md = t >= B ? 0 : mode(j);

      bars.forEach(function (b, i) { b.setAttribute("opacity", i === j && t < B ? 1 : 0.7 + 0.3 * (1 - on)); });
      for (var k = 0; k < S; k++) {
        var a = k / S, e = Math.min((k + 1) / S, u);
        if (bands[k]) {
          bands[k].setAttribute("width", Math.max(0, X(e) - X(a)));
          bands[k].setAttribute("opacity", fade);
        }
        if (u <= a) { segs[k].setAttribute("points", ""); continue; }
        segs[k].setAttribute("points", X(a) + "," + Y(soc[k]) + " " + X(e) + "," + Y(socAt(e)));
        segs[k].setAttribute("opacity", fade);
      }
      cursor.setAttribute("x1", cx); cursor.setAttribute("x2", cx);
      cursor.setAttribute("opacity", on);
      dot.setAttribute("cx", cx); dot.setAttribute("cy", Y(sv));
      dot.setAttribute("fill", modeColor(md));
      dot.setAttribute("opacity", on);

      var h = 130 * sv;
      gauge.setAttribute("y", 210 - h); gauge.setAttribute("height", h);
      gauge.setAttribute("fill", modeColor(md));
      modeTxt.textContent = md > 0 ? "charging" : (md < 0 ? "discharging" : "idle");
      modeTxt.setAttribute("fill", modeColor(md));
    }, 5300);
  }]);

  // \u2500\u2500 3. mobile charging robots in a parking lot \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  Q.push(["energy-robot", function (svg, RA) {
    var C = RA.colors(), el = RA.el, txt = RA.txt, win = RA.win, lerp = RA.lerp, clamp = RA.clamp;
    RA.background(svg, "energy-robot-grid");

    RA.card(svg, 18, 28, 444, 238);
    txt(svg, 30, 48, "Parking lot (top view)", { fill: C.navy });
    var status = txt(svg, 450, 48, "", { fill: C.muted, anchor: "end", size: 10.5 });

    // geometry: four stall rows, two driving aisles, a lane on the left with the robot hub
    var NC = 11, sx0 = 92, sw = 32, sh = 34;
    var rowsY = [58, 126, 160, 228];            // top edge of each stall row
    var aisle = [109, 211];                     // aisle centre lines
    var laneX = 66;
    var stallX = function (c) { return sx0 + c * sw; };
    var lot = el("g", {}, svg);
    // pavement
    el("rect", { x: laneX - 12, y: aisle[0] - 12, width: sx0 + NC * sw - laneX + 12, height: 24, fill: C.bg }, lot);
    el("rect", { x: laneX - 12, y: aisle[1] - 12, width: sx0 + NC * sw - laneX + 12, height: 24, fill: C.bg }, lot);
    el("rect", { x: laneX - 12, y: aisle[0] - 12, width: 24, height: aisle[1] - aisle[0] + 24, fill: C.bg }, lot);
    // stall lines
    rowsY.forEach(function (ry, r) {
      var open = r === 0 || r === 2 ? ry + sh : ry;            // side facing the aisle
      var back = r === 0 || r === 2 ? ry : ry + sh;
      el("path", { d: "M" + sx0 + " " + back + "H" + (sx0 + NC * sw), stroke: C.line, "stroke-width": 1.2 }, lot);
      for (var c = 0; c <= NC; c++) el("path", { d: "M" + stallX(c) + " " + ry + "V" + (ry + sh), stroke: C.line, "stroke-width": 1.2 }, lot);
    });
    // hub
    el("rect", { x: 26, y: 146, width: 26, height: 30, rx: 5, fill: C.pale, stroke: C.navy, "stroke-width": 1.6 }, svg);
    txt(svg, 39, 192, "hub", { fill: C.navy, anchor: "middle", size: 10 });

    // parked cars (deterministic occupancy) and charging requests
    var r = RA.rng(11), cars = {}, req = [[0, 2], [1, 5], [0, 8], [2, 3], [3, 6], [2, 9]];
    var isReq = {};
    req.forEach(function (q) { isReq[q[0] + "," + q[1]] = true; });
    var carG = el("g", {}, svg);
    for (var rr = 0; rr < 4; rr++) for (var c = 0; c < NC; c++) {
      var key = rr + "," + c;
      if (!isReq[key] && r() < 0.3) continue;
      var x = stallX(c) + 7, y = rowsY[rr] + 5, nose = rr === 0 || rr === 2 ? 1 : -1;
      var g = el("g", {}, carG), body = { x: x, y: y, width: 18, height: 24, rx: 5 };
      var car = { base: el("rect", Object.assign({ fill: C.light }, body), g) };
      if (isReq[key]) {
        car.req = el("rect", Object.assign({ fill: C.orange }, body), g);
        car.done = el("rect", Object.assign({ fill: C.teal, opacity: 0 }, body), g);
      }
      // windshield on the aisle side
      el("rect", { x: x + 3, y: nose > 0 ? y + 15 : y + 4, width: 12, height: 5, rx: 1.5, fill: C.white, "fill-opacity": 0.75 }, g);
      car.nx = x + 9; car.cy = y + 12; car.ny = nose > 0 ? rowsY[rr] + sh : rowsY[rr];
      cars[key] = car;
    }

    // robot tours: out from the hub along an aisle, visiting requests in turn, then back
    var hub = [52, 161];
    function tour(ai, keys) {
      var ay = aisle[ai], pts = [{ p: hub }, { p: [laneX, hub[1]] }, { p: [laneX, ay] }];
      keys.forEach(function (k) {
        var cr = cars[k];
        pts.push({ p: [cr.nx, ay] });
        pts.push({ p: [cr.nx, cr.ny + (cr.ny < ay ? 5 : -5)], car: cr });
        pts.push({ p: [cr.nx, ay] });
      });
      return pts;
    }
    var tours = [tour(0, ["0,2", "1,5", "0,8"]), tour(1, ["2,3", "3,6", "2,9"])];
    var SPEED = 0.15, DWELL = 650;
    var robots = tours.map(function (pts) {
      var full = pts.concat(pts.slice(0, -1).reverse().map(function (q) { return { p: q.p }; }));
      var ev = [], tt = 0;
      for (var i = 1; i < full.length; i++) {
        var a = full[i - 1].p, b = full[i].p, d = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
        ev.push({ a: a, b: b, t0: tt, t1: tt + d / SPEED, out: i < pts.length });
        tt += d / SPEED;
        if (full[i].car && i < pts.length) { ev.push({ a: b, b: b, t0: tt, t1: tt + DWELL, car: full[i].car, out: true }); tt += DWELL; }
      }
      var route = pts.map(function (q) { return q.p.join(","); }).join(" ");
      var plan = el("polyline", { points: route, fill: "none", stroke: C.mid, "stroke-width": 1.6, "stroke-dasharray": "4 3", "stroke-linejoin": "round" }, svg);
      var done = el("polyline", { fill: "none", stroke: C.navy, "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
      var pulse = el("circle", { r: 10, fill: "none", stroke: C.teal, "stroke-width": 2 }, svg);
      var bot = el("g", {}, svg);
      el("circle", { r: 6.5, fill: C.navy, stroke: C.white, "stroke-width": 2 }, bot);
      el("circle", { r: 2, fill: C.white }, bot);
      return { pts: pts, ev: ev, dur: tt, plan: plan, done: done, pulse: pulse, bot: bot };
    });
    var DUR = Math.max(robots[0].dur, robots[1].dur);

    RA.legend(svg, 22, 288, "box", C.orange, "charge request");
    RA.legend(svg, 138, 288, "box", C.teal, "charged");
    RA.legend(svg, 220, 288, "dash", C.mid, "planned route");
    RA.legend(svg, 332, 288, "ring", C.navy, "charging robot");

    var PLAN0 = 700, PLAN1 = 2300, GO = 2700, HOLD = GO + DUR + 1300, T = HOLD + 1000;
    // path length helper for the progressive plan drawing
    function pathLen(pts) {
      var L = 0;
      for (var i = 1; i < pts.length; i++) L += Math.abs(pts[i].p[0] - pts[i - 1].p[0]) + Math.abs(pts[i].p[1] - pts[i - 1].p[1]);
      return L;
    }
    robots.forEach(function (rb) { rb.L = pathLen(rb.pts); });

    RA.animate(svg, function (ms) {
      var t = ms % T, on = win(t, 0, 500), fade = 1 - win(t, HOLD, T);
      robots.forEach(function (rb) {
        // planning: route revealed progressively
        var pf = win(t, PLAN0, PLAN1);
        var shown = [], acc = 0, target = pf * rb.L;
        shown.push(rb.pts[0].p.join(","));
        for (var i = 1; i < rb.pts.length && acc < target; i++) {
          var a = rb.pts[i - 1].p, b = rb.pts[i].p, d = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
          var f = d > 0 ? clamp((target - acc) / d, 0, 1) : 1;
          shown.push(lerp(a[0], b[0], f) + "," + lerp(a[1], b[1], f));
          acc += d;
        }
        rb.plan.setAttribute("points", shown.join(" "));
        rb.plan.setAttribute("opacity", fade);

        // travel
        var tau = clamp(t - GO, 0, rb.dur + 1), pos = rb.ev[0].a, trail = [rb.ev[0].a.join(",")], charging = null;
        for (var e = 0; e < rb.ev.length; e++) {
          var ev = rb.ev[e];
          if (ev.car) {
            var cf = clamp((tau - ev.t0) / (ev.t1 - ev.t0), 0, 1);
            ev.car.done.setAttribute("opacity", cf * fade);
            if (tau >= ev.t0 && tau < ev.t1) charging = { c: ev.car, f: cf };
            continue;
          }
          if (tau < ev.t0) continue;
          var g = clamp((tau - ev.t0) / (ev.t1 - ev.t0), 0, 1);
          pos = [lerp(ev.a[0], ev.b[0], g), lerp(ev.a[1], ev.b[1], g)];
          if (ev.out) trail.push(pos.join(","));
        }
        rb.done.setAttribute("points", trail.join(" "));
        rb.done.setAttribute("opacity", fade);
        rb.bot.setAttribute("transform", "translate(" + pos[0] + " " + pos[1] + ")");
        rb.bot.setAttribute("opacity", on);
        if (charging) {
          rb.pulse.setAttribute("cx", charging.c.nx);
          rb.pulse.setAttribute("cy", charging.c.cy);
          rb.pulse.setAttribute("r", 8 + 8 * charging.f);
          rb.pulse.setAttribute("opacity", 1 - charging.f);
        } else rb.pulse.setAttribute("opacity", 0);
      });
      var txtS = t < PLAN0 ? "requests" : (t < GO ? "planning routes" : (t < GO + DUR ? "charging" : "all served"));
      status.textContent = txtS;
      status.setAttribute("fill", txtS === "all served" ? C.teal : (txtS === "requests" ? C.orange : C.muted));
    }, GO + DUR * 0.55);
  }]);
})();
