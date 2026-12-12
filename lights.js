/* LAN Before Christmas: a frame of blinking rainbow bulbs around the whole window.
   XmasLights.set(true|false) builds or removes it. A fixed mask hides the page edges and the
   string hangs inside that band; the chase runs clockwise round the perimeter (CSS, not random). */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  // No violet: red, orange, yellow, green, cyan, blue, pink.
  var COLORS = ["#FF4D4D", "#FF9A3D", "#FFD84A", "#4FE08A", "#3FD8E8", "#4D8DFF", "#FF5FA8"];
  var host = null, on = false, timer = 0, lastW = 0, lastH = 0;

  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function bulb(color, x, y, rot, scale, index, phase) {
    var outer = svg("g", { transform: "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + rot.toFixed(1) + ") scale(" + scale + ")" });
    var drop = svg("g", { "class": "drop" });
    drop.style.setProperty("--i", String(Math.min(index, 40)));
    drop.append(svg("rect", { x: -3.2, y: 0, width: 6.4, height: 6.5, rx: 1.2, fill: "#0A2A1B", stroke: "#2F6B4B", "stroke-width": 0.8 }));
    var shape = "M-3.4 6 C-8.6 11 -6.6 21 0 24.5 C6.6 21 8.6 11 3.4 6 Z";
    var off = svg("path", { d: shape, fill: color, opacity: 0.22 });
    var lit = svg("g", { "class": "lit" });
    lit.style.setProperty("--p", String(phase));
    lit.append(
      svg("circle", { cx: 0, cy: 15, r: 19, fill: color, opacity: 0.14 }),
      svg("circle", { cx: 0, cy: 15, r: 12, fill: color, opacity: 0.26 }),
      svg("path", { d: shape, fill: color }),
      svg("ellipse", { cx: -2.4, cy: 12, rx: 1.3, ry: 3, fill: "#fff", opacity: 0.55, transform: "rotate(12 -2.4 12)" })
    );
    drop.append(off, lit);
    outer.append(drop);
    return outer;
  }

  // One edge, drawn along +x with bulbs hanging toward +y; the caller rotates it into place.
  function edge(len, scale, sag, spacing, counter) {
    var g = svg("g", {});
    var swags = Math.max(2, Math.round(len / spacing));
    var sw = len / swags, y0 = 3, d = "", bulbs = [];
    for (var k = 0; k < swags; k++) {
      var x0 = k * sw, x1 = (k + 1) * sw, cx = (x0 + x1) / 2, cy = y0 + 2 * sag;
      d += (k === 0 ? "M" + x0.toFixed(1) + " " + y0 : "") + " Q" + cx.toFixed(1) + " " + cy + " " + x1.toFixed(1) + " " + y0;
      for (var j = 0; j < 3; j++) {
        var t = (j + 0.5) / 3, u = 1 - t;
        var px = u * u * x0 + 2 * u * t * cx + t * t * x1;
        var py = u * u * y0 + 2 * u * t * cy + t * t * y0;
        var dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
        var dy = 2 * u * (cy - y0) + 2 * t * (y0 - cy);
        bulbs.push([px, py, Math.atan2(dy, dx) * 180 / Math.PI * 0.4]);
      }
    }
    g.append(svg("path", { "class": "wire-shadow", d: d, pathLength: 1 }), svg("path", { "class": "wire", d: d, pathLength: 1 }));
    for (var s = 0; s <= swags; s++) g.append(svg("circle", { cx: s * sw, cy: y0, r: 2.2, fill: "#4FA878" }));
    bulbs.forEach(function (b) {
      var i = counter.n++;
      g.append(bulb(COLORS[i % COLORS.length], b[0], b[1], b[2], scale, i, i % 4));
    });
    return g;
  }

  function build(settled) {
    var W = host.clientWidth, H = host.clientHeight;
    var small = W < 700;
    var T = small ? 30 : 38;          // band thickness, must match --frame in CSS
    var scale = small ? 0.62 : 0.85, sag = small ? 5 : 8, spacing = small ? 110 : 150;
    host.style.setProperty("--frame", T + "px");
    host.dataset.settled = settled ? "1" : "";
    var root = svg("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, "aria-hidden": "true", focusable: "false" });
    var c = { n: 0 };
    // Clockwise: top (left to right), right (down), bottom (right to left), left (up).
    var top = edge(W, scale, sag, spacing, c);
    var right = edge(H, scale, sag, spacing, c); right.setAttribute("transform", "translate(" + W + " 0) rotate(90)");
    var bottom = edge(W, scale, sag, spacing, c); bottom.setAttribute("transform", "translate(" + W + " " + H + ") rotate(180)");
    var left = edge(H, scale, sag, spacing, c); left.setAttribute("transform", "translate(0 " + H + ") rotate(270)");
    root.append(top, right, bottom, left);
    host.querySelector("svg") && host.querySelector("svg").remove();
    host.append(root);
    lastW = W; lastH = H;
  }

  function mount() {
    host = document.createElement("div");
    host.className = "lights-frame";
    host.setAttribute("aria-hidden", "true");
    document.body.append(host);
    // The frame is position:fixed; inset:0, so its box is exactly the visible viewport
    // (scrollbar excluded). Rebuild whenever that box changes.
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        if (!on || (host.clientWidth === lastW && host.clientHeight === lastH)) return;
        clearTimeout(timer);
        timer = setTimeout(function () { build(true); }, 120);
      }).observe(host);
    }
  }

  function set(value) {
    on = !!value;
    if (on && !host) mount();
    if (!host) return;
    clearTimeout(timer);
    if (on) {
      host.classList.remove("out");
      build(false);
    } else {
      host.classList.add("out");
      timer = setTimeout(function () { if (!on) { var s = host.querySelector("svg"); if (s) s.remove(); } }, 260);
    }
  }

  window.XmasLights = { set: set };
})();
