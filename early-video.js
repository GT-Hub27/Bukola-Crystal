// Start the intro video as early as possible, without waiting for the main script.
(function () {
  var v = document.querySelector("[data-home-video]");
  if (!v || !window.fetch) return;
  fetch("site-content.json").then(function (r) { return r.json(); }).then(function (c) {
    var src = c && c.home && c.home.intro && c.home.intro.video;
    if (v.getAttribute("src") || typeof src !== "string" || !/^(assets\/[\w.\-\/]+\.(mp4|webm)|https:\/\/\S+\.(mp4|webm))$/i.test(src.trim())) return;
    v.preload = "auto";
    v.src = src.trim();
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }).catch(function () {});
})();
