// Ka-Bao!'s page: the valley you can tip, the buns on their ledges, and everyone hopping into the steamer.
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, bar = $(".bar"), hero = $(".hero"), valley = $("[data-valley]"), things = $("[data-things]");
  addEventListener("scroll", function () { bar.classList.toggle("solid", scrollY > hero.offsetHeight * .5); }, { passive: true });

  // ---- the hill: the top edge of terrain-trail.webp, measured every 1774/64 on its 1774 x 887 board. Lengths here are board units, x to the right and y up.
  var EDGE = [365,386,406,427,448,468,488,508,528,546,565,583,601,617,634,650,665,679,692,705,717,728,738,747,755,763,769,774,779,782,784,785,786,784,781,775,768,758,748,735,721,706,689,671,652,633,613,593,572,552,531,511,493,474,456,440,425,412,399,389,380,373,369,366,365];
  var K = .8, TILE = 1774 * K, STEP = TILE / 64;
  function high(x) { x = ((x % TILE) + TILE) % TILE / STEP; var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f) * .35 + f * .65; return (887 - EDGE[i] - (EDGE[i + 1] - EDGE[i]) * f) * K; }
  function slope(x) { return Math.atan2(high(x + 14) - high(x - 14), 28); }

  // ---- everyone in the valley
  function img(name) { var i = new Image(); i.src = "assets/" + name + ".webp"; i.alt = ""; return i; }
  ["joy", "whee", "love", "starry", "determined", "sleepy"].forEach(function (f) { img("face-" + f); });
  function bun(who, face, x, r, joined) {
    var b = { who: who, own: face, face: face, x: x, v: 0, r: r, turn: 0, up: 0, rise: 0, flip: 0, joined: joined, till: 0, el: document.createElement("div"), shade: document.createElement("div") };
    b.el.className = "bun"; b.shade.className = "shade"; b.el.appendChild(img("body-" + who)); b.pic = b.el.appendChild(img("face-" + face)); things.appendChild(b.shade); things.appendChild(b.el); return b;
  }
  var bao = bun("bao", "joy", 560, 54, true), all = [bun("gigi", "silly", 330, 38, true), bun("momo", "curious", 215, 36, true), bao, bun("blossom", "shy", 1980, 36), bun("matcha", "smile", 3560, 36), bun("sumi", "determined", 5000, 36)];
  function pull(b, face, secs) { b.till = clock + secs; wear(b, face); }
  function wear(b, face) { if (b.face !== face) { b.face = face; b.pic.src = "assets/face-" + face + ".webp"; } }

  // ---- treats, up every climb: seeds and bamboo shoots in turn, then a lucky bell. One stays taken for as long as its hill is in sight
  var seeds = {}, count = 0, tally = $("[data-seeds]"), SPOTS = [.6, .67, .74, .81, .88];
  function sow(from, to) {
    for (var t = Math.floor(from / TILE); t <= Math.floor(to / TILE); t++) SPOTS.forEach(function (f, i) { var k = t + ":" + i; if (!seeds[k]) { var e = document.createElement("div"); e.className = "seed" + (i === 4 ? " bell" : i % 2 ? " shoot" : ""); things.appendChild(e); seeds[k] = { x: (t + f) * TILE, el: e }; } });
    Object.keys(seeds).forEach(function (k) { var x = seeds[k].x; if (x < from - TILE || x > to + TILE) { seeds[k].el.remove(); delete seeds[k]; } });
  }
  // a tap or a click: everyone who has joined in jumps, the ones behind a moment later. Once more in the air is a smaller leap with a somersault
  function jump() {
    if (stopped || !running) return; var again = bao.up > 0; if (again && bao.twice) return; bao.twice = again;
    all.forEach(function (b) { if (b.joined) setTimeout(function () { if (again) { b.rise = Math.min(760, 540 + Math.max(0, b.rise) * .35); b.flip = Math.PI * 2; } else b.rise = 620; }, Math.min(240, Math.abs(bao.x - b.x) * .7)); });
    pull(bao, "whee", again ? 1 : .7);
  }
  // one word at a time, as in the game
  ["name-blossom.svg", "name-matcha.svg", "name-sumi.svg"].forEach(function (f) { new Image().src = "assets/" + f; });
  // ---- what stands in the dips, behind the hill: [picture, place in the dip, width, how much of it the land hides, how far it leans on the beat]
  var BACK = [[["tiger", .5, 860, .2, 1.1]],
    [["moss-rocks", .625, 250, .12, 0], ["banyan", .47, 440, .05, 1.6], ["valley-flowers", .35, 150, .1, 4]],
    [["bamboo-jade", .345, 118, .05, 2.2], ["pavilion", .5, 470, .06, 0], ["flower-bush", .655, 230, .12, 3]],
    [["bamboo-grove", .42, 205, .05, 2], ["bamboo-trio", .58, 175, .05, 2.4], ["flower-bush", .5, 250, .12, 3]]], planted = {}, back = $("[data-back]");
  function plant(from, to) {
    for (var t = Math.floor(from / TILE) - 1; t <= Math.floor(to / TILE) + 1; t++) if (!planted[t]) planted[t] = BACK[((t % 4) + 4) % 4].map(function (p) {
      var x = (t + p[1]) * TILE, reach = p[2] * .3, e = img("valley-" + p[0]); back.appendChild(e);
      return { el: e, x: x, w: p[2], foot: Math.min(high(x), high(x - reach), high(x + reach)), sunk: p[3], sway: p[4] };
    });
    Object.keys(planted).forEach(function (t) { if ((+t + 2) * TILE < from || (t - 1) * TILE > to) { planted[t].forEach(function (p) { p.el.remove(); }); delete planted[t]; } });
  }
  function sway(left) {
    var beat = clock * Math.PI * 2;                                                                       // two beats a second: a lean each way, down on every beat
    Object.keys(planted).forEach(function (t) { planted[t].forEach(function (p) {
      p.el.style.width = p.w * u + "px";
      p.el.style.transform = "translate(" + ((p.x - left - p.w / 2) * u).toFixed(1) + "px," + (H - p.foot * u).toFixed(1) + "px) translateY(" + (p.sunk * 100 - 100) + "%) rotate(" + (Math.sin(beat / 2 + p.x) * p.sway).toFixed(2) + "deg) scaleY(" + (p.sway ? 1 - .012 * (1 + Math.cos(beat)) : 1).toFixed(4) + ")";
    }); });
  }
  function shout(b) { shouts.forEach(function (s) { s.el.remove(); }); shouts = []; var e = document.createElement("img"); e.className = "shout"; e.alt = ""; e.src = "assets/name-" + b.who + ".svg"; things.appendChild(e); shouts.push({ el: e, b: b, till: clock + 1.4 }); }

  // ---- rolling: the pull of a leaning world along the slope under each bun
  var clock = 0, lean = 0, want = 0, eye = bao.x, shouts = [], idle = 0, WAY = Math.PI / 180;
  function step(dt) {
    var a = lean * 44 * WAY;
    all.forEach(function (b) {
      if (!b.joined) return;
      if (b.rise || b.up) { b.rise -= 1900 * dt; b.up += b.rise * dt; if (b.up <= 0) b.up = b.rise = 0; }
      if (b.flip > 0) { var over = Math.min(b.flip, dt * 13); b.turn += over; b.flip -= over; }
      var acc = 1000 * Math.sin(a - slope(b.x)), gap = bao.x - b.x;
      if (b !== bao && Math.abs(gap) > 190) acc += (gap - (gap > 0 ? 190 : -190)) * 6;
      b.v += acc * dt; b.v *= 1 - .8 * dt; b.v = Math.max(-1000, Math.min(1000, b.v));
      var d = b.v * dt; b.x += d * Math.cos(slope(b.x)); b.turn += d / b.r;
    });
    all.sort(function (p, q) { return p.x - q.x; });
    for (var i = 1; i < all.length; i++) {
      var p = all[i - 1], q = all[i], over = (p.r + q.r) * .95 - (q.x - p.x); if (over <= 0) continue;
      [p, q].forEach(function (b, n) { if (!b.joined) { b.joined = true; b.v = bao.v * .8; pull(b, "starry", 1.5); pull(bao, "love", 1.1); shout(b); } });
      var share = q.r * q.r / (p.r * p.r + q.r * q.r); p.x -= over * share * .5; q.x += over * (1 - share) * .5;
      if (p.v > q.v) { var both = p.v * (1 - share) + q.v * share; p.v = both - 12; q.v = both + 12; }
    }
  }
  function steer(dt) {
    if (tilted !== null) want = tilted; else if (held !== null) want = held; else if (keys) want = keys;
    else if (pointed !== null && clock - pointedAt < 6) want = pointed;
    else want = Math.max(-.35, Math.min(1, (330 - bao.v) / 260));          // nobody is tipping it: it rolls along gently by itself
    lean += (want - lean) * (1 - Math.exp(-dt * 6));
  }
  function faces(dt) {
    idle = Math.abs(bao.v) < 22 ? idle + dt : 0;
    if (clock > bao.till) wear(bao, idle > 5 ? "sleepy" : Math.abs(bao.v) > 560 ? "whee" : bao.v > 0 && bao.v < 190 && slope(bao.x) > .3 ? "determined" : "joy");
    all.forEach(function (b) { if (b !== bao && clock > b.till) wear(b, b.own); });
  }

  // ---- drawing
  var planes = $$("[data-valley] .plane").map(function (e) { return { el: e, speed: +e.dataset.speed, wide: e.classList.contains("trail") ? 1.6 : 2 }; }), S, W, H, side, u;
  function measure() { side = hero.clientWidth * .06; W = hero.clientWidth + side * 2; H = hero.clientHeight; S = H / 1.03; u = S / 887; all.forEach(function (b) { var w = b.r * 512 / 190 * u; b.w = w; b.el.style.width = b.el.style.height = w + "px"; b.shade.style.width = b.r * 2 * u + "px"; b.shade.style.height = b.r * .34 * u + "px"; }); }
  function put(e, x, y, more) { e.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)" + (more || ""); }
  var box = $("[data-try]");
  function draw() {
    var stand = W > 900 ? .6 : .5, left = eye - W * stand / u;                                           // the board x at the valley's left edge
    planes.forEach(function (p) { var wide = p.wide * S, off = ((left * p.speed * u % wide) + wide) % wide; p.el.style.transform = "translate3d(" + (-off).toFixed(1) + "px,0,0)"; });
    sow(left, left + W / u); plant(left, left + W / u); sway(left);
    all.forEach(function (b) {
      var s = slope(b.x), x = (b.x - left - Math.sin(s) * b.r) * u, y = H - (high(b.x) + b.up + Math.cos(s) * b.r) * u;
      put(b.el, x - b.w / 2, y - b.w * .566, " rotate(" + b.turn.toFixed(3) + "rad)");
      put(b.shade, (b.x - left - b.r) * u, H - (high(b.x) + b.r * .1) * u, " rotate(" + (-s).toFixed(3) + "rad) scale(" + (1 - Math.min(.5, b.up / 260)).toFixed(2) + ")");
    });
    var sw = 50 * u, sh = 54 * u;
    Object.keys(seeds).forEach(function (k) { var s = seeds[k]; if (s.got) return; s.el.style.width = sw + "px"; s.el.style.height = sh + "px"; put(s.el, (s.x - left) * u - sw / 2, H - (high(s.x) + 74) * u - sh / 2 + Math.sin(clock * 3 + s.x) * 3); });
    shouts = shouts.filter(function (s) { if (clock > s.till) { s.el.remove(); return false; } var w = s.el.offsetWidth, h = s.el.offsetHeight, x = (s.b.x - left) * u - w / 2, foot = high(s.b.x) + s.b.up;
      // no room between the bun and the cream box: the name goes under the bun instead
      if (s.low === undefined && w) s.low = H - (high(s.b.x) + 118) * u - h < box.offsetTop + box.offsetHeight && x < box.offsetLeft + box.offsetWidth + side && x + w > box.offsetLeft + side;
      put(s.el, x, s.low ? H - foot * u + 6 : H - (foot + 118) * u - h); return true; });
    valley.style.transform = "rotate(" + (lean * 2.6).toFixed(2) + "deg)";
  }
  function gather() { Object.keys(seeds).forEach(function (k) { var s = seeds[k]; if (!s.got && all.some(function (b) { return b.joined && b.up < 120 && Math.abs(b.x - s.x) < b.r + 14; })) { s.got = true; s.el.classList.add("got"); count++; tally.textContent = ("0" + count).slice(-2 - (count > 99)); } }); }

  var last = 0, running = false, seen = true, stopped = calm, spare = 0;
  function frame(now) {
    if (!running) return; var dt = Math.min(.05, (now - last) / 1000 || 0); last = now; spare += dt;
    while (spare >= 1 / 120) { spare -= 1 / 120; clock += 1 / 120; steer(1 / 120); step(1 / 120); }
    faces(dt); eye += (bao.x + bao.v * .18 - eye) * (1 - Math.exp(-dt * 5)); gather(); draw(); requestAnimationFrame(frame);
  }
  function settle() { var go = seen && !stopped && !document.hidden; if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } running = go; }

  // ---- tipping it: tilt a phone, hold a side of the picture, point with a mouse, or the arrow keys
  var tilted = null, held = null, keys = 0, pointed = null, pointedAt = -99, flat = null;
  function half(e) { var r = hero.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 2 - 1; }
  hero.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse") { if (held !== null) held = half(e) < 0 ? -1 : 1; return; } var h = half(e); pointed = Math.abs(h) < .08 ? 0 : Math.max(-1, Math.min(1, h * 1.5)); pointedAt = clock; });
  hero.addEventListener("pointerleave", function () { pointed = null; held = null; });
  var pressed = 0; hero.addEventListener("click", function (e) { if (!e.target.closest("a, button") && e.timeStamp - pressed < 260) jump(); });
  hero.addEventListener("pointerdown", function (e) { pressed = e.timeStamp; if (e.pointerType !== "mouse" && !e.target.closest("a, button")) held = half(e) < 0 ? -1 : 1; });
  ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function () { held = null; }); });
  addEventListener("keydown", function (e) { if (!seen || e.altKey || e.metaKey || e.ctrlKey) return; if (e.key === "ArrowLeft" || e.key === "ArrowRight") { keys = e.key === "ArrowLeft" ? -1 : 1; e.preventDefault(); } });
  addEventListener("keyup", function (e) { if (e.key === "ArrowLeft" || e.key === "ArrowRight") keys = 0; }); addEventListener("blur", function () { keys = 0; held = null; });

  var hint = $("[data-hint]"), ask = $("[data-tilt]"), stop = $("[data-still]"), touch = matchMedia("(pointer: coarse)").matches;
  function feel(e) {
    if (e.gamma === null) return; var turn = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    var t = turn === 90 ? e.beta : turn === -90 || turn === 270 ? -e.beta : e.gamma; if (flat === null) flat = Math.abs(t) < 25 ? t : 0;
    tilted = Math.max(-1, Math.min(1, (t - flat) / 15)); hint.textContent = "Tilt to roll. Tap to jump, and again in the air."; ask.hidden = true;
  }
  $("[data-try]").hidden = false; hint.textContent = touch ? "Hold a side to roll. Tap to jump, and again in the air." : "Go on, tip it: point left or right, and click to jump. Click again in the air.";
  if (touch && window.DeviceOrientationEvent) {
    if (DeviceOrientationEvent.requestPermission) { ask.hidden = false; ask.addEventListener("click", function () { DeviceOrientationEvent.requestPermission().then(function (a) { if (a === "granted") { addEventListener("deviceorientation", feel); go(); } else ask.hidden = true; }).catch(function () { ask.hidden = true; }); }); }
    else addEventListener("deviceorientation", feel);
  }
  function label() { stop.textContent = stopped ? "Start rolling" : "Stop rolling"; } function go() { stopped = false; label(); settle(); }
  stop.addEventListener("click", function () { stopped = !stopped; label(); settle(); }); label();
  document.addEventListener("visibilitychange", settle);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; settle(); }).observe(hero);
  measure(); addEventListener("resize", function () { measure(); draw(); });
  for (var n = 0; n < 60; n++) { clock += 1 / 120; steer(1 / 120); step(1 / 120); } eye = bao.x; draw(); settle();

  // ---- the ledges: a strip of turf under each row, however many buns fit across
  var shelf = $(".shelf");
  function lay() {
    $$(".turf").forEach(function (t) { t.remove(); }); var tops = {}, top = shelf.getBoundingClientRect().top;
    $$(".shelf .bun").forEach(function (b) { var y = Math.round(b.parentNode.closest("li").getBoundingClientRect().top - top); tops[y] = y + b.offsetHeight * .93; });
    Object.keys(tops).forEach(function (y) { var t = document.createElement("li"); t.className = "turf"; t.setAttribute("aria-hidden", "true"); t.style.top = tops[y] - 4 + "px"; shelf.appendChild(t); });
  }
  lay(); addEventListener("resize", lay);
  $$("[data-bun]").forEach(function (b) {
    var list = b.dataset.bun.split(" "), i = 0, pic = b.querySelectorAll("img")[1], body = b.querySelector(".bun");
    b.addEventListener("click", function () { i = (i + 1) % list.length; pic.src = "assets/face-" + list[i] + ".webp"; body.classList.remove("hop"); void body.offsetWidth; body.classList.add("hop"); });
  });

  // ---- the worlds: an island changes the picture once the new one is ready
  var view = $("[data-view]"), where = $("[data-where]"), isles = $$("[data-world]"); $("[data-islands]").hidden = false;
  isles.forEach(function (b) {
    b.addEventListener("click", function () {
      isles.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
      var at = "assets/world-" + b.dataset.world, next = new Image(); next.sizes = view.sizes; next.srcset = at + "-1000.webp 1000w, " + at + "-2000.webp 2000w"; next.src = at + "-2000.webp";
      function show() { if (b.getAttribute("aria-pressed") !== "true") return; view.srcset = next.srcset; view.src = next.src; view.alt = b.dataset.alt; where.textContent = b.textContent; if (!calm && view.animate) view.animate([{ opacity: .35 }, { opacity: 1 }], 260); }
      if (next.decode) next.decode().then(show, show); else next.onload = show;
    });
  });

  // ---- the steamer: they hop in when you get there, and queue up again once you've gone
  var end = $("[data-end]"), queue = $$(".queue .bun"), cheer = $(".cheer"), cheering;
  function hop() {
    var scene = end.firstElementChild, w = scene.offsetWidth, basket = $(".basket"), to = basket.offsetLeft + basket.offsetWidth / 2, top = basket.offsetTop + basket.offsetHeight * .3;
    queue.slice().reverse().forEach(function (b, n) {
      var dx = to - b.offsetLeft - b.offsetWidth / 2, dy = top - b.offsetTop - b.offsetHeight / 2, up = Math.min(0, dy) - w * .1;
      b.animate([{ translate: "0 0", easing: "cubic-bezier(.2,.6,.5,1)" }, { translate: dx * .55 + "px " + up + "px", rotate: "190deg", easing: "cubic-bezier(.5,0,.8,.5)", offset: .5 }, { translate: dx + "px " + dy + "px", rotate: "360deg", scale: 1, opacity: 1, offset: .92 }, { translate: dx + "px " + (dy + w * .03) + "px", rotate: "360deg", scale: .7, opacity: 0 }], { duration: 850, delay: 700 + n * 330, fill: "forwards" });
    });
    cheering = setTimeout(function () { cheer.classList.add("on"); }, 1350 + queue.length * 330);
  }
  if (!calm && queue[0].animate && "IntersectionObserver" in window) new IntersectionObserver(function (e) { var r = e[0].intersectionRatio; if (r > .55 && !end.in) { end.in = true; hop(); } else if (r === 0 && end.in) { end.in = false; clearTimeout(cheering); cheer.classList.remove("on"); queue.forEach(function (b) { b.getAnimations().forEach(function (a) { a.cancel(); }); }); } }, { threshold: [0, .3, .56, .8] }).observe(end);
})();
