/*
  Photo lightbox for news photos (any <a data-gallery="group" href="image">).
  Click opens the photo large; arrows / ←→ move within the same group; Esc or outside click closes.
*/
(function () {
  "use strict";

  function init() {
    var links = document.querySelectorAll("[data-gallery]");
    if (!links.length) return;

    var box = document.createElement("div");
    box.className = "lightbox";
    box.hidden = true;
    box.innerHTML =
      '<button class="lightbox_btn lightbox_close" aria-label="Close"><i class="fas fa-xmark"></i></button>' +
      '<button class="lightbox_btn lightbox_prev" aria-label="Previous"><i class="fas fa-chevron-left"></i></button>' +
      '<img class="lightbox_img" alt="">' +
      '<button class="lightbox_btn lightbox_next" aria-label="Next"><i class="fas fa-chevron-right"></i></button>';
    document.body.appendChild(box);

    var img = box.querySelector(".lightbox_img");
    var list = [], i = 0;

    function show(k) {
      i = (k + list.length) % list.length;
      img.src = list[i];
      box.classList.toggle("is-single", list.length < 2);
    }
    function close() {
      box.hidden = true;
      document.body.style.overflow = "";
    }

    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var group = document.querySelectorAll('[data-gallery="' + a.dataset.gallery + '"]');
        list = Array.prototype.map.call(group, function (g) { return g.href; });
        show(list.indexOf(a.href));
        box.hidden = false;
        document.body.style.overflow = "hidden";
      });
    });

    box.querySelector(".lightbox_prev").addEventListener("click", function (e) { e.stopPropagation(); show(i - 1); });
    box.querySelector(".lightbox_next").addEventListener("click", function (e) { e.stopPropagation(); show(i + 1); });
    box.addEventListener("click", function (e) { if (e.target !== img) close(); });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(i - 1);
      if (e.key === "ArrowRight") show(i + 1);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
