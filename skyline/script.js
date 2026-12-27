// Skyline's website: the bar along the top, the television's light, and Betty on the intercom.
// Nothing typed here leaves the page.
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  // The bar gets a background once you've scrolled off the painting.
  var bar = document.querySelector(".bar");
  var hero = document.querySelector(".window");
  if (bar && hero && "IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { bar.classList.toggle("solid", !e[0].isIntersecting); }, { rootMargin: "-64px 0px 0px 0px" }).observe(hero);
  }

  // The television in the painting, as on the app's welcome screen (Skyline/Television.swift): it brightens and dims
  // the way a set does when the shot changes, and repeats every thirty-seven seconds, like the news. Fewer than three
  // changes a second, and it keeps still with Reduce Motion.
  var tv = document.querySelector(".tv");
  if (tv && window.matchMedia && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && typeof BigInt === "function") {
    var BEAT = 0.37, BEATS = 100, levels = [], seed = 710n, M = (1n << 64n) - 1n;
    for (var n = 0; n < BEATS; n++) {
      seed = (seed * 6364136223846793005n + 1442695040888963407n) & M;
      levels.push(Number(seed >> 33n) / 2147483648);
    }
    var spill = tv.querySelector(".tv-spill"), dark = tv.querySelector(".tv-dark"), light = tv.querySelector(".tv-light"), band = tv.querySelector(".tv-band");
    var showing = true, last = 0;
    var draw = function (now) {
      if (showing && now - last > 1000 / 24) {
        last = now;
        var time = (Date.now() / 1000) % (BEAT * BEATS), at = time / BEAT, i = Math.floor(at);
        var from = levels[i % BEATS], to = levels[(i + 1) % BEATS], x = Math.min((at - i) * 3, 1);
        var level = from + (to - from) * x * x * (3 - 2 * x);
        spill.setAttribute("opacity", level);
        dark.setAttribute("opacity", 0.42 * (1 - level));
        light.setAttribute("opacity", 0.40 * level * level);
        band.setAttribute("opacity", 1);
        band.setAttribute("y", 560 + ((time / 3.7) % 1) * 150 - 14);
      }
      requestAnimationFrame(draw);
    };
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { showing = e[0].isIntersecting; }).observe(tv.closest("section"));
    requestAnimationFrame(draw);
  }

  // Betty on the intercom: her real lines from the first morning.
  var speaker = document.getElementById("intercom");
  if (speaker) {
    var form = speaker.querySelector("[data-choices]");
    var quote = speaker.querySelector("[data-quote]");
    var aside = speaker.querySelector("[data-aside]");
    var note = speaker.querySelector("[data-note]");
    var input = form.querySelector("input");
    form.hidden = false;
    input.addEventListener("focus", function () { note.hidden = false; });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var choice = event.submitter ? event.submitter.value : "name";
      var name = input.value.trim().replace(/\s+/g, " ");
      if (choice === "name" && !name) { note.textContent = "Type your name first, or choose “Penthouse will do.”"; note.hidden = false; input.focus(); return; }
      quote.textContent = choice === "name"
        ? "“" + name + ". There, that wasn’t hard. You’ve got all those windows, " + name + ". Any sign of my Bandit?”"
        : "“Penthouse it is, then. You’ve got all those windows. Do us a favour. Any sign of my Bandit?”";
      aside.textContent = "A ginger tail flicks out from under a sheet on the laundry roof. The rest is in the game.";
      speaker.classList.add("answered");
      note.hidden = true;
      quote.setAttribute("tabindex", "-1");
      quote.focus({ preventScroll: true });
    });
  }

})();
