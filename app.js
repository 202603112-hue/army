(function () {
  var AR = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var LABEL = { working: "شغال دلوقتي", done: "خلّص", waiting: "مستني", stopped: "موقوف" };

  var ICON = {
    series: '<path d="M3 8h18v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 8l2-4h14l2 4"/><path d="M9.5 8v13M14.5 8v13"/>',
    store: '<path d="M4 8h16l-1.2 12H5.2z"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2"/>',
    tiktok: '<path d="M14 4v9.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.6 2.4 2 3.7 4.5 4"/>',
    facebook: '<path d="M15 4h-2.2A4.3 4.3 0 0 0 8.5 8.3V11H6v3h2.5v6h3.2v-6h2.6l.5-3h-3.1V8.6c0-.7.4-1.1 1.1-1.1H15z"/>',
    games: '<rect x="2.5" y="7.5" width="19" height="9" rx="4.5"/><path d="M7.5 10.5v3M6 12h3"/><circle cx="16" cy="11" r="1"/><circle cx="18.4" cy="13.4" r="1"/>',
    study: '<path d="M12 4l9 4.2-9 4.2L3 8.2z"/><path d="M6.5 10.4V16c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-5.6"/>',
    delivery: '<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/>',
    break: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 9h1.6a2.4 2.4 0 0 1 0 4.8H17"/><path d="M4 21h14"/>'
  };

  var PERSON_SVG = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.4"/><path d="M4.8 20c.6-3.7 3.5-6 7.2-6s6.6 2.3 7.2 6"/></svg>';

  var floorEl = document.getElementById("floor");
  var roomsEl = document.getElementById("rooms");
  var walkersEl = document.getElementById("walkers");
  var rosterEl = document.getElementById("roster");
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var data = null, lastSig = "", rooms = {}, figs = [], occupancy = {};

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function count(list, s) { return list.filter(function (p) { return p.status === s; }).length; }

  /* ---------- header ---------- */
  function renderTotals(offices) {
    var all = [];
    offices.forEach(function (o) { (o.agents || []).forEach(function (a) { all.push(a); }); });
    var box = document.getElementById("totals");
    box.innerHTML = "";
    [["all", all.length, "وكلاء"], ["run", count(all, "working"), "شغال"],
     ["wait", count(all, "waiting"), "مستني"], ["done", count(all, "done"), "خلّص"],
     ["stop", count(all, "stopped"), "موقوف"]].forEach(function (r) {
      box.appendChild(el("div", "total " + r[0], "<b>" + ar(r[1]) + "</b><span>" + r[2] + "</span>"));
    });
    var officesOnly = offices.filter(function (o) { return o.kind !== "shared"; });
    var hint = document.getElementById("floorhint");
    if (hint) hint.textContent = ar(officesOnly.length) + " مكاتب";
  }

  /* ---------- rooms ---------- */
  function renderRooms(offices) {
    roomsEl.innerHTML = "";
    walkersEl.innerHTML = "";
    rooms = {};
    occupancy = {};
    offices.forEach(function (o) {
      var r = el("div", "room");
      r.setAttribute("data-kind", o.kind || "office");
      r.setAttribute("data-id", o.id);
      var label = el("div", "rlabel");
      label.appendChild(el("span", "ic", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (ICON[o.id] || ICON.series) + "</svg>"));
      label.appendChild(el("span", "nm", o.name || ""));
      label.appendChild(el("span", "ct", ar((o.agents || []).length)));
      r.appendChild(label);
      roomsEl.appendChild(r);
      rooms[o.id] = { el: r, kind: o.kind || "office", rect: null };
    });
  }

  function measure() {
    var base = walkersEl.getBoundingClientRect();
    Object.keys(rooms).forEach(function (id) {
      var b = rooms[id].el.getBoundingClientRect();
      rooms[id].rect = { x: b.left - base.left, y: b.top - base.top, w: b.width, h: b.height };
    });
  }

  function colsFor(id) {
    var r = rooms[id] && rooms[id].rect;
    if (!r) return 2;
    return r.w < 230 ? 2 : 3;
  }

  function slotsFor(id, count) {
    var r = rooms[id] && rooms[id].rect;
    if (!r) return [{ x: 0, y: 0 }];
    var c = colsFor(id);
    var n = Math.max(1, count);
    var rows = Math.max(1, Math.ceil(n / c));
    var top = r.y + 28, bottom = r.y + r.h - 22;
    var out = [];
    for (var row = 0; row < rows; row++) {
      var perRow = Math.min(c, n - row * c);
      if (perRow < 1) perRow = 1;
      for (var i = 0; i < perRow; i++) {
        out.push({
          x: r.x + r.w * ((i + 0.5) / perRow),
          y: top + (bottom - top) * ((row + 0.5) / rows)
        });
      }
    }
    return out;
  }

  function slotPos(id, slot) {
    var list = slotsFor(id, (occupancy[id] || []).length || 1);
    return list[Math.min(slot, list.length - 1)] || list[0];
  }

  function relayout(id) {
    figs.forEach(function (f) { if (f.room === id && !f.moving) place(f, true); });
  }

  function takeSlot(id) {
    if (!occupancy[id]) occupancy[id] = [];
    var slot = occupancy[id].length;
    occupancy[id].push(slot);
    relayout(id);
    return slot;
  }

  function freeSlot(id, slot) {
    if (!occupancy[id]) return;
    var i = occupancy[id].indexOf(slot);
    if (i > -1) { occupancy[id].splice(i, 1); }
    occupancy[id] = occupancy[id].map(function (_, k) { return k; });
    relayout(id);
  }

  function door(id) {
    var r = rooms[id].rect;
    var base = walkersEl.getBoundingClientRect();
    var centerY = r.y + r.h / 2;
    var isTop = centerY < (base.height / 2);
    return { x: r.x + r.w / 2, y: isTop ? r.y + r.h - 4 : r.y + 4 };
  }

  function place(fig, instant) {
    var p = slotPos(fig.room, fig.slot);
    if (instant) fig.el.style.transitionDuration = "0ms";
    fig.el.style.transform = "translate3d(" + p.x + "px," + p.y + "px,0)";
    if (instant) { void fig.el.offsetWidth; fig.el.style.transitionDuration = ""; }
  }

  function seg(fig, pt, ms) {
    return new Promise(function (res) {
      fig.el.style.transitionDuration = ms + "ms";
      fig.el.style.transform = "translate3d(" + pt.x + "px," + pt.y + "px,0)";
      setTimeout(res, ms + 60);
    });
  }

  function travel(fig, target, cb) {
    if (!rooms[target] || !rooms[fig.room] || fig.moving) { if (cb) cb(); return; }
    fig.moving = true;
    fig.el.classList.add("walking");
    var from = slotPos(fig.room, fig.slot);
    var dA = door(fig.room), dB = door(target);
    var oldRoom = fig.room, oldSlot = fig.slot;
    var targetSlot = takeSlot(target);
    var to = slotPos(target, targetSlot);

    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function ms(a, b) { return Math.max(320, Math.min(2600, dist(a, b) * 6)); }

    seg(fig, dA, ms(from, dA))
      .then(function () { return seg(fig, dB, ms(dA, dB)); })
      .then(function () {
        freeSlot(oldRoom, oldSlot);
        fig.room = target; fig.slot = targetSlot;
        return seg(fig, to, ms(dB, to));
      })
      .then(function () {
        fig.el.classList.remove("walking");
        fig.el.style.transitionDuration = "";
        fig.moving = false;
        if (rooms[target]) {
          rooms[target].el.classList.add("flash");
          setTimeout(function () { if (rooms[target]) rooms[target].el.classList.remove("flash"); }, 900);
        }
        if (cb) cb();
      });
  }

  /* ---------- agent loops ---------- */
  function loop(fig) {
    clearTimeout(fig.timer);
    var st = fig.agent.status;
    if (reduced) return;

    if (st === "working") {
      fig.timer = setTimeout(function () {
        if (fig.room !== fig.home) { travel(fig, fig.home, function () { loop(fig); }); return; }
        var list = slotsFor(fig.room, (occupancy[fig.room] || []).length || 1);
        var free = [];
        for (var i = 0; i < list.length; i++) { if (occupancy[fig.room].indexOf(i) === -1) free.push(i); }
        if (free.length) {
          freeSlot(fig.room, fig.slot);
          fig.slot = free[Math.floor(Math.random() * free.length)];
          occupancy[fig.room].push(fig.slot);
          place(fig);
        }
        loop(fig);
      }, rnd(11000, 21000));
    } else if (st === "done") {
      fig.timer = setTimeout(function () {
        if (fig.room !== fig.home) { travel(fig, fig.home, function () { loop(fig); }); return; }
        travel(fig, "delivery", function () {
          fig.timer = setTimeout(function () { travel(fig, fig.home, function () { loop(fig); }); }, rnd(4500, 7500));
        });
      }, rnd(2500, 9000));
    } else if (st === "waiting") {
      fig.timer = setTimeout(function () {
        if (fig.room !== fig.home) { travel(fig, fig.home, function () { loop(fig); }); return; }
        travel(fig, "break", function () {
          fig.timer = setTimeout(function () { travel(fig, fig.home, function () { loop(fig); }); }, rnd(9000, 15000));
        });
      }, rnd(2500, 8000));
    } else {
      fig.timer = setTimeout(function () { loop(fig); }, 30000);
    }
  }

  /* ---------- figures ---------- */
  function renderFigures(offices) {
    figs.forEach(function (f) { clearTimeout(f.timer); });
    figs = [];
    occupancy = {};
    walkersEl.innerHTML = "";
    var idx = 0;
    offices.forEach(function (o) {
      if (o.kind === "shared") return;
      (o.agents || []).forEach(function (a) {
        var fig = { agent: a, home: o.id, room: o.id, slot: takeSlot(o.id), el: null, timer: null, moving: false };
        var node = el("div", "figure", '<div class="av">' + PERSON_SVG + '</div><div class="nm">' + (a.name || "") + "</div>");
        node.setAttribute("data-s", a.status || "waiting");
        walkersEl.appendChild(node);
        fig.el = node;
        figs.push(fig);
        idx++;
      });
    });
    measure();
    figs.forEach(function (f, i) {
      place(f, true);
      f.timer = setTimeout(function () { loop(f); }, 600 + i * 900);
    });
  }

  /* ---------- roster ---------- */
  function renderRoster(offices) {
    rosterEl.innerHTML = "";
    offices.forEach(function (o) {
      if (o.kind === "shared" || !(o.agents || []).length) return;
      var g = el("div", "rgroup");
      var gh = el("div", "gh");
      gh.appendChild(el("h3", null, o.name || ""));
      gh.appendChild(el("span", "ct", ar(o.agents.length) + " وكلاء"));
      g.appendChild(gh);
      o.agents.forEach(function (a) {
        var row = el("div", "row");
        var sub = (a.role && a.role !== a.name) ? a.role : "";
        var left = el("div", null, '<div class="rn">' + (a.name || "") + '</div>' + (sub || a.note ? '<div class="rr">' + sub + (sub && a.note ? " · " : "") + (a.note || "") + "</div>" : ""));
        row.appendChild(left);
        row.appendChild(el("span", "pill " + (a.status || "waiting"), '<i></i>' + (LABEL[a.status] || LABEL.waiting)));
        g.appendChild(row);
      });
      rosterEl.appendChild(g);
    });
  }

  /* ---------- updated chip ---------- */
  function setUpdated(d) {
    var chip = document.getElementById("updated");
    if (!chip) return;
    chip.classList.remove("stale");
    var txt = "آخر تحديث: <b>" + (d.updated_at || "—") + "</b>";
    if (d.updated_iso) {
      var age = (Date.now() - new Date(d.updated_iso).getTime()) / 60000;
      if (age > 45) {
        chip.classList.add("stale");
        txt += " — البيانات قديمة (" + ar(Math.floor(age)) + " دقيقة)";
      }
    }
    chip.innerHTML = '<span class="dot"></span>' + txt;
  }

  /* ---------- render ---------- */
  function render(d) {
    data = d;
    var offices = d.offices || [];
    renderTotals(offices);
    renderRooms(offices);
    measure();
    renderFigures(offices);
    renderRoster(offices);
    setUpdated(d);
    lastSig = JSON.stringify(offices);
  }

  function load() {
    fetch("data.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("bad"); return r.json(); })
      .then(function (d) {
        var sig = JSON.stringify(d.offices || []);
        if (sig !== lastSig) render(d);
        else setUpdated(d);
        var b = document.getElementById("beat");
        if (b) { b.textContent = "تحديث تلقائي كل ٣٠ ثانية"; b.classList.remove("stale"); }
      })
      .catch(function () {
        var b = document.getElementById("beat");
        if (b) { b.textContent = "مش قادر أقرا البيانات"; b.classList.add("stale"); }
      });
  }

  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { measure(); figs.forEach(function (f) { if (!f.moving) place(f, true); }); }, 220);
  });

  load();
  setInterval(load, 30000);
})();
