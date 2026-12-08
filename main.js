/* Joker House: vanilla JS, no dependencies */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* header: solid after scroll */
  var head = $(".head");
  function onScroll() { head.classList.toggle("is-solid", window.scrollY > 30); }
  onScroll(); window.addEventListener("scroll", onScroll, { passive: true });

  /* mobile drawer */
  var burger = $(".burger"), drawer = $(".drawer");
  function setDrawer(open) {
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    drawer.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
  }
  if (burger) {
    burger.addEventListener("click", function () { setDrawer(burger.getAttribute("aria-expanded") !== "true"); });
    $$("a", drawer).forEach(function (a) { a.addEventListener("click", function () { setDrawer(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setDrawer(false); });
  }

  /* open / closed badge, Jaipur time, 10:00 to 23:59 daily */
  function jaipurNow() {
    var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
    var h = 0, m = 0;
    p.forEach(function (x) { if (x.type === "hour") h = +x.value % 24; if (x.type === "minute") m = +x.value; });
    return h * 60 + m;
  }
  $$(".open-badge").forEach(function (el) {
    var t = jaipurNow(), close = +(el.dataset.close || 1380), open = t >= 600 && t < close;
    el.dataset.open = open ? "yes" : "no";
    var label = close >= 1440 ? "midnight" : "11 PM";
    el.textContent = open ? "Open now · till " + label : "Closed · opens 10 AM";
  });


  /* interactive outlet map (Leaflet) */
  var mapEl = $("#map");
  if (mapEl && window.JH_OUTLETS) {
    if (!window.L) { var f = $("#mapFail"); if (f) f.hidden = false; }
    else {
      var map = L.map(mapEl, { scrollWheelZoom: false }).setView([26.866, 75.772], 12);
      L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", { attribution: "Tiles &copy; Esri", maxZoom: 19 }).addTo(map);
      var group = L.featureGroup(), markers = {};
      var esc = function (t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; };
      window.JH_OUTLETS.forEach(function (o, i) {
        var icon = L.divIcon({ className: "", html: '<div class="jh-pin"><span>' + (i + 1) + "</span></div>", iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -32] });
        var order = o.links && o.links[0] ? '<a href="' + o.links[0][1] + '" target="_blank" rel="noopener">' + esc(o.links[0][0]) + "</a>" : '<a href="tel:' + o.tel + '">Call</a>';
        var html = '<div class="pop"><b>' + esc(o.name) + "</b><small>" + o.rating + " ★ Google · " + esc(o.hours) + "</small><p>" + esc(o.addr) + '</p><div class="pl"><a href="' + o.maps + '" target="_blank" rel="noopener">Google Maps</a>' + order + "</div></div>";
        var m = L.marker(o.coords, { icon: icon, title: o.name }).bindPopup(html);
        m.addTo(group); markers[o.id] = m;
      });
      group.addTo(map);
      var fit = function () { map.fitBounds(group.getBounds().pad(0.18)); };
      fit();
      var items = $$("[data-focus]");
      function mark(id) { items.forEach(function (b) { var on = b.dataset.focus === id; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); }); }
      items.forEach(function (b) {
        b.addEventListener("click", function () {
          var o = window.JH_OUTLETS.filter(function (x) { return x.id === b.dataset.focus; })[0];
          map.setView(o.coords, 15, { animate: !reduce });
          markers[o.id].openPopup(); mark(o.id);
        });
      });
      var all = $("#fitAll");
      if (all) all.addEventListener("click", function () { fit(); map.closePopup(); mark(""); });
      map.on("click", function () { map.scrollWheelZoom.enable(); });
      setTimeout(function () { map.invalidateSize(); }, 400);
    }
  }

  /* scroll reveal */
  var rv = $$(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add("is-in"); }); }

  /* hero carousel */
  var hero = $(".hero");
  if (hero) {
    var slides = $$(".slide", hero), dots = $$(".dots button", hero), idx = 0, timer = null, paused = false;
    function go(n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) {
        var on = i === idx;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", on ? "false" : "true");
        $$("a,button", s).forEach(function (el) { el.tabIndex = on ? 0 : -1; });
      });
      dots.forEach(function (d, i) { d.setAttribute("aria-current", i === idx ? "true" : "false"); });
      hero.dataset.theme = slides[idx].classList.contains("slide--bone") ? "bone" : "dark";
      $(".hero__status", hero).textContent = "Slide " + (idx + 1) + " of " + slides.length;
    }
    function play() { if (reduce) return; stop(); timer = setInterval(function () { if (!paused) go(idx + 1); }, 6500); }
    function stop() { clearInterval(timer); }
    dots.forEach(function (d, i) { d.addEventListener("click", function () { go(i); play(); }); });
    $(".arrow--prev", hero).addEventListener("click", function () { go(idx - 1); play(); });
    $(".arrow--next", hero).addEventListener("click", function () { go(idx + 1); play(); });
    hero.addEventListener("mouseenter", function () { paused = true; });
    hero.addEventListener("mouseleave", function () { paused = false; });
    hero.addEventListener("focusin", function () { paused = true; });
    hero.addEventListener("focusout", function () { paused = false; });
    hero.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { go(idx - 1); play(); }
      if (e.key === "ArrowRight") { go(idx + 1); play(); }
    });
    var sx = null;
    hero.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) { go(idx + (dx < 0 ? 1 : -1)); play(); }
      sx = null;
    });
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : play(); });
    go(0); play();
  }

  /* card deck arrows */
  var deck = $(".deck");
  if (deck) {
    $$("[data-deck]").forEach(function (b) {
      b.addEventListener("click", function () {
        deck.scrollBy({ left: (b.dataset.deck === "next" ? 1 : -1) * 290, behavior: reduce ? "auto" : "smooth" });
      });
    });
  }

  /* deal me a hand */
  var handEl = $("#hand");
  if (handEl && window.JH_MENU) {
    var budget = 250, M = {};
    window.JH_MENU.forEach(function (c) { M[c.id] = c; });
    var roles = [
      { label: "Main", from: ["burger", "pizza", "wraps", "noodles", "pasta", "momos"] },
      { label: "Side", from: ["chinese", "maggie", "momos"] },
      { label: "Sweet", from: ["dessert"] }
    ];
    var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
    function oneFor(role) {
      var c = M[pick(role.from)], it = pick(c.items);
      return { role: role.label, cat: c.name, name: it[0], price: it[1] };
    }
    function deal() {
      var best = null;
      for (var i = 0; i < 500; i++) {
        var h = roles.map(oneFor), sum = h.reduce(function (a, x) { return a + x.price; }, 0);
        if (sum <= budget && sum >= budget * 0.55) { best = h; break; }
        if (sum <= budget && !best) best = h;
      }
      if (!best) best = roles.map(function (r) {
        var all = []; r.from.forEach(function (id) { M[id].items.forEach(function (it) { all.push({ role: r.label, cat: M[id].name, name: it[0], price: it[1] }); }); });
        all.sort(function (a, b) { return a.price - b.price; }); return all[0];
      });
      var total = 0;
      handEl.innerHTML = "";
      best.forEach(function (x, i) {
        total += x.price;
        var d = document.createElement("div");
        d.className = "hcard flip"; d.style.animationDelay = (i * 0.12) + "s";
        d.innerHTML = "<small></small><b></b>";
        d.children[0].textContent = x.role + " · " + x.cat;
        d.children[1].textContent = x.name;
        handEl.appendChild(d);
      });
    }
    $$("[data-budget]").forEach(function (b) {
      b.addEventListener("click", function () {
        budget = +b.dataset.budget;
        $$("[data-budget]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        deal();
      });
    });
    $("#dealBtn").addEventListener("click", deal);
    deal();
  }

  /* menu: search + scroll spy */
  var q = $("#menuSearch");
  if (q) {
    var secs = $$(".msec"), none = $(".noresult");
    q.addEventListener("input", function () {
      var v = q.value.trim().toLowerCase(), any = false;
      secs.forEach(function (s) {
        var shown = 0;
        $$("li", s).forEach(function (li) {
          var hit = !v || li.textContent.toLowerCase().indexOf(v) > -1 || s.dataset.name.toLowerCase().indexOf(v) > -1;
          li.hidden = !hit; if (hit) shown++;
        });
        s.hidden = shown === 0; if (shown) any = true;
      });
      none.style.display = any ? "none" : "block";
    });
    var links = $$(".mnav a[href^='#']");
    if ("IntersectionObserver" in window) {
      var spy = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            links.forEach(function (a) {
              var on = a.getAttribute("href") === "#" + e.target.id;
              a.classList.toggle("is-on", on);
              if (on) a.scrollIntoView({ block: "nearest", inline: "center" });
            });
          }
        });
      }, { rootMargin: "-30% 0px -60% 0px" });
      secs.forEach(function (s) { spy.observe(s); });
    }
  }

  /* enquiry forms: compose a WhatsApp message to the outlet number */
  $$("form[data-wa]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var d = new FormData(f), lines = [f.dataset.wa];
      d.forEach(function (v, k) { if (String(v).trim()) lines.push(k + ": " + String(v).trim()); });
      var url = "https://wa.me/" + f.dataset.number + "?text=" + encodeURIComponent(lines.join("\n"));
      var note = $(".sent", f); if (note) note.style.display = "block";
      window.open(url, "_blank", "noopener");
    });
  });

  var y = $("#yr"); if (y) y.textContent = new Date().getFullYear();
})();
