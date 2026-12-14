/* Funciones nativas (solo en la IPA con Capacitor). En la web no hace nada. */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var LN = C.Plugins.LocalNotifications, FS = C.Plugins.Filesystem, HP = C.Plugins.Haptics;
  window.HN = true;

  /* Vibración: iOS no tiene navigator.vibrate */
  if (HP) navigator.vibrate = function (p) {
    if (Array.isArray(p)) HP.notification({ type: "SUCCESS" }); else HP.impact({ style: "MEDIUM" });
    return true;
  };

  /* Copia automática en el almacenamiento de la app (iOS puede borrar localStorage) */
  var FILE = { path: "habitos-datos.json", directory: "LIBRARY", encoding: "utf8" }, ready = false, last = "";
  function mirror() {
    if (!ready || !FS || !(localStorage.getItem("habitos-v2") || localStorage.getItem("habitos-users"))) return;
    var d = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf("habitos-") === 0) d[k] = localStorage.getItem(k);
    }
    var s = JSON.stringify(d);
    if (s === last) return;
    FS.writeFile(Object.assign({ data: s }, FILE)).then(function () { last = s; }).catch(function () {});
  }
  function restore() {
    if (!FS) return;
    if (localStorage.getItem("habitos-native")) { ready = true; return; }
    FS.readFile(FILE).then(function (r) {
      var d = JSON.parse(r.data);
      Object.keys(d).forEach(function (k) { localStorage.setItem(k, d[k]); });
      localStorage.setItem("habitos-native", "1");
      location.reload();
    }).catch(function () { localStorage.setItem("habitos-native", "1"); ready = true; });
  }

  /* Notificaciones locales: se programan por adelantado y llegan con la app cerrada y sin internet */
  if (LN) {
    var perm = "default", sig = "", busy = false;
    var st = function (r) { perm = r.display === "granted" ? "granted" : r.display === "denied" ? "denied" : "default"; return perm; };
    var N = function (title, o) {
      if (o && o.tag === "test") LN.schedule({ notifications: [{ id: 999, title: title, body: o.body, schedule: { at: new Date(Date.now() + 2000) } }] });
    };
    Object.defineProperty(N, "permission", { get: function () { return perm; } });
    N.requestPermission = function () { return LN.requestPermissions().then(st).then(function (p) { plan(); return p; }); };
    window.Notification = N;
    LN.checkPermissions().then(st).then(function () { plan(); });
  }

  function upcoming() {
    var list = [], now = Date.now();
    function add(at, title, body) { if (at > now + 1000) list.push({ at: at, title: title, body: body }); }
    if (out || !S) return list;
    var base = new Date();
    for (var i = 0; i < 14 && CFG.rem; i++) {
      var day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i), key = dk(day), wd = (day.getDay() + 6) % 7;
      S.habits.forEach(function (h) {
        if (h.freq === "unico" || h.off || (h.skip && h.skip.indexOf(key) > -1)) return;
        if (h.freq === "dias" && h.days.indexOf(wd) < 0) return;
        if (i === 0 && (!isDue(h) || isDone(h))) return;
        var m = mins(h.time) - CFG.lead;
        add(new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, m).getTime(), h.name,
          CFG.lead ? "Empieza en " + CFG.lead + " min · " + h.time : "Es hora · " + h.time);
      });
    }
    S.habits.forEach(function (h) {
      if (CFG.remq && h.freq === "unico" && h.date === T() && !isDone(h))
        add(new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, mins(h.time) + Math.ceil(h.dur)).getTime(), h.name, "Se cumplió el tiempo de la tarea rápida");
      if (S.timers && S.timers[h.id]) add(S.timers[h.id], h.name, "Actividad terminada");
    });
    if (CFG.remn) (S.notes || []).forEach(function (n) { if (n.rem && !n.rd) add(n.rem, "Recordatorio", n.text.slice(0, 120)); });
    if (TM && TM.st === "run") add(TM.end, "Temporizador", "Se acabó el tiempo");
    return list.sort(function (a, b) { return a.at - b.at; }).slice(0, 60); /* iOS admite máximo 64 */
  }
  function plan() {
    if (!LN || busy || perm !== "granted") return;
    var l = upcoming(), s = JSON.stringify(l);
    if (s === sig) return;
    busy = true;
    LN.getPending().then(function (p) {
      if (p.notifications.length) return LN.cancel({ notifications: p.notifications });
    }).then(function () {
      if (l.length) return LN.schedule({ notifications: l.map(function (x, i) {
        return { id: i + 1, title: x.title, body: x.body, schedule: { at: new Date(x.at) } };
      }) });
    }).then(function () { sig = s; }).catch(function () {}).then(function () { busy = false; });
  }

  /* Plugins de interfaz */
  var P = C.Plugins, lastSt = "", lastBg = -1;
  function quiet(r) { if (r && r.catch) r.catch(function () {}); }
  if (P.ScreenOrientation) quiet(P.ScreenOrientation.lock({ orientation: "portrait" }));
  if (P.Keyboard) quiet(P.Keyboard.setAccessoryBarVisible({ isVisible: true }));
  if (P.Clipboard) try {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: function (t) { return P.Clipboard.write({ string: String(t) }); },
      readText: function () { return P.Clipboard.read().then(function (r) { return r.value; }); }
    } });
  } catch (e) {}
  function chrome() {
    /* Barra de estado según el fondo del tema */
    var m = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim().match(/^#([0-9a-f]{6})$/i);
    if (P.StatusBar && m && m[1] !== lastSt) {
      var n = parseInt(m[1], 16), lum = (n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114;
      lastSt = m[1];
      quiet(P.StatusBar.setStyle({ style: lum < 128 ? "DARK" : "LIGHT" }));
    }
    /* Número en el icono: hábitos pendientes de hoy */
    if (P.Badge && S) {
      var c = out ? 0 : S.habits.filter(function (h) { return isDue(h) && !isDone(h); }).length;
      if (c !== lastBg) { lastBg = c; quiet(P.Badge.set({ count: c })); }
    }
  }
  if (P.App) quiet(P.App.addListener("appStateChange", function () { tick(); }));

  function tick() { mirror(); plan(); chrome(); }
  restore();
  setInterval(tick, 3000);
  document.addEventListener("visibilitychange", tick);
})();
