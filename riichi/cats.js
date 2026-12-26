/* The four cats on the home page change pose now and then: one cat at a time, at no fixed moment.
   The picture is swapped in place, with no fade or movement, as in the app: every pose stands on the
   same spot behind the ledge. Nothing changes off screen, in a hidden tab or with Reduce Motion. */
(function () {
  "use strict";
  var POSES = ["wave", "cheer", "present", "red-dragon", "dot-run", "riichi", "excited", "giggle",
    "love", "matcha", "peekaboo", "victory"]; // Scripts/make-web-cats.swift
  var section = document.querySelector(".cats");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!section || !("IntersectionObserver" in window)) return;

  var cats = Array.prototype.map.call(section.querySelectorAll(".stand img"), function (img) {
    img.decoding = "sync"; // drawn in the same frame as the change
    return { img: img, first: img.src, base: img.src.replace(/wave\.png.*$/, ""), pose: "wave", seen: ["wave"] };
  });
  var last = null, timer = 0, onScreen = false;

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function next() {
    // Not the cat that changed last, and rather one that has waited longest.
    var others = cats.filter(function (c) { return c !== last; });
    var waited = Math.min.apply(null, others.map(function (c) { return c.at || 0; }));
    var cat = Math.random() < 0.5 ? pick(others) : others.filter(function (c) { return (c.at || 0) === waited; })[0];
    // A pose no cat is in, and that this one hasn't just shown.
    var free = POSES.filter(function (p) {
      return cat.seen.indexOf(p) < 0 && !cats.some(function (c) { return c.pose === p; });
    });
    var pose = pick(free);
    var url = pose === "wave" ? cat.first : cat.base + pose + ".avif";
    var ready = new Image();
    ready.src = url;
    // Only once the new picture is ready to draw, so there is never a gap.
    ready.decode().then(function () {
      if (!onScreen || still.matches) return;
      cat.img.src = url;
      cat.pose = pose;
      cat.at = Date.now();
      cat.seen = cat.seen.concat(pose).slice(-5);
      last = cat;
    }, function () {}).then(plan);
  }

  function plan() {
    clearTimeout(timer);
    timer = 0;
    if (onScreen && !document.hidden && !still.matches) timer = setTimeout(next, 1800 + Math.random() * 2400);
  }

  new IntersectionObserver(function (seen) {
    onScreen = seen[seen.length - 1].isIntersecting;
    plan();
  }, { threshold: 0.2 }).observe(section);
  document.addEventListener("visibilitychange", plan);
  if (still.addEventListener) still.addEventListener("change", plan);
})();
