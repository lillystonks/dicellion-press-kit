// The diary page: show one game's entries. Without this file every entry is simply there.
(function () {
  var bar = document.querySelector(".filter"), all = function (q, el) { return [].slice.call((el || document).querySelectorAll(q)); };
  function show(game) {
    all("article").forEach(function (a) {
      var seen = all(".item", a).filter(function (i) { i.hidden = !!game && i.dataset.game !== game; return !i.hidden; });
      a.hidden = !seen.length;
      all(".icons li", a).forEach(function (l) { l.hidden = !!game && l.dataset.game !== game; });
      all(".item", a).forEach(function (i) { i.classList.toggle("solo", seen.length === 1); });
    });
    all(".month").forEach(function (m) { m.hidden = !all("article", m).some(function (a) { return !a.hidden; }); });
    all(".calendar a").forEach(function (a) { a.classList.toggle("off", document.getElementById(a.hash.slice(1)).hidden); });
    all("button", bar).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.show === game)); });
  }
  bar.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) show(b.dataset.show); });
  // a day that the filter is hiding comes back when it is asked for
  all(".calendar a").forEach(function (a) { a.addEventListener("click", function () { if (a.classList.contains("off")) show(""); }); });
  bar.hidden = false;
})();
