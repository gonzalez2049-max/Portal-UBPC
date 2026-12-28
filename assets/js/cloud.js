/* ============================================================
   CLOUD — Sincronización con Supabase (opcional)
   Guarda TODO el portal en la nube para que los datos no se pierdan
   aunque el navegador borre el almacenamiento local o se cambie de equipo.
   Usa la API REST y de autenticación de Supabase mediante fetch
   (sin librerías externas). La conexión se configura desde el portal y
   se guarda localmente; nunca queda en el código público.
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const CFG_KEY = "ubpc:cloud";        // { url, anonKey }
  const SESS_KEY = "ubpc:cloud:sess";  // { access_token, refresh_token, uid, email }
  // Tabla que ya existe en el proyecto (una fila por usuario). Se usa la que
  // la usuaria creó al inicio, para no depender de configuración adicional.
  const TABLE = "portal_data";

  let cfg = load(CFG_KEY);
  let sess = load(SESS_KEY);
  let pushTimer = null;
  let statusCb = null;
  let last = { state: "idle", msg: "", at: null };

  function load(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function save(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function configured() { return !!(cfg && cfg.url && cfg.anonKey); }
  function signedIn() { return !!(sess && sess.access_token && sess.uid); }
  function email() { return sess ? sess.email : ""; }
  function status() { return last; }
  function onStatus(cb) { statusCb = cb; }
  function setStatus(state, msg) {
    last = { state, msg: msg || "", at: new Date().toISOString() };
    if (statusCb) try { statusCb(last); } catch (e) {}
    updateBanner(state, msg);
  }
  // Aviso visible cuando la nube NO está guardando (para que no falle en silencio).
  let _bannerTimer = null;
  function updateBanner(state, msg) {
    try {
      if (!document.body) return;
      let el = document.getElementById("cloud-banner");
      if (state === "error") {
        // Pequeño margen: solo avisa si el error persiste unos segundos.
        clearTimeout(_bannerTimer);
        _bannerTimer = setTimeout(function () {
          if (last.state !== "error") return;
          if (!el) {
            el = document.createElement("div");
            el.id = "cloud-banner"; el.className = "cloud-banner no-print";
            document.body.appendChild(el);
          }
          const esc = s => String(s || "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
          const motivo = /401|token|sesi/i.test(msg || "") ? "Tu sesión en la nube expiró: vuelve a iniciar sesión (correo y contraseña)."
            : /fetch|network|networkerror|failed to fetch/i.test(msg || "") ? "Sin conexión con la nube (revisa tu internet o la red del hospital)."
            : (msg ? "Detalle: " + msg : "");
          el.innerHTML = '<span>⚠️ No se está guardando en la nube. Tus cambios están en este equipo, pero no en el respaldo.' +
            (motivo ? ' <span style="opacity:.9;font-weight:400">' + esc(motivo) + '</span>' : '') + '</span>' +
            '<button type="button" id="cloud-banner-retry">Reintentar</button>';
          const rb = document.getElementById("cloud-banner-retry");
          if (rb) rb.onclick = function () { syncNow(); };
        }, 4000);
      } else {
        clearTimeout(_bannerTimer);
        if (el) el.remove();
      }
    } catch (e) {}
  }

  function setConfig(url, anonKey) {
    cfg = { url: String(url || "").trim().replace(/\/+$/, ""), anonKey: String(anonKey || "").trim() };
    save(CFG_KEY, cfg);
  }
  function clearAll() { cfg = null; sess = null; save(CFG_KEY, null); save(SESS_KEY, null); setStatus("idle"); }
  function signOut() { sess = null; save(SESS_KEY, null); setStatus("idle"); }

  async function api(path, opts, useAuth) {
    opts = opts || {};
    const headers = Object.assign({ apikey: cfg.anonKey, "Content-Type": "application/json" }, opts.headers || {});
    if (useAuth && sess && sess.access_token) headers.Authorization = "Bearer " + sess.access_token;
    try {
      return await fetch(cfg.url + path, Object.assign({}, opts, { headers }));
    } catch (e) {
      // "Failed to fetch": el servidor no respondió (sin internet, red que bloquea
      // Supabase o proyecto Supabase pausado por inactividad).
      throw new Error(navigator.onLine === false
        ? "Sin conexión a internet. Revisa tu red y vuelve a intentar."
        : "No se pudo conectar con la nube (Supabase). Si el proyecto está pausado, entra a supabase.com y presiona «Restore project»; también revisa que la red no bloquee el sitio.");
    }
  }

  async function signIn(mail, password) {
    if (!configured()) throw new Error("Falta configurar la conexión (URL y clave).");
    const res = await api("/auth/v1/token?grant_type=password", {
      method: "POST", body: JSON.stringify({ email: mail, password: password })
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error_description || j.msg || j.error || "No se pudo iniciar sesión en la nube.");
    sess = { access_token: j.access_token, refresh_token: j.refresh_token, uid: j.user && j.user.id, email: j.user && j.user.email };
    save(SESS_KEY, sess);
    return sess;
  }

  async function refresh() {
    if (!sess || !sess.refresh_token) return false;
    let res;
    try { res = await api("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: sess.refresh_token }) }); }
    catch (e) { return false; } // sin conexión: NO cerrar sesión, se reintenta luego
    const j = await res.json().catch(() => ({}));
    // Solo se cierra la sesión si el token de refresco es inválido (400/401).
    // Otros errores (500, red) no cierran la sesión para no desconectar sin motivo.
    if (res.status === 400 || res.status === 401) { sess = null; save(SESS_KEY, null); return false; }
    if (!res.ok || !j.access_token) return false;
    sess = { access_token: j.access_token, refresh_token: j.refresh_token, uid: (j.user && j.user.id) || sess.uid, email: (j.user && j.user.email) || sess.email };
    save(SESS_KEY, sess);
    return true;
  }
  // Mantener la conexión viva: renovar el token periódicamente y al volver a la
  // pestaña o recuperar internet, para no tener que iniciar sesión cada día.
  let _keepAliveOn = false;
  function startKeepAlive() {
    if (_keepAliveOn) return; _keepAliveOn = true;
    setInterval(() => { if (configured() && signedIn()) refresh(); checkConnection(); }, 45 * 60 * 1000);
    // Al volver a la pestaña o recuperar internet: renovar token y SUBIR lo local
    // (sin traer y re-renderizar), para NO borrar un formulario que se esté editando.
    const revive = () => { if (configured() && signedIn()) refresh().then(ok => { if (ok !== false) schedulePush(); }).catch(() => {}); checkConnection(); };
    try {
      document.addEventListener("visibilitychange", () => { if (document.hidden) flushOnExit(); else revive(); });
      window.addEventListener("online", revive);
      window.addEventListener("offline", checkConnection);
      window.addEventListener("pagehide", flushOnExit);
      window.addEventListener("beforeunload", flushOnExit);
    } catch (e) {}
    checkConnection();
    setInterval(checkConnection, 60 * 1000);
  }

  /* Aviso PERMANENTE e imposible de ignorar cuando la nube está configurada pero
     NO hay sesión activa: en ese estado los cambios se guardan SOLO en este
     equipo y se perderían si el computador borra los datos del navegador. */
  function checkConnection() {
    try {
      const problema = configured() && !signedIn();
      let el = document.getElementById("cloud-disc-banner");
      if (problema) {
        if (!el) {
          el = document.createElement("div");
          el.id = "cloud-disc-banner"; el.className = "cloud-banner cloud-banner--warn no-print";
          document.body.appendChild(el);
        }
        el.innerHTML = '<span>⛔ <strong>No estás conectada a la nube.</strong> Lo que escribas se guarda SOLO en este computador y puede perderse si el equipo se reinicia o borra el navegador. Conéctate para respaldar tus datos.</span>' +
          '<button type="button" id="cloud-disc-go">Conectarme ahora</button>';
        const b = document.getElementById("cloud-disc-go");
        if (b) b.onclick = function () { location.hash = "#/coord/config"; };
      } else if (el) { el.remove(); }
    } catch (e) {}
  }

  async function remoteGet() {
    const q = "/rest/v1/" + TABLE + "?select=data,updated_at&limit=1";
    let res = await api(q, { method: "GET" }, true);
    if (res.status === 401 && await refresh()) res = await api(q, { method: "GET" }, true);
    if (!res.ok) throw new Error("No se pudo leer la nube (" + res.status + ").");
    const arr = await res.json().catch(() => []);
    return arr && arr[0] ? arr[0] : null;
  }

  async function remoteUpsert(dbObj, keepalive) {
    const body = JSON.stringify({ user_id: sess.uid, data: dbObj, updated_at: new Date().toISOString() });
    const opts = { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body };
    if (keepalive) opts.keepalive = true; // permite terminar el guardado aunque se cierre la pestaña
    let res = await api("/rest/v1/" + TABLE + "?on_conflict=user_id", opts, true);
    if (res.status === 401 && await refresh()) res = await api("/rest/v1/" + TABLE + "?on_conflict=user_id", opts, true);
    if (!res.ok) throw new Error("No se pudo guardar en la nube (" + res.status + ").");
    return true;
  }
  // Intento de guardado "de último segundo" al cerrar/ocultar la pestaña.
  function flushOnExit() {
    if (!configured() || !signedIn()) return;
    try { remoteUpsert(U.store.raw(), true); } catch (e) {}
  }

  // ¿La nube ya tiene datos reales guardados? (evita que un equipo nuevo,
  // recién inicializado con valores por defecto, sobrescriba la nube).
  function remoteHasData(d) {
    return !!(d && Array.isArray(d.usuarios) && d.usuarios.length);
  }

  /* Fusiona dos versiones de la base (local y nube) SIN perder registros.
     Regla: por cada colección, se unen los registros por id y, si el mismo id
     está en ambos lados, gana el de fecha de modificación más reciente. Así,
     si un equipo entró algo el viernes y otro abre el lunes, NADA se borra por
     sobrescritura: la nube termina con la suma de ambos.
     Nota: por diseño, si se elimina un registro en un equipo mientras otro aún
     lo tiene, puede reaparecer; es el precio de no perder datos por accidente. */
  function ts(r) { return Date.parse((r && (r.fechaModificacion || r.fechaCreacion)) || "") || 0; }
  // Une las lápidas (eliminaciones) de ambos lados, quedándose con la más reciente
  // por (colección|id) y descartando las muy antiguas para no crecer sin fin.
  function mergeTombstones(local, remote) {
    const cutoff = Date.now() - 400 * 24 * 3600 * 1000; // ~13 meses
    const map = new Map();
    [...(Array.isArray(local) ? local : []), ...(Array.isArray(remote) ? remote : [])].forEach(d => {
      if (!d || d.id == null) return;
      const key = (d.c || "") + "|" + d.id;
      const t = Date.parse(d.t || "") || 0;
      if (t < cutoff) return;
      const cur = map.get(key);
      if (!cur || t >= (Date.parse(cur.t || "") || 0)) map.set(key, d);
    });
    return [...map.values()];
  }

  function mergeDB(local, remote) {
    if (!remote || typeof remote !== "object") return local;
    if (!local || typeof local !== "object") return remote;
    const cols = (U.store && U.store.collections) || [];
    const out = { __schema: local.__schema || remote.__schema || 1, __updatedAt: new Date().toISOString(), __seq: {} };
    // Contadores de código: se toma el mayor por clave para no repetir códigos.
    const seqKeys = new Set([...Object.keys(local.__seq || {}), ...Object.keys(remote.__seq || {})]);
    seqKeys.forEach(k => out.__seq[k] = Math.max(Number((local.__seq || {})[k]) || 0, Number((remote.__seq || {})[k]) || 0));
    // Lápidas fusionadas: lo eliminado en un equipo no revive al fusionar.
    const tomb = mergeTombstones(local.__deleted, remote.__deleted);
    out.__deleted = tomb;
    const tombAt = new Map();
    tomb.forEach(d => tombAt.set((d.c || "") + "|" + d.id, Date.parse(d.t || "") || 0));
    const localNewer = (Date.parse(local.__updatedAt || "") || 0) >= (Date.parse(remote.__updatedAt || "") || 0);
    cols.forEach(c => {
      const la = Array.isArray(local[c]) ? local[c] : [];
      const ra = Array.isArray(remote[c]) ? remote[c] : [];
      if (c === "config") {
        // Configuración: se une por clave; ante conflicto gana el equipo con base más reciente.
        const map = new Map();
        (localNewer ? ra : la).forEach(r => r && map.set(r.key, r));
        (localNewer ? la : ra).forEach(r => r && map.set(r.key, r));
        out[c] = [...map.values()];
        return;
      }
      const map = new Map();
      la.forEach(r => { if (r && r.id != null) map.set(r.id, r); });
      ra.forEach(r => {
        if (!r || r.id == null) return;
        map.set(r.id, map.has(r.id) ? (ts(r) >= ts(map.get(r.id)) ? r : map.get(r.id)) : r);
      });
      // Descarta lo eliminado, salvo que el registro se haya editado DESPUÉS de la lápida.
      out[c] = [...map.values()].filter(r => {
        const dt = tombAt.get(c + "|" + r.id);
        return dt == null || ts(r) > dt;
      });
      if (c === "actividadReciente") out[c] = out[c].sort((a, b) => (Date.parse(b.fecha || "") || 0) - (Date.parse(a.fecha || "") || 0)).slice(0, 60);
    });
    return out;
  }

  // ¿Lo local es solo la semilla por defecto (sin datos reales del usuario)?
  // (No se cuenta "hitos" porque la semilla ya crea uno de inicio.)
  function localSeedOnly() {
    const s = U.store;
    const cols = ["evaluacionesRNAO", "accionesRNAO", "indicadores", "capacidadOperativa", "planesIntervencion", "protocolosEnf", "documentos",
      "planesNT234", "kanban", "actividades", "reuniones", "acuerdos", "colaboraciones",
      "evidenciaSemana", "agendaEventos", "docsTrabajo", "recursosGuia",
      "participacionChampion", "convocatoriaChampion", "codigosInternos",
      "articulaciones", "reconocimientos", "nt234", "solicitudes", "entrenamientoBPSO", "informesAnuales", "rondasClinicas", "planesOperativos"];
    const hasRecords = cols.some(c => (s.all(c) || []).length > 0);
    const editedProfile = (s.all("usuarios") || []).some(u => u.esPlaceholder === false);
    return !hasRecords && !editedProfile;
  }

  /* Sincronización inicial — REGLA SEGURA (a prueba de varios equipos):
     - Si en este equipo NO hay datos reales (equipo nuevo o borrado), se
       adopta lo que haya en la nube (recuperación total).
     - Si en este equipo SÍ hay datos reales, se FUSIONA con la nube (unión de
       ambos, gana el más reciente por registro) y se guarda el resultado en los
       dos lados. Así nunca se pierde lo que uno u otro equipo haya ingresado. */
  async function initialSync() {
    if (!configured() || !signedIn()) return { skipped: true };
    startKeepAlive();
    setStatus("syncing");
    try {
      // Renueva el token al abrir (si expiró de un día para otro) para reconectar sin re-login.
      if (sess && sess.refresh_token) { try { await refresh(); } catch (e) {} }
      if (!signedIn()) { setStatus("error", "Tu sesión en la nube expiró: vuelve a iniciar sesión."); return { error: "session" }; }
      const remote = await remoteGet();
      const remoteData = remote && remote.data;
      if (localSeedOnly()) {
        if (remoteData && remoteHasData(remoteData)) {
          U.store.loadFromCloud(remoteData);
          setStatus("ok", "Datos cargados desde la nube.");
          return { adopted: true };
        }
        await remoteUpsert(U.store.raw());
        setStatus("ok", "Datos respaldados en la nube.");
        return { pushed: true };
      }
      // Hay datos locales: fusionar con la nube (nunca sobrescribir a ciegas).
      if (remoteData && remoteHasData(remoteData)) {
        const merged = mergeDB(U.store.raw(), remoteData);
        U.store.loadFromCloud(merged);
        await remoteUpsert(merged);
        setStatus("ok", "Datos sincronizados (fusión sin pérdidas).");
        return { adopted: true, merged: true };
      }
      await remoteUpsert(U.store.raw());
      setStatus("ok", "Datos respaldados en la nube.");
      return { pushed: true };
    } catch (e) {
      setStatus("error", e.message);
      return { error: e.message };
    }
  }

  /* Sube a la nube fusionando antes con lo que ya haya allí, para no borrar por
     sobrescritura lo que otro equipo pudo haber guardado en el intertanto. */
  async function pushMerged() {
    let base = U.store.raw();
    try {
      const remote = await remoteGet();
      if (remote && remote.data && remoteHasData(remote.data)) base = mergeDB(base, remote.data);
    } catch (e) { /* si no se puede leer, se sube lo local igualmente */ }
    await remoteUpsert(base);
    return base;
  }

  /* Empujar cambios locales a la nube (con pequeño retardo para agrupar). */
  function schedulePush() {
    if (!configured() || !signedIn()) return;
    clearTimeout(pushTimer);
    setStatus("pending");
    pushTimer = setTimeout(async () => {
      setStatus("syncing");
      try { await pushMerged(); setStatus("ok", "Cambios guardados en la nube."); }
      catch (e) { setStatus("error", e.message); }
    }, 800);
  }

  async function syncNow() {
    if (!configured() || !signedIn()) return { skipped: true };
    setStatus("syncing");
    try {
      // Fusiona con la nube y también refresca lo local con el resultado.
      const merged = await pushMerged();
      // Actualiza los datos locales con la fusión, pero NO re-renderiza aquí:
      // un re-render en segundo plano borraría un formulario que se esté editando.
      // Los cambios traídos se ven al navegar; para forzar refresco usar recargar.
      try { U.store.loadFromCloud(merged); } catch (e) {}
      setStatus("ok", "Sincronizado."); return { ok: true, merged: true };
    }
    catch (e) { setStatus("error", e.message); return { error: e.message }; }
  }

  // Se conecta al guardado local: cada cambio programa una subida.
  U.store.onPersist(schedulePush);

  // Config actual (URL + clave pública, ambos NO secretos) para el "enlace de conexión".
  function getConfig() { return cfg ? { url: cfg.url, anonKey: cfg.anonKey } : null; }

  U.cloud = {
    configured, signedIn, email, status, onStatus,
    setConfig, getConfig, clearAll, signIn, signOut,
    initialSync, syncNow, schedulePush, checkConnection, mergeDB
  };
})();
