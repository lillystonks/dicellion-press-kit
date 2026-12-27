// Tokyo Tower's page: the hour of the opening, the shops you can do up, and the lift.
(function () {
  "use strict";
  var calm = matchMedia("(prefers-reduced-motion: reduce)"), bar = document.querySelector(".bar"), $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };

  // ---- the hour: it opens at the hour it is where you are
  var video = document.querySelector(".screen video"), poster = document.querySelector("[data-poster]"), hold = document.querySelector("[data-still]"), held = false, seen = true;
  function set(hour) {
    document.body.dataset.hour = hour; poster.src = "assets/" + hour + ".jpg"; $$("[data-set]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.set === hour); });
    if (calm.matches) return;
    video.classList.remove("on"); video.textContent = "";
    [["-hevc.mp4", 'video/mp4; codecs="hvc1"'], [".mp4", "video/mp4"]].forEach(function (s) { var e = document.createElement("source"); e.src = "assets/" + hour + s[0]; e.type = s[1]; video.appendChild(e); });
    video.load(); if (!held) play();
  }
  function play() { video.play().then(function () { hold.hidden = false; }).catch(function () {}); }
  video.addEventListener("playing", function () { video.classList.add("on"); });
  function settle() { if (!video.firstChild) return; if (held || !seen || document.hidden) video.pause(); else play(); }
  hold.addEventListener("click", function () { held = !held; hold.textContent = held ? "Carry on" : "Pause the tower"; settle(); });
  $$("[data-set]").forEach(function (b) { b.addEventListener("click", function () { set(b.dataset.set); }); });
  document.addEventListener("visibilitychange", settle);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; settle(); }).observe(video);
  var h = new Date().getHours(); set(h >= 21 || h < 6 ? "night" : h >= 17 ? "evening" : "day");

  // ---- the shops: each tap is the next of the game's five looks for that shop, and then the first again
  $$("[data-shop]").forEach(function (b) {
    var n = 1, img = b.querySelector("img"), level = b.parentNode.querySelector("[data-level]");
    b.addEventListener("click", function () {
      n = n % 5 + 1; var next = new Image(), want = n; next.onload = function () { if (want === n) img.src = next.src; }; next.src = "assets/" + b.dataset.shop + "-" + n + ".jpg";
      level.firstChild.textContent = "Level " + n + " of 5"; [].forEach.call(level.querySelectorAll("i"), function (i, k) { i.classList.toggle("on", k < n); });
    });
  });

  // ---- the lift
  var car = document.querySelector(".car"), tower = document.querySelector("[data-tower]"), stops = $$("[data-floor]:not(.roof)"), due = false;
  function lift() {
    due = false; bar.classList.toggle("solid", scrollY > 40); var mid = innerHeight * .5, best = stops[0], far = 1e9;
    stops.forEach(function (s) { var r = s.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < far) { far = d; best = s; } });
    var r = best.getBoundingClientRect(); car.style.transform = "translateY(" + Math.round(r.bottom - tower.getBoundingClientRect().top - car.offsetHeight - 6) + "px)";
  }
  function soon() { if (!due) { due = true; requestAnimationFrame(lift); } }
  addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon); addEventListener("load", soon); lift();
})();
