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
    var SUB = "\u2081\u2082\u2083\u2084\u2085\u2086\u2087";
    var N0 = 3, NADD = 4, IT = 2300, T = IT * (NADD + 1) + 2200;

    // restricted master problem
    var mCard = card(svg, 18, 28, 444, 118);
    txt(svg, 30, 48, "Restricted master problem", { fill: C.navy });
    var mStatus = txt(svg, 450, 48, "", { fill: C.muted, anchor: "end", size: 10.5 });
    txt(svg, 34, 84, "min", { fill: C.label, size: 12.5 });
    txt(svg, 34, 122, "s.t.", { fill: C.label, size: 12.5 });
    txt(svg, 74, 122, "\u03a3 a \u03bb \u2265 b,   \u03bb \u2265 0", { fill: C.label, size: 12.5 });
    var chipX = function (j) { return 72 + j * 54; };
    var chips = [];
    for (var j = 0; j < N0 + NADD; j++) {
      var g = el("g", { transform: "translate(" + chipX(j) + " 66)" }, svg);
      var r = el("rect", { width: 46, height: 26, rx: 7, "stroke-width": 1.6 }, g);
      txt(g, 23, 17.5, "c" + SUB.charAt(j) + "\u03bb" + SUB.charAt(j), { fill: C.navy, anchor: "middle", size: 12 });
      chips.push({ g: g, r: r });
    }

    // pricing subproblem
    var pCard = card(svg, 18, 196, 444, 72);
    txt(svg, 30, 216, "Pricing subproblem", { fill: C.navy });
    txt(svg, 30, 248, "min  c\u0304(a) = c(a) \u2212 \u03c0\u1d40a", { fill: C.label, size: 12.5 });
    var pResult = txt(svg, 450, 248, "", { fill: C.orange, anchor: "end", size: 12 });
    var ok = el("g", { transform: "translate(440 216)" }, svg);
    el("circle", { r: 9, fill: C.navy }, ok);
    el("path", { d: "M-4 0L-1 3L4.5 -3", fill: "none", stroke: C.white, "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, ok);

    // messages between the two problems
    el("path", { d: "M150 148V194", stroke: C.mid, "stroke-width": 1.6, "stroke-dasharray": "4 3" }, svg);
    el("path", { d: "M145 188L150 195L155 188", fill: "none", stroke: C.mid, "stroke-width": 1.6 }, svg);
    txt(svg, 160, 176, "duals \u03c0", { fill: C.mid, size: 11.5 });
    el("path", { d: "M330 194V148", stroke: C.orange, "stroke-width": 1.6, "stroke-dasharray": "4 3" }, svg);
    el("path", { d: "M325 155L330 148L335 155", fill: "none", stroke: C.orange, "stroke-width": 1.6 }, svg);
    txt(svg, 320, 176, "new column", { fill: C.orange, anchor: "end", size: 11.5 });
    var piTok = el("circle", { r: 5, fill: C.mid }, svg);
    var col = el("g", {}, svg);                       // the column vector a* travelling up
    el("rect", { x: -9, y: -15, width: 18, height: 30, rx: 4, fill: C.paleOrange, stroke: C.orange, "stroke-width": 1.8 }, col);
    for (var q = 0; q < 3; q++) el("circle", { cx: 0, cy: -8 + q * 8, r: 2.2, fill: C.orange }, col);

    legend(svg, 18, 290, "box", C.navy, "variables in master");
    legend(svg, 170, 290, "box", C.orange, "column with c\u0304 < 0");
    legend(svg, 330, 290, "dash", C.mid, "dual prices");

    function show(n, o) { n.setAttribute("opacity", clamp(o, 0, 1)); }
    animate(svg, function (ms) {
      var t = ms % T, k = Math.min(Math.floor(t / IT), NADD), u = (t - k * IT) / IT;
      var fin = k === NADD;
      var nIn = N0 + k + (!fin && u > 0.8 ? 1 : 0);
      chips.forEach(function (c, i) {
        var fresh = i === N0 + k - 1 && u < 0.4 && k > 0 || (!fin && i === N0 + k && u > 0.8);
        c.r.setAttribute("fill", fresh ? C.paleOrange : C.pale);
        c.r.setAttribute("stroke", fresh ? C.orange : C.mid);
        show(c.g, i < nIn ? 1 : 0);
      });
      // duals go down
      var down = win(u, 0.02, 0.24);
      piTok.setAttribute("cx", 150); piTok.setAttribute("cy", lerp(150, 192, down));
      show(piTok, u < 0.26 ? 1 : 0);
      mCard.setAttribute("stroke", u < 0.08 ? C.mid : C.border);
      pCard.setAttribute("stroke", u > 0.24 && u < 0.5 ? C.mid : C.border);
      // pricing result
      pResult.textContent = fin ? "c\u0304 \u2265 0 : optimal" : "c\u0304 < 0 : add column";
      pResult.setAttribute("fill", fin ? C.navy : C.orange);
      show(pResult, u > 0.3 && (fin || u < 0.85) ? 1 : 0);
      show(ok, fin && u > 0.3 ? 1 : 0);
      // new column flies from pricing into the master and becomes a variable
      if (!fin && u > 0.4 && u < 0.82) {
        var f = win(u, 0.45, 0.8);
        var x = lerp(330, chipX(N0 + k) + 23, f), y = lerp(232, 79, f);
        col.setAttribute("transform", "translate(" + x + " " + y + ")");
        show(col, 1);
      } else show(col, 0);
      mStatus.textContent = fin ? "LP optimal" : (u > 0.8 ? "re-solve" : "");
      mStatus.setAttribute("fill", fin ? C.navy : C.muted);
    }, IT * 2 + 0.6 * IT);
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

  // small deterministic RNG so the generated tree is the same on every visit
  function rng(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // \u2500\u2500 5. stochastic programming: Benders decomposition (L-shaped) \u2500\u2500\u2500\u2500\u2500
  function benders(svg) {
    background(svg, "bd-grid");
    var S = 4;
    // master and scenario subproblems
    card(svg, 18, 28, 196, 238);
    txt(svg, 30, 48, "Benders decomposition", { fill: C.navy });
    var master = el("g", {}, svg);
    var mBox = el("rect", { x: 46, y: 62, width: 140, height: 46, rx: 10, fill: C.pale, stroke: C.navy, "stroke-width": 2 }, master);
    txt(master, 116, 82, "Master", { fill: C.navy, anchor: "middle", size: 12 });
    txt(master, 116, 99, "first stage x, \u03b8", { fill: C.label, anchor: "middle", size: 10.5 });
    var subs = [], down = [], up = [];
    for (var s = 0; s < S; s++) {
      var x = 30 + s * 44, y = 196;
      down.push(el("path", { d: "M" + (96 + s * 13) + " 110L" + (x + 18) + " " + (y - 4), fill: "none", stroke: C.mid, "stroke-width": 1.6, "stroke-dasharray": "4 3" }, svg));
      up.push(el("path", { d: "M" + (x + 18) + " " + (y - 4) + "L" + (100 + s * 13) + " 110", fill: "none", stroke: C.orange, "stroke-width": 2 }, svg));
      var g = el("g", {}, svg);
      subs.push(el("rect", { x: x, y: y, width: 36, height: 30, rx: 7, fill: C.white, stroke: C.mid, "stroke-width": 1.8 }, g));
      txt(g, x + 18, y + 19, "\u03be" + "\u2081\u2082\u2083\u2084".charAt(s), { fill: C.navy, anchor: "middle", size: 12 });
    }
    txt(svg, 116, 248, "scenario subproblems", { fill: C.label, anchor: "middle", size: 10.5 });
    var lblDown = txt(svg, 30, 158, "x\u0302", { fill: C.mid, size: 12 });
    var lblUp = txt(svg, 192, 158, "cut", { fill: C.orange, anchor: "end", size: 11 });

    // recourse function and its cutting-plane model
    card(svg, 226, 28, 236, 238);
    txt(svg, 238, 48, "c\u00b7x + E[Q(x, \u03be)]", { fill: C.navy });
    var gapTxt = txt(svg, 238, 68, "gap", { fill: C.orange, size: 10.5 });
    var gapTrack = el("rect", { x: 270, y: 60, width: 80, height: 8, rx: 4, fill: C.grid }, svg);
    var gapBar = el("rect", { x: 270, y: 60, height: 8, rx: 4, fill: C.orange }, svg);
    var f = function (x) { return 0.95 * (x - 0.62) * (x - 0.62) + 0.06 * x + 0.22; };
    var df = function (x) { return 1.9 * (x - 0.62) + 0.06; };
    var X = function (x) { return 244 + 204 * x; };
    var Y = function (v) { return 248 - 300 * (v - 0.16); };
    var cp = el("clipPath", { id: "bd-plot" }, svg.querySelector("defs"));
    el("rect", { x: 238, y: 76, width: 214, height: 176 }, cp);
    el("path", { d: "M240 248H452", stroke: C.line, "stroke-width": 1.4 }, svg);
    var pts = []; for (var i = 0; i <= 50; i++) pts.push(X(i / 50) + "," + Y(f(i / 50)));
    el("polyline", { points: pts.join(" "), fill: "none", stroke: C.muted, "stroke-width": 1.8, "stroke-dasharray": "5 4" }, svg);
    var plot = el("g", { "clip-path": "url(#bd-plot)" }, svg);
    var model = el("polyline", { fill: "none", stroke: C.navy, "stroke-width": 2.4, "stroke-linejoin": "round" }, plot);
    var cutLines = el("g", {}, plot);
    var xDot = el("circle", { r: 5.5, fill: C.orange, stroke: C.white, "stroke-width": 2 }, svg);
    var xGuide = el("line", { y2: 248, stroke: C.orange, "stroke-width": 1.2, "stroke-dasharray": "3 3" }, svg);
    legend(svg, 18, 288, "dash", C.muted, "true recourse");
    legend(svg, 132, 288, "line", C.orange, "optimality cut");
    legend(svg, 250, 288, "line", C.navy, "master model (lower bound)");

    // precompute iterations: master = argmin of max of cuts on [0,1]
    var xs = [0.08], cuts = [];
    for (var k = 0; k < 6; k++) {
      var xk = xs[k];
      cuts.push({ a: df(xk), b: f(xk) - df(xk) * xk });
      var best = 0, bv = Infinity;
      for (i = 0; i <= 400; i++) {
        var xx = i / 400, m = -Infinity;
        cuts.forEach(function (c) { m = Math.max(m, c.a * xx + c.b); });
        if (m < bv) { bv = m; best = xx; }
      }
      xs.push(best);
    }
    function modelAt(n, x) { var m = -Infinity; for (var j = 0; j < n; j++) m = Math.max(m, cuts[j].a * x + cuts[j].b); return m; }

    var IT = 1700, N = cuts.length, T = IT * N + 2600;
    animate(svg, function (ms) {
      var t = ms % T, k = Math.min(Math.floor(t / IT), N), u = (t - k * IT) / IT;
      var done = k >= N;
      var nCuts = done ? N : k + (u > 0.68 ? 1 : 0);
      // messages: x\u0302 down, solve, cut up
      down.forEach(function (d) { d.setAttribute("opacity", !done && u < 0.3 ? 1 : 0.15); });
      up.forEach(function (d) { d.setAttribute("opacity", !done && u > 0.45 && u < 0.72 ? 1 : 0); });
      subs.forEach(function (b) { b.setAttribute("fill", !done && u > 0.25 && u < 0.5 ? C.pale : C.white); });
      lblDown.setAttribute("opacity", !done && u < 0.3 ? 1 : 0.3);
      lblUp.setAttribute("opacity", !done && u > 0.45 && u < 0.72 ? 1 : 0.3);
      mBox.setAttribute("fill", !done && u > 0.72 ? C.paleOrange : C.pale);
      // cuts and model
      while (cutLines.childNodes.length > nCuts) cutLines.removeChild(cutLines.lastChild);
      for (var j = cutLines.childNodes.length; j < nCuts; j++) {
        var c = cuts[j];
        el("line", { x1: X(0), y1: Y(c.b), x2: X(1), y2: Y(c.a + c.b), stroke: C.orange, "stroke-width": 1.4, "stroke-opacity": 0.55 }, cutLines);
      }
      var mp = [];
      if (nCuts > 0) for (var q = 0; q <= 100; q++) mp.push(X(q / 100) + "," + Y(modelAt(nCuts, q / 100)));
      model.setAttribute("points", mp.join(" "));
      // current first-stage decision
      var xPrev = xs[Math.max(nCuts - 1, 0)], xNow = xs[nCuts];
      var xv = done ? xs[N] : (u > 0.72 ? lerp(xPrev, xNow, win(u, 0.72, 0.95)) : xs[k]);
      var yv = nCuts > 0 ? Math.max(modelAt(nCuts, xv), 0.16) : f(xv);
      xDot.setAttribute("cx", X(xv)); xDot.setAttribute("cy", Y(f(xv)));
      xGuide.setAttribute("x1", X(xv)); xGuide.setAttribute("x2", X(xv)); xGuide.setAttribute("y1", Y(f(xv)) + 6);
      // gap between best upper bound and the master's lower bound
      var ubest = Infinity; for (j = 0; j <= Math.min(nCuts, N); j++) ubest = Math.min(ubest, f(xs[j]));
      var lbv = nCuts > 0 ? modelAt(nCuts, xs[nCuts]) : 0.16;
      var gap = clamp((ubest - lbv) / 0.3, 0, 1);
      gapBar.setAttribute("width", Math.max(80 * gap, 0.01));
      gapTxt.textContent = gap < 0.02 ? "gap closed" : "gap";
      gapTxt.setAttribute("fill", gap < 0.02 ? C.navy : C.orange);
      gapTrack.setAttribute("opacity", gap < 0.02 ? 0 : 1);
      gapBar.setAttribute("opacity", gap < 0.02 ? 0 : 1);
    }, IT * N + 1200);
  }

  // \u2500\u2500 6. branch and bound: a fast-growing tree, camera zooms out \u2500\u2500\u2500\u2500\u2500\u2500
  function branchAndBound(svg) {
    background(svg, "bb-grid");

    // simulate best-first B&B (maximisation, bounds normalised) once
    var r = rng(7), MAXD = 11;
    var nodes = [{ id: 0, d: 0, k: 0, b: 1, p: -1, kind: "open" }], open = [nodes[0]], inc = -1, ev = [];
    while (open.length && nodes.length < 260) {
      var bi = 0;
      for (var i = 1; i < open.length; i++) if (open[i].b > open[bi].b) bi = i;
      var n = open.splice(bi, 1)[0];
      if (n.b <= inc) { n.kind = "pruned"; continue; }
      n.kind = "branched";
      var kids = [];
      for (var s = 0; s < 2; s++) {
        var c = { id: nodes.length, d: n.d + 1, k: n.k * 2 + s, p: n.id, b: n.b - (0.004 + 0.022 * r()) };
        var q = r();
        if (q < 0.06) c.kind = "inf";
        else if (c.b <= inc) c.kind = "pruned";
        else if (c.d >= MAXD || (c.d >= 4 && q < 0.06 + 0.035 * (c.d - 3))) {
          c.kind = "int"; c.v = c.b - 0.012 * r();
          if (c.v > inc) { inc = c.v; c.best = true; }
        } else { c.kind = "open"; open.push(c); }
        nodes.push(c); kids.push(c);
      }
      var ub = inc;
      open.forEach(function (o) { if (o.b > ub) ub = o.b; });
      ev.push({ node: n, kids: kids, ub: ub, lb: inc });
    }
    var optNode = null;
    nodes.forEach(function (nd) { if (nd.kind === "int" && (!optNode || nd.v > optNode.v)) optNode = nd; });
    var E = ev.length, maxD = 0;
    nodes.forEach(function (nd) { if (nd.d > maxD) maxD = nd.d; });

    // tree panel with a zooming camera
    card(svg, 18, 28, 282, 238);
    txt(svg, 30, 48, "Branch-and-bound tree", { fill: C.navy });
    var status = txt(svg, 288, 48, "", { fill: C.muted, anchor: "end", size: 10.5 });
    var cpath = el("clipPath", { id: "bb-tree" }, svg.querySelector("defs"));
    el("rect", { x: 20, y: 56, width: 278, height: 208 }, cpath);
    var view = el("g", { "clip-path": "url(#bb-tree)" }, svg);
    // tidy layout: leaves get consecutive slots (DFS order), parents sit above their children
    var LH = 30, kidsOf = {};
    nodes.forEach(function (nd) { if (nd.p >= 0) (kidsOf[nd.p] = kidsOf[nd.p] || []).push(nd); });
    var slot = 0;
    (function place(nd) {
      var ch = kidsOf[nd.id];
      if (!ch) { nd.ux = slot++; return; }
      ch.forEach(place);
      nd.ux = (ch[0].ux + ch[ch.length - 1].ux) / 2;
    })(nodes[0]);
    nodes.forEach(function (nd) { nd.uy = nd.d * LH; });
    var edgeG = el("g", {}, view), nodeG = el("g", {}, view);
    nodes.forEach(function (nd) {
      if (nd.p >= 0) nd.edge = el("line", { stroke: C.line, "stroke-width": 1.3, opacity: 0 }, edgeG);
      nd.dot = el("circle", { "stroke-width": 1.5, opacity: 0 }, nodeG);
    });
    function paint(nd, state) {
      var d = nd.dot;
      d.setAttribute("stroke-dasharray", "none");
      if (state === "open") { d.setAttribute("fill", C.white); d.setAttribute("stroke", C.mid); }
      if (state === "branched") { d.setAttribute("fill", C.pale); d.setAttribute("stroke", C.mid); }
      if (state === "inf" || state === "pruned") { d.setAttribute("fill", C.bg); d.setAttribute("stroke", C.line); d.setAttribute("stroke-dasharray", "2 2"); }
      if (state === "int") { d.setAttribute("fill", C.orange); d.setAttribute("stroke", C.orange); }
      if (state === "opt") { d.setAttribute("fill", C.navy); d.setAttribute("stroke", C.navy); }
    }

    // bounds panel
    card(svg, 312, 28, 150, 238);
    txt(svg, 324, 48, "Bounds", { fill: C.navy });
    var gapTxt = txt(svg, 324, 70, "gap", { fill: C.orange, size: 10.5 });
    var gapTrack = el("rect", { x: 380, y: 62, width: 70, height: 8, rx: 4, fill: C.grid }, svg);
    var gapBar = el("rect", { x: 380, y: 62, height: 8, rx: 4, fill: C.orange }, svg);
    var lo = optNode.v - 0.03;
    var px = function (e) { return 326 + 124 * e / E; };
    var py = function (v) { return 250 - (v - lo) / (1 - lo) * 160; };
    el("path", { d: "M324 250H452", stroke: C.line, "stroke-width": 1.4 }, svg);
    var ubLine = el("polyline", { fill: "none", stroke: C.navy, "stroke-width": 2.2, "stroke-linejoin": "round" }, svg);
    var lbLine = el("polyline", { fill: "none", stroke: C.orange, "stroke-width": 2.2, "stroke-linejoin": "round" }, svg);
    legend(svg, 18, 288, "line", C.navy, "best bound");
    legend(svg, 112, 288, "line", C.orange, "incumbent");
    legend(svg, 202, 288, "box", C.orange, "integer");
    legend(svg, 272, 288, "dash", C.muted, "pruned / infeasible");

    var cam0 = { s: 2.6 }, camS = 1, camSy = cam0.s, camX = 0, lastT = -1;
    var GROW = 9000, HOLD = 2600, FADE = 700, T = GROW + HOLD + FADE;

    animate(svg, function (ms) {
      var t = ms % T;
      lastT = t;
      // slow start, then explosive growth
      var shown = Math.min(E, Math.floor(E * Math.pow(clamp(t / GROW, 0, 1), 2.3)) + 1);
      var done = t >= GROW;
      var visible = {}, depth = 0, focusX = 0, focusN = 0;
      visible[0] = true;
      for (var j = 0; j < shown; j++) {
        ev[j].kids.forEach(function (kd) { visible[kd.id] = true; if (kd.d > depth) depth = kd.d; });
      }
      nodes.forEach(function (nd) {
        var v = visible[nd.id] ? 1 : 0;
        nd.dot.setAttribute("opacity", v);
        if (nd.edge) nd.edge.setAttribute("opacity", v);
        if (!v) return;
        var st = nd.kind;
        if (st === "branched") {
          var expanded = false;
          for (var m = 0; m < shown; m++) if (ev[m].node === nd) { expanded = true; break; }
          st = expanded ? "branched" : "open";
        }
        if (nd.kind === "pruned" && nd.p >= 0) st = "pruned";
        if (done && nd === optNode) st = "opt";
        paint(nd, st);
      });
      // camera: x and y zoom out independently so the growing tree always fills the panel
      var minX = Infinity, maxX = -Infinity;
      nodes.forEach(function (nd) { if (visible[nd.id]) { minX = Math.min(minX, nd.ux); maxX = Math.max(maxX, nd.ux); } });
      var tSx = Math.min(cam0.s * 18, 250 / Math.max(maxX - minX, 0.001));
      var tSy = Math.min(cam0.s, 186 / ((depth + 0.6) * LH));
      var tX = (minX + maxX) / 2;
      if (reduce || t < 30) { camS = tSx; camSy = tSy; camX = tX; }
      camS += (tSx - camS) * 0.07; camSy += (tSy - camSy) * 0.07; camX += (tX - camX) * 0.07;
      var rr = clamp(Math.min(camS * 0.45, camSy * 0.11), 2, 9);
      nodes.forEach(function (nd) {
        if (!visible[nd.id]) return;
        var sx = 159 + (nd.ux - camX) * camS, sy = 74 + nd.uy * camSy;
        nd.dot.setAttribute("cx", sx); nd.dot.setAttribute("cy", sy); nd.dot.setAttribute("r", rr);
        if (nd.edge) {
          var pa = nodes[nd.p];
          nd.edge.setAttribute("x1", 159 + (pa.ux - camX) * camS); nd.edge.setAttribute("y1", 74 + pa.uy * camSy);
          nd.edge.setAttribute("x2", sx); nd.edge.setAttribute("y2", sy);
        }
      });
      // bounds
      var up = [], lp = [];
      for (j = 0; j < shown; j++) {
        up.push(px(j) + "," + py(ev[j].ub));
        if (ev[j].lb > lo) lp.push(px(j) + "," + py(ev[j].lb));
      }
      ubLine.setAttribute("points", up.join(" "));
      lbLine.setAttribute("points", lp.join(" "));
      var last = ev[shown - 1], gap = last.lb < 0 ? 1 : clamp((last.ub - last.lb) / 0.08, 0, 1);
      if (done) gap = 0;
      gapBar.setAttribute("width", Math.max(70 * gap, 0.01));
      gapTxt.textContent = gap === 0 ? "gap closed" : "gap";
      gapTxt.setAttribute("fill", gap === 0 ? C.navy : C.orange);
      gapTrack.setAttribute("opacity", gap === 0 ? 0 : 1);
      status.textContent = done ? "optimal" : (shown < 6 ? "branching" : "exploring");
      status.setAttribute("fill", done ? C.navy : C.muted);
      view.setAttribute("opacity", 1 - win(t, GROW + HOLD, T));
    }, GROW + 800);
  }

  var builders = {
    "cutting-plane": cuttingPlane, "robust": robust, "column-generation": columnGeneration,
    "adp": adp, "benders": benders, "branch-and-bound": branchAndBound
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
  // public API so extra animation files (js/anim-*.js) can register builders:
  //   (window.ResearchAnimQueue = window.ResearchAnimQueue || []).push(["name", function (svg, RA) { ... }]);
  var RA = {
    el: el, txt: txt, label: label, card: card, legend: legend, background: background, animate: animate,
    clamp: clamp, ease: ease, lerp: lerp, win: win, rng: rng,
    colors: function () { return C; },
    register: function (name, fn) { builders[name] = function (svg) { fn(svg, RA); }; }
  };
  window.ResearchAnim = RA;
  (window.ResearchAnimQueue || []).forEach(function (q) { RA.register(q[0], q[1]); });
  window.ResearchAnimQueue = { push: function (q) { RA.register(q[0], q[1]); } };

  // run after every deferred script has registered its builders
  if (document.readyState === "complete") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
