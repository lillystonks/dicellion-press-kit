// Ka-Bao!'s page: the dragon round the name, the buns on their ledges, the pile in the steamer, and the worlds laughing above the footer.
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, bar = $(".bar"), hero = $(".hero");
  function band() { bar.classList.toggle("over", scrollY > 30); bar.classList.toggle("solid", scrollY > hero.offsetHeight - bar.offsetHeight); } addEventListener("scroll", band, { passive: true }); band();

  // ---- everything that moves at the top of the page, in the steamer and above the footer, two beats a second
  var TAU = Math.PI * 2, pics = {}, clock = 0, stopped = calm, scenes = [], running = false, last = 0;
  function pic(name) { if (!pics[name]) { pics[name] = new Image(); pics[name].src = "assets/" + name + ".webp"; pics[name].onload = function () { if (!running) scenes.forEach(function (s) { s.draw(); }); }; } return pics[name]; }
  function ready(i) { return i.complete && i.naturalWidth; }
  function sheet(c, W, H) { var d = Math.min(2, devicePixelRatio || 1), w = Math.round(W * d), h = Math.round(H * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } var g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); return g; }

  // A hill and everyone going along it, rolling (rolls) or hopping on the beat. o: how far down it is and how much it rolls (parts of the height), its colours (earth, turf, light), where Bao stands across it, and who: [name, usual face, size].
  // A click or a tap makes them jump, and once more in the air is a smaller leap with a somersault. Being tipped rolls them either way.
  function Crowd(box, o) {
    var me = this, W, H, m, buns, bao, lean = 0;
    function top(x) { var a = x / Math.max(W * 1.15, H * 1.25) * TAU; return H * (o.low(W, H) - o.roll * (.72 * Math.sin(a) + .28 * Math.sin(2 * a + 1.1))); }                       // the hill's edge
    function slope(x) { return Math.atan2(top(x + 3) - top(x - 3), 6); }                                                                                                          // down to the right is more than 0
    this.measure = function () { var was = m; W = me.W = box.clientWidth; H = me.H = box.clientHeight; m = Math.min(H, W * 1.25, 900); if (was && buns) { buns.forEach(function (b) { b.x *= m / was; b.up *= m / was; b.rise *= m / was; }); me.eye *= m / was; } };
    this.measure();
    buns = o.who.map(function (b, i) { pic("face-" + b[1]); return { who: b[0], own: b[1], face: b[1], r: b[2], x: -i * m * .13, v: 0, turn: 0, up: 0, rise: 0, flip: 0, squash: 0, till: 0, leaps: 0, beat: 0 }; }); bao = buns[0]; me.eye = 0; pic("face-whee");
    this.jump = function () {
      if (stopped) return;
      buns.forEach(function (b, i) { setTimeout(function () { if (b.leaps > 1) return; b.leaps++; b.rise = m * (b.leaps > 1 ? .95 : 1.12); b.up = Math.max(b.up, .01); if (b.leaps > 1) b.flip = TAU; b.face = "whee"; b.till = clock + .9; }, i * 70); });
    };
    this.step = function (dt, tipped) {
      var steered = tipped !== null, rolls = steered || o.rolls; lean += ((tipped || 0) - lean) * (1 - Math.exp(-dt * 6));
      if (steered) { bao.v += (Math.sin(slope(bao.x)) * 1.5 + lean * 1.5) * m * dt; bao.v *= 1 - 1.1 * dt; } else if (rolls) bao.v += (m * (.25 + Math.sin(slope(bao.x)) * .9) - bao.v) * (1 - Math.exp(-dt * 2.5));        // by themselves: steadily, quicker downhill
      else bao.v += (m * (bao.up > 0 ? .29 : .05) - bao.v) * (1 - Math.exp(-dt * 14));
      bao.x += bao.v * dt;
      buns.forEach(function (b, i) {
        var d = bao.v * dt, behind; if (i) { var lead = buns[i - 1]; behind = lead.x - (lead.r + b.r) * m * (rolls ? 1.04 : 1) - b.x; d = behind < 0 ? behind : behind * (1 - Math.exp(-dt * 9)); b.x += d; }
        if (rolls) b.turn += d / (b.r * m);
        else {                                                                                             // back the right way up, and a hop on the beat, each a little after the one in front
          b.turn += (Math.round((b.turn + b.flip) / TAU) * TAU - b.flip - b.turn) * (1 - Math.exp(-dt * 9));
          var n = Math.floor(clock * 2 - i * .16); if (n !== b.beat) { b.beat = n; if (b.up <= 0) { b.rise = m * (i ? .52 : .6); b.up = .01; } }
        }
        if (b.up > 0) { b.rise -= m * 3.1 * dt; b.up += b.rise * dt; if (b.up <= 0) { b.up = b.rise = b.leaps = 0; b.squash = 1; } }
        b.squash *= Math.exp(-dt * 9); if (b.flip > 0) { var over = Math.min(b.flip, dt * 12); b.flip -= over; b.turn += over; }
        if (clock > b.till) b.face = !i && steered && Math.abs(bao.v) > m * .8 ? "whee" : b.own;
      });
      me.eye += (bao.x + (steered ? bao.v * .12 : 0) - me.eye) * (1 - Math.exp(-dt * 4));
    };
    this.draw = function (g) {
      var left = me.eye - W * o.stand(W, H), k = m * .0165, thick = k * 2.1, gap = k * 2.05, x;
      function edge(down) { for (x = -6; x <= W + 6; x += 6) g.lineTo(x, top(x + left) + down); }
      g.beginPath(); g.moveTo(-6, H); edge(0); g.lineTo(W + 6, H); g.closePath(); g.fillStyle = o.look[0]; g.fill();
      g.fillStyle = o.look[1]; g.beginPath(); for (x = Math.floor(left / gap) * gap; x < left + W + gap; x += gap) { g.moveTo(x - left + k * 1.12, top(x) + thick); g.arc(x - left, top(x) + thick, k * 1.12, 0, TAU); } g.fill();
      g.beginPath(); edge(0); for (x = W + 6; x >= -6; x -= 6) g.lineTo(x, top(x + left) + thick); g.closePath(); g.fill();
      g.strokeStyle = o.look[2]; g.lineWidth = Math.max(3, k * .34); g.beginPath(); edge(g.lineWidth / 2); g.stroke();
      for (var i = buns.length - 1; i >= 0; i--) {
        var b = buns[i], R = b.r * m, s = slope(b.x), w = R * 512 / 190, y = top(b.x), body = pic("body-" + b.who), face = pic("face-" + b.face), far = Math.min(.6, b.up / (m * .3)); if (!ready(face)) face = pic("face-" + b.own);
        g.save(); g.translate(b.x - left, y + 2); g.rotate(s); g.globalAlpha = .28 * (1 - far); g.fillStyle = "#06312C"; g.beginPath(); g.ellipse(0, 0, R * .86 * (1 - far * .5), R * .16, 0, 0, TAU); g.fill(); g.restore();
        if (!ready(body) || !ready(face)) continue;
        g.save(); g.translate(b.x - left, y - b.up); g.scale(1 + b.squash * .13, 1 - b.squash * .16); g.translate(0, -R * .97); g.rotate(b.turn + s * .7); g.drawImage(body, -w / 2, -w * .566, w, w); g.drawImage(face, -w / 2, -w * .566, w, w); g.restore();
      }
    };
    var pressed = 0; box.addEventListener("pointerdown", function (e) { pressed = e.timeStamp; }); box.addEventListener("click", function (e) { if (!e.target.closest("a, button") && e.timeStamp - pressed < 350) me.jump(); });
  }

  // ---- one clock for every moving picture, running only while one of them is in sight; any pause button stops them all
  function frame(now) { if (!running) return; var dt = Math.min(.05, (now - last) / 1000 || 0); last = now; for (var n = 0; n < 2; n++) { clock += dt / 2; scenes.forEach(function (s) { if (s.seen) s.step(dt / 2); }); } scenes.forEach(function (s) { if (s.seen) s.draw(); }); requestAnimationFrame(frame); }
  function settle() { var go = !stopped && !document.hidden && scenes.some(function (s) { return s.seen; }); if (go && !running) { last = performance.now(); running = true; requestAnimationFrame(frame); } running = go; document.body.classList.toggle("still", stopped); }
  function scene(box, s) { s.seen = false; scenes.push(s); new IntersectionObserver(function (e) { s.seen = e[e.length - 1].isIntersecting; settle(); }).observe(box); addEventListener("resize", function () { if (s.crowd) s.crowd.measure(); s.draw(); }); }
  var stops = $$("[data-still]"); function label() { stops.forEach(function (b) { b.hidden = false; b.setAttribute("aria-label", stopped ? "Start the moving pictures" : "Pause the moving pictures"); }); }
  function play(on) { stopped = !on; label(); settle(); } stops.forEach(function (b) { b.addEventListener("click", function () { play(stopped); }); }); label(); document.addEventListener("visibilitychange", settle);

  // ---- the top: a dragon swims round the name. Everyone rolls along by themselves until a tilted phone, or the arrow keys, takes over
  (function () {
    var behind = $("[data-behind]"), front = $("[data-front]"), fans = $("[data-fans]"), touch = matchMedia("(pointer: coarse)").matches && !!window.DeviceOrientationEvent, tilted = null, keys = 0, keyed = -9, top = { crowd: new Crowd(hero, { low: function (w, h) { return w > h && !touch ? .78 : .72; }, roll: .025, rolls: true, look: ["#7A1230", "#F2A93B", "#FFE08A"], stand: function (w, h) { return w > h ? .66 : .8; }, who: [["bao", "joy", .078], ["matcha", "smile", .06], ["blossom", "shy", .058], ["gigi", "silly", .058], ["momo", "smile", .058]] }) };
    // the dragon's way round the name, from its head: parts of the picture's width and height, from the middle. Upright screens have one of their own.
    // Its links are laid end to end along it, always the same ones, so that it never comes apart and none of them jumps. The whole body is behind the name, each link over the next, so that every gold ring shows. A ripple runs from the head to the tail, one every two seconds
    var WIDE = [[-.325, -.165], [-.2, -.218], [-.04, -.232], [.16, -.24], [.33, -.19], [.405, -.02], [.33, .15], [.14, .2], [-.06, .175], [-.24, .205], [-.4, .2], [-.52, .27]],
      TALL = [[-.22, -.17], [.02, -.205], [.24, -.185], [.42, -.11], [.44, .02], [.3, .115], [.08, .125], [-.14, .11], [-.33, .135], [-.46, .2], [-.6, .24]];
    var path = null;
    // where the dragon lies when it is still: a point every tenth of a link, and the way it is heading there
    function lie(W, H) {
      var wide = W > H, way = wide ? WIDE : TALL, n = way.length - 1, X = wide ? Math.min(W, H * 1.75) : W, link = wide ? Math.min(H * .215, X * .15) : Math.min(W * .32, H * .17), cy = H * (wide ? .425 : .36), step = link * .1, line = [], links = [], gone = 0, was = null, k;
      hero.style.setProperty("--name", (wide ? X * .43 : W * .8).toFixed(1) + "px"); hero.style.setProperty("--at", wide ? "42%" : "33.5%");
      function spot(i) { return way[Math.max(0, Math.min(n, i))]; }
      for (k = 0; k <= 2400; k++) {
        var i = Math.min(n - 1, Math.floor(k / 2400 * n)), u = k / 2400 * n - i, a = spot(i - 1), b = spot(i), c = spot(i + 1), d = spot(i + 2);
        var q = [0, 1].map(function (z) { return .5 * (2 * b[z] + (c[z] - a[z]) * u + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * u * u + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * u * u * u); }), p = [W / 2 + q[0] * X, cy + q[1] * H];
        if (was) gone += Math.hypot(p[0] - was[0], p[1] - was[1]); was = p; if (gone >= line.length * step) line.push(p);
      }
      for (var e = line[line.length - 1], f = line[line.length - 2], m = 1; m <= 40; m++) line.push([e[0] + (e[0] - f[0]) * m, e[1] + (e[1] - f[1]) * m]);                      // room for the tail to slide
      line.forEach(function (p, i) { var o = line[Math.max(0, i - 3)], e = line[Math.min(line.length - 1, i + 3)]; p.push(Math.atan2(e[1] - o[1], e[0] - o[0])); });
      for (var far = link * .62, w; far < gone; far += w * .59) { w = link * (1 - .16 * far / gone); links.push({ far: far, w: w }); }
      path = { W: W, H: H, link: link, step: step, line: line, links: links };
    }
    function dragon(back, fore, W, H) {
      if (!path || path.W !== W || path.H !== H) lie(W, H); var link = path.link, line = path.line, all = path.links, P, run = [0], j = 0, k;
      P = line.map(function (p, i) { var far = i * .1, out = Math.sin(far * 1.55 - clock * Math.PI) * link * (.07 + .08 * Math.min(1, far / 2)); return [p[0] - Math.sin(p[2]) * out, p[1] + Math.cos(p[2]) * out]; });
      for (k = 1; k < P.length; k++) run.push(run[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
      function along(far) { far = Math.max(0, far); while (j > 0 && run[j] > far) j--; while (j < run.length - 2 && run[j + 1] < far) j++; var u = (far - run[j]) / (run[j + 1] - run[j]); return [P[j][0] + (P[j + 1][0] - P[j][0]) * u, P[j][1] + (P[j + 1][1] - P[j][1]) * u]; }
      function put(g, name, x, y, turn, w, px, py) { var p = pic("dragon-" + name); if (!ready(p)) return; g.save(); g.translate(x, y); g.rotate(turn); g.drawImage(p, -w * px, -w * py, w, w); g.restore(); }
      function lay(k) { var s = all[k], o = along(s.far - s.w * .3), c = along(s.far), e = along(s.far + s.w * .3); return [c[0], c[1], Math.atan2(e[1] - o[1], e[0] - o[0]), s.w]; }
      // the game's legs, a pair on the third part and a pair on the seventh, each turning with its part: the near one over the pale belly and under the scales,
      // the far one, darker and a little further on, behind the whole body. Their tops are cut off and out of sight; the hind one's feather goes over the scales. A step every two beats, one after another
      function leg(k, s, away, part) {
        var hind = k === 6, x = s[3] * (hind ? away ? -.37 : -.13 : away ? -.2 : .097), y = s[3] * ((away ? -.07 : -.04) - (hind ? .02 : 0)), c = Math.cos(s[2]), n = Math.sin(s[2]);
        put(back, (hind ? "hind" : "fore") + (away ? "-far" : part || ""), s[0] + x * c - y * n, s[1] + x * n + y * c, s[2] + Math.sin(clock * TAU + (hind ? Math.PI : 0) + (away ? Math.PI * (hind ? .35 : .8) : 0)) * .14, s[3] * .75, hind ? .252 : .57, hind ? .258 : .21);
      }
      leg(2, lay(2), true); leg(6, lay(6), true);
      for (k = all.length - 1; k >= 0; k--) {
        var s = lay(k), end = k === all.length - 1;
        put(back, end ? "tail" : k % 3 === 1 ? "body-cloud" : "body-scale", s[0], s[1], s[2], s[3], end ? .3 : .5, end ? .65 : .5);
        if (k === 2 || k === 6) { leg(k, s); put(back, "coat-scale", s[0], s[1], s[2], s[3], .5, .5); if (k === 6) leg(k, s, false, "-feather"); }
      }
      var neck = along(link * .8), still = line[8], nod = Math.atan2(neck[1] - P[0][1], neck[0] - P[0][0]) - Math.atan2(still[1] - line[0][1], still[0] - line[0][0]);                  // the head goes with the neck
      put(fore, "head", P[0][0] + link * .16, P[0][1], nod, link * 1.62, .74, .58);
    }
    top.step = function (dt) { top.crowd.step(dt, tilted !== null ? tilted : keys || (clock - keyed < 1.2 ? 0 : null)); };
    top.draw = function () {
      var W = top.crowd.W, H = top.crowd.H, back = sheet(behind, W, H), fore = sheet(front, W, H), wide = H * 2; dragon(back, fore, W, H); top.crowd.draw(fore);
      fans.style.transform = "translate3d(" + (-((top.crowd.eye * .08 % wide + wide) % wide)).toFixed(1) + "px,0,0)";
    };
    function up() { if (keys) { keys = 0; keyed = clock; } }
    addEventListener("keydown", function (e) { if (!top.seen || stopped || e.altKey || e.metaKey || e.ctrlKey || e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; keys = e.key === "ArrowLeft" ? -1 : 1; e.preventDefault(); });
    addEventListener("keyup", function (e) { if (e.key === "ArrowLeft" || e.key === "ArrowRight") up(); }); addEventListener("blur", up);
    // iPhones ask before a page may feel them tilt, so it waits for the button
    var ask = $("[data-tilt]"), flat = null;
    function feel(e) {
      if (e.gamma === null) return; var turn = (screen.orientation && screen.orientation.angle) || window.orientation || 0, t = turn === 90 ? e.beta : turn === -90 || turn === 270 ? -e.beta : e.gamma;
      if (flat === null) flat = Math.abs(t) < 25 ? t : 0; tilted = Math.max(-1, Math.min(1, (t - flat) / 15)); ask.hidden = true;
    }
    if (touch) {
      ask.hidden = false;
      ask.addEventListener("click", function () {
        function on() { addEventListener("deviceorientation", feel); play(true); }
        if (!DeviceOrientationEvent.requestPermission) on(); else DeviceOrientationEvent.requestPermission().then(function (a) { if (a === "granted") on(); else ask.hidden = true; }).catch(function () { ask.hidden = true; });
      });
    }
    for (var n = 0; n < 130; n++) { clock += 1 / 60; top.step(1 / 60); } top.draw(); scene(hero, top);
  })();

  // ---- the steamer: a pile of three, who look towards the pointer. A click squashes them and changes the nearest face
  (function () {
    var box = $("[data-steamer]"), tower = $("[data-tower]"), squash = $("[data-squash]"), faces = $$("[data-steamer] .face"), s = 0, v = 0, look = [0, 0], at = [0, 0];
    faces.forEach(function (f) { f.list = f.dataset.faces.split(" "); f.n = 0; });
    function put(f, name) { f.src = "assets/face-" + name + ".webp"; }
    function reach(e) { var r = tower.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
    box.addEventListener("pointermove", function (e) { var p = reach(e); look = [Math.max(-1, Math.min(1, (p[0] - .5) * 1.6)), Math.max(-1, Math.min(1, (p[1] - .45) * 1.6))]; });
    box.addEventListener("pointerleave", function () { look = [0, 0]; });
    box.addEventListener("click", function (e) {
      if (e.target.closest("a, button")) return; var p = reach(e), best = null, far = 1e9; if (!stopped) v += 5.5;
      faces.forEach(function (f) { var d = Math.hypot(p[0] * 100 - f.style.getPropertyValue("--x"), p[1] * 100 - f.style.getPropertyValue("--y")); if (d < far) { far = d; best = f; } });
      put(best, "whee"); clearTimeout(best.t); best.t = setTimeout(function () { best.n = (best.n + 1) % best.list.length; put(best, best.list[best.n]); }, 700);
    });
    var pile = { step: function (dt) { v += (-s * 170 - v * 9) * dt; s += v * dt; at = at.map(function (a, i) { return a + (look[i] - a) * (1 - Math.exp(-dt * 7)); }); } };
    pile.draw = function () {
      var q = s + Math.sin(clock * Math.PI) * .012; squash.style.transform = "scale(" + (1 + q * .7).toFixed(4) + "," + (1 - q).toFixed(4) + ")";
      faces.forEach(function (f, i) { f.style.transform = "translate(" + (at[0] * (i ? 3.5 : 4.5)).toFixed(2) + "%," + (at[1] * 3).toFixed(2) + "%)"; });
    };
    new IntersectionObserver(function (e, me) { if (e.some(function (x) { return x.isIntersecting; })) { faces.forEach(function (f) { f.list.concat("whee").forEach(function (n) { pic("face-" + n); }); }); me.disconnect(); } }, { rootMargin: "600px" }).observe(box);
    scene(box, pile);
  })();

  // ---- above the footer: who lives in five of the worlds, each in a slice of their own. The one you point at opens wider
  (function () {
    var box = $("[data-everyone]"), page = $("[data-crowd]"), slices = $$("[data-everyone] .slice"), heads = $$("[data-everyone] .head"), whos = $$("[data-everyone] .who");
    var end = { crowd: new Crowd(box, { low: function () { return .875; }, roll: .016, look: ["#074139", "#B9D00B", "#E3EE84"], stand: function (w) { return w > 760 ? .72 : .84; }, who: [["bao", "joy", .078], ["momo", "smile", .062], ["sumi", "proud", .06], ["gigi", "silly", .06], ["blossom", "shy", .06], ["matcha", "smile", .06]] }) };
    end.step = function (dt) { end.crowd.step(dt, null); };
    end.draw = function () {
      end.crowd.draw(sheet(page, end.crowd.W, end.crowd.H)); var down = (1 + Math.cos(clock * TAU * 2)) / 2;
      heads.forEach(function (h, i) { h.style.transform = "rotate(" + (Math.sin(clock * TAU + i * 1.3) * 2.2).toFixed(2) + "deg)"; whos[i].style.transform = "scaleY(" + (1 - .014 * down).toFixed(4) + ")"; });
    };
    function open(x) { slices.forEach(function (y) { y.classList.toggle("on", x === y); }); }
    slices.forEach(function (x) { x.addEventListener("pointerenter", function () { open(x); }); }); box.addEventListener("pointerleave", function () { open(null); });
    // the pictures are fetched when they are nearly in sight
    new IntersectionObserver(function (e, me) { if (e.some(function (x) { return x.isIntersecting; })) { box.classList.add("near"); me.disconnect(); } }, { rootMargin: "1200px" }).observe(box);
    for (var n = 0; n < 130; n++) { clock += 1 / 60; end.step(1 / 60); } end.draw(); scene(box, end);
  })();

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

})();
