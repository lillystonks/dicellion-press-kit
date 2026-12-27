// The Dice with Beth page: Beth lights the candle, then stays at the table.
(function () {
  "use strict";
  var room = document.querySelector(".room"), beth = room.querySelector("[data-beth]"), wakes = room.querySelector(".wakes"), sits = room.querySelector(".sits"), hold = document.querySelector("[data-still]");
  var bar = document.querySelector(".bar"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  addEventListener("scroll", function () { bar.classList.toggle("solid", scrollY > 40); }, { passive: true }); bar.classList.toggle("solid", scrollY > 40);

  // ---- Beth: once in the dark, then the candle, then the same quarter of a minute round and round
  var held = false, seen = true, now = null;
  function go(v) { now = v; var p = v.play(); return p || Promise.resolve(); }
  function light() { room.classList.add("lit"); }
  function stays() { go(sits).then(function () { var show = function () { sits.classList.add("on"); }; if (sits.requestVideoFrameCallback) sits.requestVideoFrameCallback(show); else show(); }).catch(function () {}); }
  function begin() {
    room.classList.add("moving");
    go(wakes).then(function () { wakes.classList.add("on"); room.classList.add("begun"); hold.hidden = false; }).catch(function () { room.classList.remove("moving"); now = null; });      // not allowed to play (Low Power Mode): the still picture stays
  }
  wakes.addEventListener("timeupdate", function () { if (wakes.currentTime > 4.6) light(); });
  wakes.addEventListener("ended", function () { light(); stays(); });
  function settle() { if (!now) return; if (held || !seen || document.hidden) now.pause(); else if (!now.ended) now.play().catch(function () {}); }
  hold.addEventListener("click", function () { held = !held; hold.textContent = held ? "Carry on, Beth" : "Hold still, Beth"; settle(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; settle(); }).observe(beth);
  document.addEventListener("visibilitychange", settle);
  if (!calm.matches) begin();
})();
