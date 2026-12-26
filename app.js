/* Etherical Music template: a static music player + installable app (PWA).
   No server, no accounts. Playlists live in the listener's own browser. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var a = $("a"), CAT = null, BASE = "", ALBUMS = [], MINE = [];
  var KEY = "my_playlists_v1";           // localStorage key for listener playlists
  var cur = { list: null, i: -1 }, shown = null, want = false;
  var CACHE = {}, PENDING = {};

  /* ---------- helpers ---------- */
  function toast(t) { var e = $("toast"); e.textContent = t; e.classList.add("on"); setTimeout(function () { e.classList.remove("on"); }, 2200); }
  function fmt(s) { return Math.floor(s / 60) + ":" + ("0" + Math.floor(s % 60)).slice(-2); }
  function url(p) { return BASE + p.split("/").map(encodeURIComponent).join("/"); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  /* ---------- load catalogue ---------- */
  fetch("catalog.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (c) {
    CAT = c; BASE = c.base || ""; document.title = c.title || document.title;
    $("site-title").textContent = c.title || "My Music";
    ALBUMS = c.albums.map(function (al) {
      al.tracks.forEach(function (t, k) { t.album = al; t.no = k + 1; });
      return al;
    });
    loadMine(); grid(); route();
  });

  /* ---------- listener playlists (localStorage) ---------- */
  function loadMine() { try { MINE = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { MINE = []; } }
  function saveMine() { try { localStorage.setItem(KEY, JSON.stringify(MINE)); } catch (e) { toast("Could not save here"); } }
  function find(albumId, no) { for (var i = 0; i < ALBUMS.length; i++) if (ALBUMS[i].id === albumId) return ALBUMS[i].tracks[no - 1]; }
  function mineTracks(p) { return p.items.map(function (x) { return find(x[0], x[1]); }).filter(Boolean); }

  /* ---------- views ---------- */
  function grid() {
    var g = $("grid"); g.textContent = "";
    var lists = MINE.map(function (p) { return { id: "my-" + p.id, title: p.name, sub: "Your playlist", mine: p }; }).concat(ALBUMS);
    lists.forEach(function (al) {
      var b = el("button", "card"); var im = el("img"); im.loading = "lazy"; im.alt = "";
      if (al.cover) im.src = url(al.cover);
      b.append(im, el("span", "", al.title), el("small", "", al.sub || ((al.year || "") + "")));
      b.onclick = function () { location.hash = al.id; };
      g.append(b);
    });
  }
  function route() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (h.indexOf("s=") === 0) { receive(h.slice(2)); return; }
    var al = null, mine = null;
    if (h.indexOf("my-") === 0) mine = MINE.filter(function (p) { return "my-" + p.id === h; })[0];
    else al = ALBUMS.filter(function (x) { return x.id === h; })[0];
    if (!al && !mine) { $("grid").hidden = false; $("album").hidden = true; $("home").hidden = true; shown = null; return; }
    show(al, mine);
  }
  window.addEventListener("hashchange", route);
  $("home").onclick = function () { location.hash = ""; };

  function show(al, mine) {
    var tr = mine ? mineTracks(mine) : al.tracks;
    shown = { al: al, mine: mine, tr: tr };
    $("grid").hidden = true; $("album").hidden = false; $("home").hidden = false;
    $("cover").hidden = !al; if (al && al.cover) $("cover").src = url(al.cover);
    $("a-title").textContent = mine ? mine.name : al.title;
    $("a-sub").textContent = mine ? "Your playlist · " + tr.length + " tracks" : (al.sub || "") + " " + (al.year || "");
    $("share").hidden = $("delete").hidden = !mine; $("add-all").hidden = !!mine;
    var ol = $("tracks"); ol.textContent = "";
    tr.forEach(function (t, i) {
      var li = el("li"); var b = el("button", "t", t.title + (mine ? "  · " + t.album.title : ""));
      b.onclick = function () { play(tr, i); };
      var x = el("button", "x", mine ? "×" : "+"); x.title = mine ? "Remove" : "Add to playlist";
      x.onclick = function () { mine ? removeFrom(mine, i) : pick([t]); };
      li.append(b, x); ol.append(li);
    });
    mark();
  }
  function mark() { var lis = $("tracks").children; for (var i = 0; i < lis.length; i++) lis[i].classList.toggle("on", !!shown && cur.list === shown.tr && cur.i === i); }
  $("play-album").onclick = function () { if (shown && shown.tr.length) play(shown.tr, 0); };
  $("add-all").onclick = function () { if (shown) pick(shown.tr); };

  /* ---------- playback ---------- */
  function play(list, i) { cur.list = list; cur.i = i; load(true); }
  function load(go) {
    var t = cur.list[cur.i]; if (!t) return;
    want = !!go; a.src = CACHE[t.file] || url(t.file); if (go) a.play().catch(function () {});
    $("player").hidden = false; $("n-title").textContent = t.title; $("n-album").textContent = t.album.title; mark();
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: CAT.artist || "", album: t.album.title, artwork: t.album.cover ? [{ src: url(t.album.cover) }] : [] });
    }
    warm();
  }
  function step(d) { var n = cur.i + d; if (cur.list && n >= 0 && n < cur.list.length) { cur.i = n; load(true); } else if (d > 0) { want = false; $("pp").textContent = "▶"; } }
  $("next").onclick = function () { step(1); }; $("prev").onclick = function () { a.currentTime > 4 ? (a.currentTime = 0) : step(-1); };
  $("pp").onclick = function () { if (cur.i < 0) return; if (a.paused) { want = true; a.play(); } else { want = false; a.pause(); } };
  a.addEventListener("play", function () { $("pp").textContent = "❚❚"; });
  a.addEventListener("pause", function () { $("pp").textContent = "▶"; if (!a.ended) want = false; });  // respect the listener: never auto-resume
  a.addEventListener("ended", function () { step(1); });
  a.addEventListener("timeupdate", function () { if (a.duration) $("seek").value = Math.round(a.currentTime / a.duration * 1000); });
  $("seek").oninput = function () { if (a.duration) a.currentTime = $("seek").value / 1000 * a.duration; };
  if ("mediaSession" in navigator) {
    navigator.mediaSession.setActionHandler("nexttrack", function () { step(1); });
    navigator.mediaSession.setActionHandler("previoustrack", function () { step(-1); });
  }
  // Headphones unplugged: stay paused.
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    var n0 = -1;
    var cnt = function () { return navigator.mediaDevices.enumerateDevices().then(function (d) { return d.filter(function (x) { return x.kind === "audiooutput"; }).length; }); };
    cnt().then(function (n) { n0 = n; }).catch(function () {});
    navigator.mediaDevices.addEventListener("devicechange", function () { cnt().then(function (n) { if (n < n0 && !a.paused) { want = false; a.pause(); } n0 = n; }).catch(function () {}); });
  }

  /* ---------- keep playing without signal: pre-download the next 2 tracks ---------- */
  function prefetch(t) {
    if (!t || CACHE[t.file] || PENDING[t.file] || !window.fetch || !URL.createObjectURL) return;
    PENDING[t.file] = 1;
    fetch(url(t.file), { mode: "cors" }).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) { CACHE[t.file] = URL.createObjectURL(b); delete PENDING[t.file]; trim(); })
      .catch(function () { delete PENDING[t.file]; });
  }
  function trim() { var k = Object.keys(CACHE); while (k.length > 4) { var o = k.shift(); URL.revokeObjectURL(CACHE[o]); delete CACHE[o]; } }
  function warm() { prefetch(cur.list[cur.i + 1]); setTimeout(function () { prefetch(cur.list[cur.i + 2]); }, 1500); }

  /* ---------- playlist actions ---------- */
  function uid() { return Math.random().toString(36).slice(2, 8); }
  function pick(tracks) {
    var b = $("sheet-body"); b.textContent = ""; $("sheet-title").textContent = "Add " + tracks.length + (tracks.length > 1 ? " tracks" : " track") + " to…";
    var add = function (p) {
      var have = {}; p.items.forEach(function (x) { have[x[0] + "." + x[1]] = 1; }); var n = 0;
      tracks.forEach(function (t) { if (!have[t.album.id + "." + t.no]) { p.items.push([t.album.id, t.no]); n++; } });
      saveMine(); grid(); $("sheet").close(); toast(n ? "Added " + n : "Already in the playlist");
    };
    MINE.forEach(function (p) { var o = el("button", "opt", p.name + " (" + p.items.length + ")"); o.onclick = function () { add(p); }; b.append(o); });
    var nw = el("button", "opt", "+ New playlist"); nw.onclick = function () { var name = prompt("Playlist name"); if (!name) return; var p = { id: uid(), name: name.slice(0, 60), items: [] }; MINE.push(p); add(p); };
    b.append(nw); $("sheet").showModal();
  }
  function removeFrom(p, i) { p.items.splice(i, 1); saveMine(); grid(); show(null, p); }
  $("delete").onclick = function () { if (!shown || !shown.mine) return; if (!confirm("Delete this playlist?")) return; MINE = MINE.filter(function (p) { return p !== shown.mine; }); saveMine(); grid(); location.hash = ""; };

  /* ---------- share by link: the playlist travels inside the address ---------- */
  $("share").onclick = function () {
    var p = shown && shown.mine; if (!p) return;
    var by = {}; p.items.forEach(function (x) { (by[x[0]] = by[x[0]] || []).push(x[1]); });
    var parts = Object.keys(by).map(function (id) { return id + "." + by[id].join("."); });
    var link = location.origin + location.pathname + "#s=" + encodeURIComponent(p.name) + "~" + parts.join(",");
    if (navigator.share) navigator.share({ title: p.name, url: link }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { toast("Link copied"); });
    else prompt("Copy this link", link);
  };
  function receive(s) {
    var k = s.lastIndexOf("~"); if (k < 1) { toast("Invalid link"); location.hash = ""; return; }
    var name = decodeURIComponent(s.slice(0, k)), items = [];
    s.slice(k + 1).split(",").forEach(function (g) { var q = g.split("."), id = q.shift(); q.forEach(function (n) { if (find(id, +n)) items.push([id, +n]); }); });
    if (!items.length) { toast("Invalid link"); location.hash = ""; return; }
    $("sheet-title").textContent = "A playlist was shared with you";
    var b = $("sheet-body"); b.textContent = ""; b.append(el("p", "", name + " · " + items.length + " tracks"));
    var ok = el("button", "opt", "Save to My playlists");
    ok.onclick = function () { MINE.push({ id: uid(), name: name, items: items }); saveMine(); grid(); $("sheet").close(); location.hash = "my-" + MINE[MINE.length - 1].id; };
    b.append(ok); $("sheet").showModal();
  }

  /* ---------- installable app ---------- */
  if ("serviceWorker" in navigator) window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
})();
