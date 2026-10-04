/*
  Research page animations (inline SVG, no libraries).
    <svg data-anim="cutting-plane">  \u2014 LP relaxation \u2192 valid inequalities \u2192 integer optimum
    <svg data-anim="robust">         \u2014 uncertainty set drives a constraint; nominal vs robust solution
  Each runs only while visible; with prefers-reduced-motion a single still frame is drawn.
*/
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var LIGHT = {
    navy: "#123262", mid: "#5f7bb0", light: "#a9badb", pale: "#e6ecf6",
    orange: "#e07b2c", soft: "#e8913f", paleOrange: "#fff4ea",
    teal: "#3bb3a3", line: "#c2ccdd", border: "#dfe5ef", muted: "#9aa8c2",
    label: "#4a5a7a", bg: "#f8fafd", grid: "#e4e9f2", red: "#d64545", white: "#ffffff"
  };
  // dark theme: structure colours lightened, surfaces darkened ("white" = card / knock-out colour)
  var DARK = {
    navy: "#9dbbf0", mid: "#7193d0", light: "#4a6290", pale: "#22324f",
    orange: "#f08a3c", soft: "#f0a35a", paleOrange: "#3a2817",
    teal: "#4cc7b6", line: "#3a4862", border: "#2c3a52", muted: "#7d8aa3",
    label: "#b8c1d0", bg: "#141e2f", grid: "#1c273a", red: "#f06a6a", white: "#1a2638"
  };
  var C = LIGHT;
  function isDark() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // \u2500\u2500 helpers \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function label(parent, x, y, text, color, anchor) {
    var t = el("text", {
      x: x, y: y, fill: color || C.label, "font-size": 11.5, "font-weight": 600,
      "letter-spacing": 0.3, "text-anchor": anchor || "start", "class": "lbl"
    }, parent);
    t.textContent = text;
    return t;
  }
  function background(svg, id) {
    var defs = el("defs", {}, svg);
    var pat = el("pattern", { id: id, width: 16, height: 16, patternUnits: "userSpaceOnUse" }, defs);
    el("path", { d: "M16 0H0V16", fill: "none", stroke: C.grid, "stroke-width": 1 }, pat);
    el("rect", { width: 480, height: 300, fill: C.bg }, svg);
    el("rect", { width: 480, height: 300, fill: "url(#" + id + ")" }, svg);
    return defs;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  // progress of time t inside window [a, b]
  function win(t, a, b) { return ease((t - a) / (b - a)); }

  // keep the part of polygon `poly` with  n\u00b7p <= c  (Sutherland\u2013Hodgman, one half-plane)
  function clip(poly, n, c) {
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var p = poly[i], q = poly[(i + 1) % poly.length];
      var fp = n[0] * p[0] + n[1] * p[1] - c, fq = n[0] * q[0] + n[1] * q[1] - c;
      if (fp <= 0) out.push(p);
      if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
        var s = fp / (fp - fq);
        out.push([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]);
      }
    }
    return out;
  }
  function inside(poly, p) {
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length];
      if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < -1e-9) return false;
    }
    return true;
  }
  function argmax(poly, f) {
    var best = poly[0];
    poly.forEach(function (p) { if (f(p) > f(best)) best = p; });
    return best;
  }

  // run `frame(ms)` with requestAnimationFrame only while the element is on screen
  function animate(svg, frame, stillAt) {
    if (reduce) { frame(stillAt); return; }
    var start = null, raf = null, visible = false;
    function loop(ts) {
      if (!svg.isConnected) return;
      if (start === null) start = ts;
      frame(ts - start);
      raf = visible ? requestAnimationFrame(loop) : null;
    }
    var io = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }, { threshold: 0.15 });
    io.observe(svg);
    frame(0);
  }

  // \u2500\u2500 1. cutting plane \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  function cuttingPlane(svg) {
    background(svg, "cp-grid");
    var X = function (x) { return 60 + 58 * x; };
    var Y = function (y) { return 258 - 50 * y; };
    var P = function (p) { return X(p[0]) + "," + Y(p[1]); };
    var pts = function (poly) { return poly.map(P).join(" "); };

    var defs = svg.querySelector("defs");
    var cp = el("clipPath", { id: "cp-plot" }, defs);
    el("rect", { x: 40, y: 34, width: 330, height: 236 }, cp);

    // axes
    el("path", { d: "M60 258H368M60 258V40", stroke: C.line, "stroke-width": 1.8, fill: "none" }, svg);

    // LP relaxation and the two valid inequalities  (objective: max x + 1.4y)
    var P0 = [[0, 0], [4.5, 0], [4.5, 1.6], [2.6, 3.7], [0, 3.2]];
    var cut1 = { n: [0, 1], from: 4.3, to: 3 };          // y <= 3
    var cut2 = { n: [1, 1], from: 7.3, to: 6 };          // x + y <= 6
    var P1 = clip(P0, cut1.n, cut1.to);
    var P2 = clip(P1, cut2.n, cut2.to);
    var obj = function (p) { return p[0] + 1.4 * p[1]; };
    var v0 = obj(argmax(P0, obj)), v1 = obj(argmax(P1, obj)), v2 = obj(argmax(P2, obj));

    var plot = el("g", { "clip-path": "url(#cp-plot)" }, svg);
    var ghost0 = el("polygon", { points: pts(P0), fill: C.soft, "fill-opacity": 0.16 }, plot);
    var ghost1 = el("polygon", { points: pts(P1), fill: C.soft, "fill-opacity": 0.16 }, plot);
    var poly = el("polygon", { fill: C.pale, stroke: C.mid, "stroke-width": 2, "stroke-linejoin": "round" }, plot);

    // integer lattice points
    var dots = [];
    for (var i = 0; i <= 5; i++) for (var j = 0; j <= 4; j++) {
      var inP = inside(P0, [i, j]);
      dots.push(el("circle", { cx: X(i), cy: Y(j), r: inP ? 3.8 : 3, fill: inP ? C.navy : C.line }, svg));
    }

    var objLine = el("line", { stroke: C.teal, "stroke-width": 2.4, "stroke-linecap": "round" }, plot);
    var cutLine = el("line", { stroke: C.orange, "stroke-width": 2.6, "stroke-dasharray": "7 5" }, plot);

    var lpRing = el("circle", { r: 7, fill: C.paleOrange, stroke: C.orange, "stroke-width": 2.4 }, svg);
    var intMark = el("g", {}, svg);
    el("circle", { r: 9, fill: C.navy }, intMark);
    el("path", { d: "M-4 0L-1 3L4.5 -3", fill: "none", stroke: C.white, "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, intMark);

    var lblLP = label(svg, X(1.05), Y(0.5), "LP relaxation");
    var lblFrac = label(svg, 0, 0, "Fractional optimum", C.orange);
    var lblInt = label(svg, X(3), Y(3) - 16, "Integer optimum", C.navy, "middle");
    // objective direction arrow (max x + 1.4y points up-right on screen)
    var lblObj = el("g", {}, svg);
    el("path", { d: "M392 92L410 70", stroke: C.teal, "stroke-width": 2.2, "stroke-linecap": "round" }, lblObj);
    el("path", { d: "M402.4 72.8L410 70L408.6 78", fill: "none", stroke: C.teal, "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, lblObj);

    // legend under the plot
    var legend = el("g", {}, svg);
    el("line", { x1: 70, y1: 282, x2: 92, y2: 282, stroke: C.teal, "stroke-width": 2.4, "stroke-linecap": "round" }, legend);
    label(legend, 98, 286, "Objective", C.teal);
    el("line", { x1: 180, y1: 282, x2: 202, y2: 282, stroke: C.orange, "stroke-width": 2.6, "stroke-dasharray": "7 5" }, legend);
    var lblCut = label(legend, 208, 286, "Valid inequality", C.orange);

    function setLine(node, a, b) {
      node.setAttribute("x1", X(a[0])); node.setAttribute("y1", Y(a[1]));
      node.setAttribute("x2", X(b[0])); node.setAttribute("y2", Y(b[1]));
    }
    function objAt(v) { setLine(objLine, [v + 1.4, -1], [v - 7, 5]); }
    function cutAt(cut, c) {
      if (cut.n[0] === 0) setLine(cutLine, [-1, c], [6, c]);
      else setLine(cutLine, [c + 1, -1], [c - 5, 5]);
    }
    function show(node, o) { node.setAttribute("opacity", clamp(o, 0, 1)); }

    var T = 12500;
    animate(svg, function (ms) {
      var t = ms % T;
      var fadeIn = win(t, 0, 500), fadeOut = 1 - win(t, 11800, T);

      // polygon after cuts
      var c1 = lerp(cut1.from, cut1.to, win(t, 3000, 4000));
      var c2 = lerp(cut2.from, cut2.to, win(t, 6000, 7000));
      var cur = clip(clip(P0, cut1.n, c1), cut2.n, c2);
      poly.setAttribute("points", pts(cur));
      show(ghost0, t > 3000 ? 1 : 0);
      show(ghost1, t > 6000 ? 1 : 0);

      // objective line sweeps to the current LP optimum
      var v;
      if (t < 2400) v = lerp(0.5, v0, win(t, 600, 2400));
      else if (t < 4400) v = v0;
      else if (t < 5600) v = lerp(v0, v1, win(t, 4400, 5600));
      else if (t < 7400) v = v1;
      else v = lerp(v1, v2, win(t, 7400, 8600));
      objAt(v);
      show(objLine, win(t, 500, 900) * fadeOut);

      // cut line visible while a cut is being applied
      var cutVis = 0, active = cut1, cval = c1;
      if (t >= 2900 && t < 4600) { cutVis = win(t, 2900, 3100) * (1 - win(t, 4300, 4600)); }
      if (t >= 5900 && t < 7600) { cutVis = win(t, 5900, 6100) * (1 - win(t, 7300, 7600)); active = cut2; cval = c2; }
      cutAt(active, cval);
      show(cutLine, cutVis);

      // fractional LP optimum marker
      var frac = null;
      if (t >= 2400 && t < 4300) frac = argmax(P0, obj);
      if (t >= 5600 && t < 7300) frac = argmax(P1, obj);
      if (frac) {
        var pulse = 1 + 0.18 * Math.sin(t / 140);
        lpRing.setAttribute("cx", X(frac[0])); lpRing.setAttribute("cy", Y(frac[1]));
        lpRing.setAttribute("r", 7 * pulse);
        lblFrac.setAttribute("x", X(frac[0]) + 13); lblFrac.setAttribute("y", Y(frac[1]) - 9);
      }
      show(lpRing, frac ? 1 : 0);
      show(lblFrac, frac ? 1 : 0);

      // integer optimum
      var pop = win(t, 8600, 9000);
      var opt = argmax(P2, obj);
      intMark.setAttribute("transform", "translate(" + X(opt[0]) + " " + Y(opt[1]) + ") scale(" + (0.4 + 0.6 * pop) + ")");
      show(intMark, pop * fadeOut);
      show(lblInt, pop * fadeOut);

      [poly, lblLP, lblObj, legend].forEach(function (n) { show(n, fadeIn * fadeOut); });
      dots.forEach(function (d) { show(d, fadeIn * fadeOut); });
    }, 10500);
  }

  // \u2500\u2500 2. robust optimization \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  function robust(svg) {
    background(svg, "ro-grid");

    // uncertainty set: box |\u03bei| <= .25 with budget |\u03be1|+|\u03be2| <= .35  (an octagon)
    var U = [[.25, .10], [.10, .25], [-.10, .25], [-.25, .10], [-.25, -.10], [-.10, -.25], [.10, -.25], [.25, -.10]];
    var ux = function (x) { return 95 + 210 * x; };
    var uy = function (y) { return 150 - 210 * y; };

    el("rect", { x: 20, y: 46, width: 150, height: 208, rx: 12, fill: C.white, stroke: C.border, "stroke-width": 1.6 }, svg);
    el("path", { d: "M34 150H156M95 64V236", stroke: C.grid, "stroke-width": 1.4 }, svg);
    el("polygon", { points: U.map(function (p) { return ux(p[0]) + "," + uy(p[1]); }).join(" "), fill: C.paleOrange, stroke: C.soft, "stroke-width": 2, "stroke-linejoin": "round" }, svg);
    var trail = el("polyline", { fill: "none", stroke: C.soft, "stroke-width": 1.6, "stroke-opacity": 0.5, "stroke-linecap": "round" }, svg);
    var xiDot = el("circle", { r: 5.5, fill: C.orange, stroke: C.white, "stroke-width": 2 }, svg);
    label(svg, 95, 274, "Uncertainty set", C.label, "middle");

    // decision space: max 1.2 x1 + x2   s.t. x1 <= 3.2,  (0.8+\u03be1) x1 + (1+\u03be2) x2 <= 4,  x >= 0
    var X = function (x) { return 214 + 60 * x; };
    var Y = function (y) { return 256 - 44 * y; };
    var P = function (p) { return X(p[0]) + "," + Y(p[1]); };
    var defs = svg.querySelector("defs");
    var cp = el("clipPath", { id: "ro-plot" }, defs);
    el("rect", { x: 200, y: 30, width: 268, height: 240 }, cp);

    var box = [[0, 0], [3.2, 0], [3.2, 5], [0, 5]];
    function region(xi) { return clip(box, [0.8 + xi[0], 1 + xi[1]], 4); }
    var nominal = region([0, 0]);
    var robustR = box;
    U.forEach(function (u) { robustR = clip(robustR, [0.8 + u[0], 1 + u[1]], 4); });
    var obj = function (p) { return 1.2 * p[0] + p[1]; };
    var xN = argmax(nominal, obj), xR = argmax(robustR, obj);
    var worst = argmax(U, function (u) { return u[0] * xR[0] + u[1] * xR[1]; });

    el("path", { d: "M214 256H462M214 256V36", stroke: C.line, "stroke-width": 1.8, fill: "none" }, svg);
    var plot = el("g", { "clip-path": "url(#ro-plot)" }, svg);
    el("polygon", { points: nominal.map(P).join(" "), fill: "none", stroke: C.muted, "stroke-width": 1.6, "stroke-dasharray": "5 4" }, plot);
    el("polygon", { points: robustR.map(P).join(" "), fill: C.pale, stroke: C.mid, "stroke-width": 2, "stroke-linejoin": "round" }, plot);
    var scen = el("line", { stroke: C.orange, "stroke-width": 2.4, "stroke-linecap": "round" }, plot);

    // worst-case vertex of the set for the robust solution
    el("circle", { cx: ux(worst[0]), cy: uy(worst[1]), r: 8, fill: "none", stroke: C.navy, "stroke-width": 1.8, "stroke-dasharray": "3 3" }, svg);
    label(svg, 95, 70, "Worst case", C.navy, "middle");
    el("path", { d: "M" + 112 + " 76L" + (ux(worst[0]) - 5) + " " + (uy(worst[1]) - 7), stroke: C.line, "stroke-width": 1.2 }, svg);

    // nominal solution (breaks) and robust solution (holds)
    var nom = el("g", { transform: "translate(" + X(xN[0]) + " " + Y(xN[1]) + ")" }, svg);
    var nomDot = el("circle", { r: 8, fill: C.white, stroke: C.navy, "stroke-width": 2.4 }, nom);
    var nomX = el("path", { d: "M-3.5 -3.5L3.5 3.5M3.5 -3.5L-3.5 3.5", stroke: C.white, "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0 }, nom);
    var lblNom = label(svg, X(xN[0]) - 14, Y(xN[1]) + 4, "Nominal", C.label, "end");

    var rob = el("g", { transform: "translate(" + X(xR[0]) + " " + Y(xR[1]) + ")" }, svg);
    el("circle", { r: 8.5, fill: C.navy }, rob);
    el("path", { d: "M-4 0L-1 3L4.5 -3", fill: "none", stroke: C.white, "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, rob);
    label(svg, X(xR[0]) - 14, Y(xR[1]) + 4, "Robust", C.navy, "end");

    function xiAt(s) {
      var a = 0.21 * Math.sin(s * 0.9) + 0.07 * Math.sin(s * 2.3 + 1.1);
      var b = 0.21 * Math.sin(s * 0.7 + 2.0) + 0.07 * Math.cos(s * 1.9);
      var k = Math.max(Math.abs(a) / 0.25, Math.abs(b) / 0.25, (Math.abs(a) + Math.abs(b)) / 0.35, 1);
      return [a / k, b / k];
    }

    var hist = [];
    animate(svg, function (ms) {
      var s = ms / 1000;
      var xi = reduce ? worst : xiAt(s);
      xiDot.setAttribute("cx", ux(xi[0])); xiDot.setAttribute("cy", uy(xi[1]));
      hist.push(ux(xi[0]) + "," + uy(xi[1]));
      if (hist.length > 40) hist.shift();
      trail.setAttribute("points", hist.join(" "));

      // this scenario's constraint line
      var a = 0.8 + xi[0], b = 1 + xi[1];
      scen.setAttribute("x1", X(-0.5)); scen.setAttribute("y1", Y((4 + 0.5 * a) / b));
      scen.setAttribute("x2", X(4.5)); scen.setAttribute("y2", Y((4 - 4.5 * a) / b));

      var broken = a * xN[0] + b * xN[1] > 4 + 1e-9;
      nomDot.setAttribute("fill", broken ? C.red : C.white);
      nomDot.setAttribute("stroke", broken ? C.red : C.navy);
      nomX.setAttribute("opacity", broken ? 1 : 0);
      lblNom.setAttribute("fill", broken ? C.red : C.label);
    }, 0);
  }

  function txt(parent, x, y, s, attrs) {
    var t = label(parent, x, y, s, (attrs && attrs.fill) || C.label, (attrs && attrs.anchor) || "start");
    if (attrs && attrs.size) t.setAttribute("font-size", attrs.size);
    if (attrs && attrs.weight) t.setAttribute("font-weight", attrs.weight);
    return t;
  }
  // legend entry: kind = "line" | "dash" | "box" | "ring"
  function legend(svg, x, y, kind, color, text) {
    if (kind === "line") el("line", { x1: x, y1: y - 4, x2: x + 16, y2: y - 4, stroke: color, "stroke-width": 2.4, "stroke-linecap": "round" }, svg);
    if (kind === "dash") el("line", { x1: x, y1: y - 4, x2: x + 16, y2: y - 4, stroke: color, "stroke-width": 1.8, "stroke-dasharray": "4 3" }, svg);
    if (kind === "box") el("rect", { x: x + 3, y: y - 10, width: 11, height: 11, rx: 2.5, fill: color }, svg);
    if (kind === "ring") el("circle", { cx: x + 8, cy: y - 4, r: 4.5, fill: "none", stroke: color, "stroke-width": 2 }, svg);
    return txt(svg, x + 22, y, text, { fill: color, size: 10.5 });
  }
  function card(svg, x, y, w, h) {
    return el("rect", { x: x, y: y, width: w, height: h, rx: 10, fill: C.white, stroke: C.border, "stroke-width": 1.6 }, svg);
  }

  // \u2500\u2500 3. column generation \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  function columnGeneration(svg) {
    background(svg, "cg-grid");
    var cols = [[1, 0, 0, 0, 0], [0, 1, 0, 1, 0], [0, 0, 1, 0, 1],          // initial columns
                [1, 1, 0, 0, 1], [0, 1, 1, 1, 0], [2, 0, 1, 0, 0], [1, 0, 0, 1, 1]];  // priced in
    var duals = [[.9, .8, .7, .6, .5], [.5, .9, .4, .8, .6], [.6, .5, .8, .4, .7], [.45, .6, .55, .7, .5], [.5, .55, .6, .6, .55]];
    var ub = [9.0, 7.6, 6.8, 6.3, 6.1], lb = [3.4, 4.9, 5.5, 5.9, 6.1];
    var cell = 17, cx0 = 74, cy0 = 70, gap = 25;
    var colX = function (k) { return cx0 + gap * k; };
    var shade = [C.pale, C.navy, C.orange];

    // RMP
    card(svg, 22, 36, 236, 168);
    txt(svg, 34, 56, "Restricted master (RMP)", { fill: C.navy });
    txt(svg, 46, 190, "\u03c0", { fill: C.mid, anchor: "middle", size: 13 });
    var dualBars = [];
    for (var r = 0; r < 5; r++) {
      el("rect", { x: 32, y: cy0 + r * (cell + 2), width: 26, height: cell, rx: 3, fill: C.grid }, svg);
      dualBars.push(el("rect", { y: cy0 + r * (cell + 2), height: cell, rx: 3, fill: C.light }, svg));
    }
    function column(parent, a, x, y) {
      var g = el("g", { transform: "translate(" + x + " " + y + ")" }, parent);
      a.forEach(function (v, r) {
        el("rect", { y: r * (cell + 2), width: cell, height: cell, rx: 3, fill: shade[Math.min(v, 2)] }, g);
      });
      return g;
    }
    var colNodes = cols.map(function (a, k) { return column(svg, a, colX(k), cy0); });

    // pricing
    card(svg, 282, 36, 178, 112);
    txt(svg, 294, 56, "Pricing subproblem", { fill: C.navy });
    txt(svg, 296, 88, "c\u0304 = c \u2212 \u03c0\u1d40a", { fill: C.label, size: 12.5 });
    var rc = txt(svg, 296, 116, "", { fill: C.orange, size: 12 });
    var pricingCol = el("g", {}, svg);
    var cand = cols.slice(3).map(function (a) { return column(pricingCol, a, 430, 50); });
    var okMark = el("g", { transform: "translate(438 98)" }, svg);
    el("circle", { r: 11, fill: C.navy }, okMark);
    el("path", { d: "M-5 0L-1.5 3.5L5 -3.5", fill: "none", stroke: C.white, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, okMark);

    // bounds
    card(svg, 282, 162, 178, 104);
    var px = function (k) { return 300 + 36 * k; };
    var py = function (v) { return 256 - (v - 3) * 14; };
    el("path", { d: "M298 256H450", stroke: C.line, "stroke-width": 1.4 }, svg);
    var ubLine = el("polyline", { fill: "none", stroke: C.navy, "stroke-width": 2.4, "stroke-linejoin": "round" }, svg);
    var lbLine = el("polyline", { fill: "none", stroke: C.orange, "stroke-width": 2.4, "stroke-linejoin": "round" }, svg);
    legend(svg, 22, 288, "line", C.navy, "RMP objective (upper)");
    legend(svg, 184, 288, "line", C.orange, "Lagrangian bound (lower)");

    function stepPts(arr, n, f) {
      var p = [];
      for (var k = 0; k <= n; k++) {
        p.push(px(k) + "," + py(arr[k]));
        if (k < n) p.push(px(k + 1) + "," + py(arr[k]));
      }
      return p.join(" ");
    }

    var IT = 2100, T = IT * 4 + 3200;
    animate(svg, function (ms) {
      var t = ms % T, k = Math.min(Math.floor(t / IT), 4), u = (t - k * IT) / IT;
      var done = k >= 4;
      // duals
      var dPrev = duals[Math.max(k - 1, 0)], dNow = duals[k], w = win(u, 0, 0.25);
      dualBars.forEach(function (b, r) {
        var v = lerp(dPrev[r], dNow[r], k === 0 ? 1 : w);
        b.setAttribute("x", 58 - 26 * v); b.setAttribute("width", 26 * v);
      });
      // columns already in the RMP
      colNodes.forEach(function (n, j) {
        var inRmp = j < 3 + k || (j === 3 + k && !done && u > 0.62);
        n.setAttribute("opacity", inRmp ? 1 : 0);
        if (j === 3 + k && !done && u > 0.62) n.setAttribute("opacity", win(u, 0.62, 0.7));
      });
      // candidate column in pricing, then flying to the RMP
      cand.forEach(function (n, j) {
        var on = !done && j === k;
        n.setAttribute("opacity", on ? win(u, 0.12, 0.25) * (1 - win(u, 0.6, 0.66)) : 0);
        if (on) {
          var f = win(u, 0.36, 0.62);
          n.setAttribute("transform", "translate(" + lerp(430, colX(3 + k), f) + " " + lerp(50, cy0, f) + ")");
        }
      });
      rc.textContent = done ? "\u2265 0 : LP optimal" : "< 0 : add column";
      rc.setAttribute("fill", done ? C.navy : C.orange);
      show(rc, done ? win(t, IT * 4, IT * 4 + 300) : win(u, 0.2, 0.3));
      show(okMark, done ? win(t, IT * 4, IT * 4 + 300) : 0);
      // bounds
      var n = done ? 4 : (u > 0.7 ? k + 1 : k);
      ubLine.setAttribute("points", stepPts(ub, n));
      lbLine.setAttribute("points", stepPts(lb, n));
    }, IT * 4 + 1500);

    function show(node, o) { node.setAttribute("opacity", clamp(o, 0, 1)); }
  }

  // \u2500\u2500 4. approximate dynamic programming \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  function adp(svg) {
    background(svg, "adp-grid");
    var NT = 5, NS = 5;
    var X = function (t) { return 46 + 48 * t; };
    var Y = function (s) { return 236 - 40 * s; };
    var vTrue = function (t, s) { return (0.3 + 0.6 * Math.sin(Math.PI * (s + 0.6) / 5.4)) * (1 - 0.1 * t); };
    var paths = [[2, 3, 2, 3, 4], [2, 1, 1, 2, 2], [2, 3, 4, 3, 3], [2, 2, 0, 1, 1], [2, 3, 3, 4, 3], [2, 2, 2, 2, 3], [2, 1, 3, 2, 2], [2, 3, 2, 1, 0]];
    var noise = [0.08, -0.06, 0.05, -0.04, 0.03, -0.02, 0.02, -0.01];
    var alpha = 0.6;

    card(svg, 18, 28, 252, 238);
    txt(svg, 30, 48, "Forward pass", { fill: C.navy });
    var t;
    el("path", { d: "M40 254H244", stroke: C.line, "stroke-width": 1.2 }, svg);
    el("path", { d: "M238 250L245 254L238 258", fill: "none", stroke: C.line, "stroke-width": 1.2 }, svg);
    txt(svg, 252, 258, "t", { fill: C.muted, size: 11 });

    // value-function estimates (precomputed per iteration)
    var V = [];
    var cur = []; for (t = 0; t < NT; t++) { cur.push([]); for (var s = 0; s < NS; s++) cur[t].push(0.25); }
    V.push(JSON.parse(JSON.stringify(cur)));
    paths.forEach(function (p, n) {
      p.forEach(function (s, t) { cur[t][s] = (1 - alpha) * cur[t][s] + alpha * (vTrue(t, s) + noise[n]); });
      V.push(JSON.parse(JSON.stringify(cur)));
    });

    var edges = el("g", { stroke: C.border, "stroke-width": 1.2 }, svg);
    for (t = 0; t < NT - 1; t++) for (s = 0; s < NS; s++) for (var d = -1; d <= 1; d++) {
      if (s + d >= 0 && s + d < NS) el("line", { x1: X(t), y1: Y(s), x2: X(t + 1), y2: Y(s + d) }, edges);
    }
    var pathLine = el("polyline", { fill: "none", stroke: C.orange, "stroke-width": 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    var nodes = [];
    for (t = 0; t < NT; t++) { nodes.push([]); for (s = 0; s < NS; s++) nodes[t].push(el("circle", { cx: X(t), cy: Y(s), r: 8.5, stroke: C.white, "stroke-width": 1.6 }, svg)); }
    var agent = el("circle", { r: 5, fill: C.orange, stroke: C.white, "stroke-width": 2 }, svg);

    // VFA panel for stage t = 2
    card(svg, 284, 28, 178, 238);
    txt(svg, 296, 48, "V\u0304\u207f(s) at stage t", { fill: C.navy });
    var vx = function (s) { return 306 + 34 * s; };
    var vy = function (v) { return 240 - 170 * v; };
    el("path", { d: "M298 240H452M298 240V64", stroke: C.line, "stroke-width": 1.4 }, svg);
    var tc = []; for (s = 0; s <= 40; s++) { var ss = s / 10; tc.push(vx(ss) + "," + vy(vTrue(2, ss))); }
    el("polyline", { points: tc.join(" "), fill: "none", stroke: C.muted, "stroke-width": 1.8, "stroke-dasharray": "5 4" }, svg);
    var vfa = el("polyline", { fill: "none", stroke: C.navy, "stroke-width": 2.6, "stroke-linejoin": "round" }, svg);
    var vfaDots = []; for (s = 0; s < NS; s++) vfaDots.push(el("circle", { r: 3.6, fill: C.navy }, svg));
    var sample = el("circle", { r: 5.5, fill: "none", stroke: C.orange, "stroke-width": 2.2 }, svg);
    legend(svg, 22, 288, "box", C.navy, "visited states: color = V\u0304\u207f");
    legend(svg, 200, 288, "line", C.navy, "V\u0304\u207f estimate");
    legend(svg, 300, 288, "dash", C.muted, "true V");
    legend(svg, 376, 288, "ring", C.orange, "sample v\u0302\u207f");

    var IT = 1700, T = IT * paths.length + 2400;
    animate(svg, function (ms) {
      var tt = ms % T, n = Math.min(Math.floor(tt / IT), paths.length), u = (tt - n * IT) / IT;
      var done = n >= paths.length;
      var vals = V[done ? paths.length : n + (u > 0.75 ? 1 : 0)];
      for (var t = 0; t < NT; t++) for (var s = 0; s < NS; s++) {
        var v = vals[t][s];
        nodes[t][s].setAttribute("fill", v <= 0.26 ? C.grid : C.navy);
        nodes[t][s].setAttribute("fill-opacity", v <= 0.26 ? 1 : clamp(0.15 + v, 0.15, 1));
      }
      if (!done) {
        var p = paths[n], f = clamp(u / 0.65, 0, 1) * (NT - 1), i = Math.floor(f), fr = f - i;
        var pts = [];
        for (var k = 0; k <= Math.min(i + 1, NT - 1); k++) {
          if (k <= i) pts.push(X(k) + "," + Y(p[k]));
          else pts.push(lerp(X(i), X(k), fr) + "," + lerp(Y(p[i]), Y(p[k]), fr));
        }
        pathLine.setAttribute("points", pts.join(" "));
        var last = pts[pts.length - 1].split(",");
        agent.setAttribute("cx", last[0]); agent.setAttribute("cy", last[1]);
        pathLine.setAttribute("opacity", 1 - win(u, 0.85, 1));
        agent.setAttribute("opacity", 1 - win(u, 0.85, 1));
        var s2 = p[2];
        sample.setAttribute("cx", vx(s2)); sample.setAttribute("cy", vy(vTrue(2, s2) + noise[n]));
        sample.setAttribute("opacity", u > 0.3 ? 1 - win(u, 0.85, 1) : 0);
      } else {
        pathLine.setAttribute("opacity", 0); agent.setAttribute("opacity", 0); sample.setAttribute("opacity", 0);
      }
      var pv = [];
      for (s = 0; s < NS; s++) {
        pv.push(vx(s) + "," + vy(vals[2][s]));
        vfaDots[s].setAttribute("cx", vx(s)); vfaDots[s].setAttribute("cy", vy(vals[2][s]));
      }
      vfa.setAttribute("points", pv.join(" "));
    }, IT * paths.length + 500);
  }

  // \u2500\u2500 5. two-stage stochastic programming \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  function stochastic(svg) {
    background(svg, "sp-grid");
    var d = [40, 60, 80, 100, 120], p = [.1, .2, .4, .2, .1];
    var c = 1, q = 3;
    var f = function (x) {
      var e = c * x;
      d.forEach(function (ds, i) { e += p[i] * q * Math.max(ds - x, 0); });
      return e;
    };
    var xStar = 80;

    card(svg, 18, 28, 264, 238);
    var root = { x: 50, y: 150 };
    var leafY = function (i) { return 64 + 43 * i; };
    var bx = 150, bs = 1.0;  // bar origin and scale (px per unit)
    for (var i = 0; i < 5; i++) {
      el("path", { d: "M" + root.x + " " + root.y + "C90 " + root.y + " 96 " + leafY(i) + " 128 " + leafY(i), fill: "none", stroke: C.light, "stroke-width": 1.5 + 12 * p[i], "stroke-linecap": "round" }, svg);
      el("circle", { cx: 132, cy: leafY(i), r: 5.5, fill: C.soft }, svg);
      el("rect", { x: bx, y: leafY(i) - 8, width: d[i] * bs, height: 16, rx: 4, fill: "none", stroke: C.line, "stroke-width": 1.4 }, svg);

    }
    el("rect", { x: root.x - 13, y: root.y - 13, width: 26, height: 26, rx: 6, fill: C.navy }, svg);
    txt(svg, root.x, root.y + 4.5, "x", { fill: C.white, anchor: "middle", size: 13 });
    txt(svg, 30, 48, "Scenario tree", { fill: C.navy });
    txt(svg, 150, 48, "demand \u03be\u209b", { fill: C.muted, size: 11 });
    var served = [], short = [];
    for (i = 0; i < 5; i++) {
      served.push(el("rect", { y: leafY(i) - 8, height: 16, rx: 4, fill: C.navy, x: bx }, svg));
      short.push(el("rect", { y: leafY(i) - 8, height: 16, rx: 0, fill: C.orange, "fill-opacity": 0.85 }, svg));
    }
    var capLine = el("line", { y1: 58, y2: 256, stroke: C.navy, "stroke-width": 1.6, "stroke-dasharray": "4 3" }, svg);

    // expected cost
    card(svg, 294, 28, 168, 238);
    txt(svg, 306, 48, "c\u00b7x + E[Q(x, \u03be)]", { fill: C.navy });
    var fx = function (x) { return 306 + (x - 30) * 1.45; };
    var fy = function (v) { return 236 - (v - 75) * 1.3; };
    el("path", { d: "M302 236H454", stroke: C.line, "stroke-width": 1.4 }, svg);
    var cp = []; for (var x = 30; x <= 130; x += 2) cp.push(fx(x) + "," + fy(f(x)));
    el("polyline", { points: cp.join(" "), fill: "none", stroke: C.mid, "stroke-width": 2.4 }, svg);
    var dot = el("circle", { r: 6, fill: C.orange, stroke: C.white, "stroke-width": 2 }, svg);
    var star = el("g", {}, svg);
    el("line", { x1: fx(xStar), x2: fx(xStar), y1: fy(f(xStar)) + 8, y2: 236, stroke: C.navy, "stroke-width": 1.4, "stroke-dasharray": "3 3" }, star);
    txt(star, fx(xStar), 252, "x*", { fill: C.navy, anchor: "middle" });
    legend(svg, 18, 288, "box", C.navy, "served");
    legend(svg, 88, 288, "box", C.orange, "shortage (recourse)");
    legend(svg, 232, 288, "dash", C.navy, "first-stage capacity x");

    var T = 11000;
    animate(svg, function (ms) {
      var t = ms % T, x;
      if (t < 3800) x = lerp(32, 128, win(t, 0, 3800));
      else if (t < 5600) x = lerp(128, 58, win(t, 3800, 5600));
      else if (t < 7200) x = lerp(58, xStar, win(t, 5600, 7200));
      else x = xStar;
      capLine.setAttribute("x1", bx + x * bs); capLine.setAttribute("x2", bx + x * bs);
      for (var i = 0; i < 5; i++) {
        var sv = Math.min(x, d[i]), sh = Math.max(d[i] - x, 0);
        served[i].setAttribute("width", sv * bs);
        short[i].setAttribute("x", bx + sv * bs); short[i].setAttribute("width", sh * bs);
      }
      dot.setAttribute("cx", fx(x)); dot.setAttribute("cy", fy(f(x)));
      star.setAttribute("opacity", win(t, 7000, 7400));
    }, 9000);
  }

  // \u2500\u2500 6. branch and bound (maximisation) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  function branchAndBound(svg) {
    background(svg, "bb-grid");
    card(svg, 18, 28, 282, 238);
    txt(svg, 30, 48, "Branch-and-bound tree", { fill: C.navy });

    // nodes: step = when the node appears; kind: frac | int | inf | pruned
    var N = [
      { id: 0, x: 158, y: 76, v: "", kind: "frac", step: 0 },
      { id: 1, x: 96, y: 134, v: "", kind: "frac", step: 1, p: 0, br: "\u2264 k" },
      { id: 2, x: 222, y: 134, v: "", kind: "inf", step: 1, p: 0, br: "\u2265 k+1" },
      { id: 3, x: 54, y: 192, v: "", kind: "int", step: 2, p: 1, br: "\u2264 k" },
      { id: 4, x: 140, y: 192, v: "", kind: "frac", step: 2, p: 1, br: "\u2265 k+1" },
      { id: 5, x: 104, y: 246, v: "", kind: "pruned", step: 3, p: 4, br: "\u2264 k" },
      { id: 6, x: 190, y: 246, v: "", kind: "inf", step: 3, p: 4, br: "\u2265 k+1" }
    ];
    var ub = [7.78, 7.43, 7.30, 7.20], inc = [null, null, 7.20, 7.20];

    var edgeG = el("g", {}, svg), nodeG = el("g", {}, svg);
    N.forEach(function (n) {
      if (n.p !== undefined) {
        var pa = N[n.p];
        n.edge = el("g", {}, edgeG);
        el("line", { x1: pa.x, y1: pa.y + 11, x2: n.x, y2: n.y - 11, stroke: C.line, "stroke-width": 1.8 }, n.edge);
        var mx = (pa.x + n.x) / 2, my = (pa.y + n.y) / 2;
        txt(n.edge, mx + (n.x < pa.x ? -6 : 6), my, n.br, { fill: C.muted, anchor: n.x < pa.x ? "end" : "start", size: 10 });
      }
      n.g = el("g", { transform: "translate(" + n.x + " " + n.y + ")" }, nodeG);
      n.box = el("rect", { x: -16, y: -11, width: 32, height: 22, rx: 6, fill: C.white, stroke: C.mid, "stroke-width": 1.8 }, n.g);
      n.t = txt(n.g, 0, 4, n.kind === "inf" ? "\u2715" : "", { fill: C.navy, anchor: "middle", size: 11 });
    });
    function style(n, state) {
      var b = n.box;
      if (state === "frac") { b.setAttribute("fill", C.white); b.setAttribute("stroke", C.mid); b.setAttribute("stroke-dasharray", "none"); n.t.setAttribute("fill", C.navy); }
      if (state === "branched") { b.setAttribute("fill", C.pale); b.setAttribute("stroke", C.mid); n.t.setAttribute("fill", C.navy); }
      if (state === "inf" || state === "pruned") { b.setAttribute("fill", C.bg); b.setAttribute("stroke", C.line); b.setAttribute("stroke-dasharray", "3 3"); n.t.setAttribute("fill", C.muted); }
      if (state === "int") { b.setAttribute("fill", C.orange); b.setAttribute("stroke", C.orange); n.t.setAttribute("fill", C.white); }
      if (state === "opt") { b.setAttribute("fill", C.navy); b.setAttribute("stroke", C.navy); n.t.setAttribute("fill", C.white); }
    }
    var status = txt(svg, 288, 48, "", { fill: C.muted, anchor: "end", size: 10.5 });

    // bounds
    card(svg, 312, 28, 150, 238);
    txt(svg, 324, 48, "Bounds", { fill: C.navy });
    var gapTxt = txt(svg, 324, 70, "gap", { fill: C.orange, size: 10.5 });
    el("rect", { x: 380, y: 62, width: 70, height: 8, rx: 4, fill: C.grid }, svg);
    var gapBar = el("rect", { x: 380, y: 62, height: 8, rx: 4, fill: C.orange }, svg);
    var px = function (k) { return 334 + 36 * k; };
    var py = function (v) { return 226 - (v - 7.1) * 180; };
    el("path", { d: "M326 236H452", stroke: C.line, "stroke-width": 1.4 }, svg);
    var ubLine = el("polyline", { fill: "none", stroke: C.navy, "stroke-width": 2.4, "stroke-linejoin": "round" }, svg);
    var incLine = el("polyline", { fill: "none", stroke: C.orange, "stroke-width": 2.4, "stroke-linejoin": "round" }, svg);
    var optDot = el("circle", { r: 5, fill: C.navy, stroke: C.white, "stroke-width": 2 }, svg);
    legend(svg, 18, 288, "line", C.navy, "best bound (LP)");
    legend(svg, 140, 288, "line", C.orange, "incumbent");
    legend(svg, 236, 288, "box", C.orange, "integer");
    legend(svg, 306, 288, "dash", C.muted, "pruned / infeasible");

    function steps(arr, n) {
      var p = [];
      for (var k = 0; k <= n; k++) {
        if (arr[k] === null) continue;
        p.push(px(k) + "," + py(arr[k]));
        p.push((k < n ? px(k + 1) : px(k) + 22) + "," + py(arr[k]));
      }
      return p.join(" ");
    }

    var ST = 1800, T = ST * 4 + 3000;
    animate(svg, function (ms) {
      var t = ms % T, k = Math.min(Math.floor(t / ST), 3), u = (t - k * ST) / ST;
      var final = t >= ST * 4;
      N.forEach(function (n) {
        var vis = n.step < k ? 1 : n.step === k ? win(u, 0, 0.3) : 0;
        n.g.setAttribute("opacity", vis);
        if (n.edge) n.edge.setAttribute("opacity", vis);
        var st = n.kind === "frac" ? "frac" : n.kind;
        if (n.kind === "frac" && N.some(function (c) { return c.p === n.id && c.step <= k && (c.step < k || u > 0.05); })) st = "branched";
        if (n.kind === "pruned" && n.step === k && u < 0.55) st = "frac";
        if (n.kind === "int" && final) st = "opt";
        style(n, st);
      });
      var msg = ["solve root LP", "branch", "new incumbent", "prune by bound"][k];
      status.textContent = final ? "optimal" : msg;
      status.setAttribute("fill", final ? C.navy : C.muted);
      ubLine.setAttribute("points", steps(ub, k));
      incLine.setAttribute("points", steps(inc, k));
      var gap = inc[k] === null ? null : (ub[k] - inc[k]) / ub[k] * 100;
      var g = gap === null ? 1 : gap / 7.8;
      gapBar.setAttribute("width", Math.max(70 * g, 0.01));
      gapTxt.textContent = gap === 0 ? "gap closed" : "gap";
      gapTxt.setAttribute("fill", gap === 0 ? C.navy : C.orange);
      optDot.setAttribute("cx", px(3)); optDot.setAttribute("cy", py(7.2));
      optDot.setAttribute("opacity", final ? win(t, ST * 4, ST * 4 + 300) : 0);
    }, ST * 4 + 1500);
  }

  var builders = {
    "cutting-plane": cuttingPlane, "robust": robust, "column-generation": columnGeneration,
    "adp": adp, "stochastic": stochastic, "branch-and-bound": branchAndBound
  };
  function init() {
    C = isDark() ? DARK : LIGHT;
    document.querySelectorAll("svg[data-anim]").forEach(function (svg) {
      var build = builders[svg.getAttribute("data-anim")];
      if (!build) return;
      if (svg.hasChildNodes()) {               // theme switched: redraw on a fresh node
        var fresh = svg.cloneNode(false);
        svg.parentNode.replaceChild(fresh, svg);
        svg = fresh;
      }
      build(svg);
    });
  }
  document.addEventListener("themechange", init);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
