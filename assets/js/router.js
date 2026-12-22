/* ============================================================
   ROUTER — Navegación por perfiles (hash routing) + layout
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const el = id => document.getElementById(id);

  function parse() {
    const h = (location.hash || "").replace(/^#\/?/, "");
    const [path, query] = h.split("?");
    const parts = path.split("/").filter(Boolean);
    const params = {};
    (query || "").split("&").forEach(kv => { const [k, v] = kv.split("="); if (k) params[k] = decodeURIComponent(v || ""); });
    return { parts, params, raw: path };
  }

  function go(hash) { location.hash = hash; }

  function render() {
    const { parts } = parse();
    const root = el("app");
    const session = U.auth.current();

    // Ruta de acceso (sin sesión activa o solicitada explícitamente)
    if (!parts.length || parts[0] === "acceso" || !session) {
      U.auth.logout && (parts[0] === "acceso") && U.auth.logout();
      root.innerHTML = U.views.access();
      U.views.accessBind && U.views.accessBind(root);
      window.scrollTo(0, 0);
      return;
    }

    const portal = parts[0]; // "coord" | "ref"
    // Guarda de rol
    if (portal === "coord" && session.rol !== "coordinador") return go("#/ref/inicio");
    if (portal === "ref" && session.rol !== "referente") return go("#/coord/home");

    const config = portal === "coord" ? U.coord : U.ref;
    if (!config) { root.innerHTML = "<p>Portal no disponible.</p>"; return; }

    const viewKey = parts[1] || config.default;
    const view = config.views[viewKey];
    const mainHTML = view ? view(parse().params) : U.ui.empty("Sección en construcción", "Esta sección estará disponible próximamente.", "🛠️");

    const routeKey = portal + "/" + viewKey;
    const binder = () => { if (view && config.binders && config.binders[viewKey]) config.binders[viewKey](el("view-main"), parse().params); };
    const existingMain = el("view-main");
    const canSwap = existingMain && _lastPortal === portal && document.querySelector(".app");

    if (canSwap && routeKey !== _lastRoute) {
      // Cambio de módulo dentro del mismo perfil: solo se actualiza el contenido
      // (el sidebar y el encabezado permanecen), con transición de entrada elegante.
      updateActiveNav(portal, viewKey);
      updateBell(rolFor(portal));
      updateNavBadges(config, portal);
      const m = existingMain;
      if (_enterTimer) { clearTimeout(_enterTimer); _enterTimer = null; }
      m.classList.remove("view-enter");
      void m.offsetWidth;                 // reinicia la animación
      m.innerHTML = mainHTML;
      m.setAttribute("data-mod", viewKey);
      m.classList.add("view-enter");
      binder();
      window.scrollTo({ top: 0, behavior: "smooth" });
      _enterTimer = setTimeout(() => m.classList.remove("view-enter"), 720);
    } else {
      // Primera carga o cambio de perfil: se construye el layout completo.
      root.innerHTML = layout(portal, config, viewKey, session, mainHTML);
      bindLayout(portal, config, session);
      { const m = el("view-main"); if (m) m.setAttribute("data-mod", viewKey); }
      if (routeKey !== _lastRoute) { const m = el("view-main"); if (m) m.classList.add("view-enter"); }
      binder();
      window.scrollTo(0, 0);
    }
    _lastRoute = routeKey;
    _lastPortal = portal;
  }
  let _lastRoute = null, _lastPortal = null, _enterTimer = null;
  function rolFor(portal) { return portal === "coord" ? "coordinador" : "referente"; }
  function updateActiveNav(portal, viewKey) {
    document.querySelectorAll(".nav-item").forEach(a => a.classList.remove("active"));
    // Vistas que viven dentro de otro módulo del menú (ej.: Informe Anual → Reportes).
    if (viewKey === "informeAnual") viewKey = "reportes";
    const active = document.querySelector('.nav-item[href="#/' + portal + '/' + viewKey + '"]');
    if (active) active.classList.add("active");
  }
  function updateBell(rol) {
    const b = el("bellBtn"); if (!b) return;
    const n = U.notif.badgeCount(rol);
    let c = b.querySelector(".bell__count");
    if (n && !c) { c = document.createElement("span"); c.className = "bell__count"; b.appendChild(c); }
    if (c) { if (n) c.textContent = n; else c.remove(); }
    b.classList.toggle("bell--ring", !!n);
    // Sonido (zumbido) cuando aumentan los avisos respecto al último visto
    try {
      const key = "ubpc:bellSeen:" + rol;
      const prev = parseInt(sessionStorage.getItem(key) || "-1", 10);
      if (prev >= 0 && n > prev) { U.notif.beep(); b.classList.add("bell--pulse"); setTimeout(() => b.classList.remove("bell--pulse"), 1200); }
      sessionStorage.setItem(key, String(n));
    } catch (e) {}
  }
  function updateNavBadges(config, portal) {
    (config.nav || []).forEach(group => (group.items || []).forEach(it => {
      if (!it.badgeFn) return;
      const link = document.querySelector('.nav-item[href="#/' + portal + '/' + it.key + '"]');
      if (!link) return;
      const n = it.badgeFn();
      let badge = link.querySelector(".nav-item__badge");
      if (n && !badge) { badge = document.createElement("span"); badge.className = "nav-item__badge"; link.appendChild(badge); }
      if (badge) { if (n) badge.textContent = n; else badge.remove(); }
    }));
  }

  /* ---------- Layout del portal ---------- */
  function layout(portal, config, activeKey, user, mainHTML) {
    const ui = U.ui;
    const rol = portal === "coord" ? "coordinador" : "referente";
    const unread = U.notif.badgeCount(rol);
    const sideClass = portal === "ref" ? "app__side ref" : "app__side";

    const nav = config.nav.map(group => `
      <div class="nav-group">
        ${group.label ? `<div class="nav-group__label">${ui.esc(group.label)}</div>` : ""}
        ${group.items.map(it => {
          const badge = it.badgeFn ? it.badgeFn() : 0;
          return `<a class="nav-item ${it.key === (activeKey === "informeAnual" ? "reportes" : activeKey) ? "active" : ""}" href="#/${portal}/${it.key}">
            <span class="nav-item__ico">${it.ico}</span><span>${ui.esc(it.label)}</span>
            ${badge ? `<span class="nav-item__badge">${badge}</span>` : ""}
          </a>`;
        }).join("")}
      </div>`).join("");

    let pinned = false; try { pinned = localStorage.getItem("ubpc:sidePinned") === "1"; } catch (e) {}
    return `
    <div class="app${pinned ? " side-pinned" : ""}">
      <header class="app__header no-print">
        <button class="btn-icon menu-toggle" id="menuToggle" aria-label="Menú">☰</button>
        <div class="brand-mini">
          <div class="brand-mini__logo"><img src="assets/img/huap-logo.png" alt="Hospital de Urgencia Asistencia Pública"></div>
          <div class="brand-mini__txt">
            <strong>Portal de Gestión Operativa</strong>
            <span>Unidad de Buenas Prácticas Clínicas</span>
          </div>
        </div>
        <div class="header__spacer"></div>
        ${U.cloud && U.cloud.configured() ? `<button class="cloud-chip" id="cloudChip" title="Estado de la sincronización con la nube" style="display:inline-flex;align-items:center;gap:.35rem;border:1px solid var(--border);background:var(--surface);border-radius:999px;padding:.25rem .6rem;font-size:12px;font-weight:600;cursor:default">☁️ <span id="cloudChipTxt">Nube</span></button>` : ""}
        ${portal === "coord" ? `<button class="btn-icon" id="searchBtn" title="Buscar en el portal (Ctrl+K)" aria-label="Buscar en el portal">🔎</button>` : ""}
        <button class="theme-switch" id="themeToggle" role="switch" aria-checked="false" title="Cambiar modo claro / oscuro" aria-label="Cambiar modo claro u oscuro">
          <span class="theme-switch__ico theme-switch__ico--sun" aria-hidden="true">☀️</span>
          <span class="theme-switch__ico theme-switch__ico--moon" aria-hidden="true">🌙</span>
          <span class="theme-switch__knob" aria-hidden="true">
            <span class="ts-day">☀️</span><span class="ts-night">🌙</span>
          </span>
        </button>
        <div class="bell">
          <button class="btn-icon${unread ? " bell--ring" : ""}" id="bellBtn" aria-label="Notificaciones">🔔${unread ? `<span class="bell__count">${unread}</span>` : ""}</button>
        </div>
        <div class="header__user">
          <div class="avatar">${user.foto ? `<img src="${ui.esc(user.foto)}" alt="">` : ui.initials(user.nombre)}</div>
          <div class="header__user-txt">
            <strong>${ui.esc(user.nombre)}</strong>
            <span>${ui.esc(user.cargo)}</span>
          </div>
        </div>
        <button class="btn btn--ghost btn--sm" id="logoutBtn" title="Cambiar de perfil">Salir</button>
      </header>
      <aside class="${sideClass}" id="sidebar">
        <button class="side-pin no-print" id="sidePin" title="Fijar / recoger menú" aria-label="Fijar menú" aria-pressed="${pinned}">
          <span class="side-pin__ico">📌</span></button>
        <div class="side-nav">${nav}</div>
        <div class="side-foot">
          <span class="side-foot__band" aria-hidden="true"></span>
          <div class="side-foot__slogan">Seguridad · Evidencia · Cuidado</div>
        </div>
      </aside>
      <div class="side-overlay no-print" id="sideOverlay" aria-hidden="true"></div>
      <main class="app__main" id="view-main">${mainHTML}</main>
    </div>`;
  }

  function bindLayout(portal, config, user) {
    const rol = portal === "coord" ? "coordinador" : "referente";
    const logout = el("logoutBtn");
    if (logout) logout.onclick = () => { U.auth.logout(); go("#/acceso"); };
    // Indicador de estado de la nube (Conectado / Sincronizando / Sin conexión)
    const chip = el("cloudChip");
    if (chip && U.cloud) {
      const txt = el("cloudChipTxt");
      const paint = (st) => {
        st = st || (U.cloud.status && U.cloud.status()) || { state: "idle" };
        const map = {
          ok: { t: "Conectado", c: "var(--verde)", b: "#12b5a51a", i: "☁️" },
          syncing: { t: "Sincronizando…", c: "var(--naranjo)", b: "#e0912f1a", i: "🔄" },
          pending: { t: "Guardando…", c: "var(--naranjo)", b: "#e0912f1a", i: "🔄" },
          error: { t: "Sin conexión", c: "var(--danger)", b: "#e0526f1a", i: "⚠️" },
          idle: { t: U.cloud.signedIn && U.cloud.signedIn() ? "Conectado" : "Sin sesión", c: "var(--text-muted)", b: "var(--surface)", i: "☁️" }
        };
        const m = map[st.state] || map.idle;
        if (txt) txt.textContent = m.t;
        chip.firstChild.textContent = m.i + " ";
        chip.style.color = m.c; chip.style.background = m.b; chip.style.borderColor = m.c + "55";
        chip.style.cursor = st.state === "error" ? "pointer" : "default";
        chip.title = st.state === "error" ? "Sin conexión con la nube · toca para reintentar" : (st.msg || "Estado de la sincronización con la nube");
      };
      chip.onclick = () => { if ((U.cloud.status() || {}).state === "error" && U.cloud.syncNow) U.cloud.syncNow(); };
      U.cloud.onStatus && U.cloud.onStatus(paint);
      paint();
    }
    const toggle = el("menuToggle");
    const closeSide = () => { el("sidebar").classList.remove("open"); const o = el("sideOverlay"); if (o) o.classList.remove("show"); };
    if (toggle) toggle.onclick = () => {
      const open = el("sidebar").classList.toggle("open");
      const o = el("sideOverlay"); if (o) o.classList.toggle("show", open);
    };
    const overlay = el("sideOverlay");
    if (overlay) overlay.onclick = closeSide;
    // Cerrar sidebar al navegar en móvil
    document.querySelectorAll(".nav-item").forEach(a => a.addEventListener("click", closeSide));

    // Fijar / recoger el rail lateral (escritorio)
    const pin = el("sidePin");
    if (pin) {
      const app = document.querySelector(".app");
      const setPin = (on) => { if (app) app.classList.toggle("side-pinned", on);
        pin.classList.toggle("active", on); pin.setAttribute("aria-pressed", on ? "true" : "false"); };
      let cur = false; try { cur = localStorage.getItem("ubpc:sidePinned") === "1"; } catch (e) {}
      setPin(cur);
      pin.onclick = () => { cur = !cur; setPin(cur); try { localStorage.setItem("ubpc:sidePinned", cur ? "1" : "0"); } catch (e) {} };
    }

    const searchBtn = el("searchBtn");
    if (searchBtn) searchBtn.onclick = () => U.gsearch && U.gsearch.open();

    const bell = el("bellBtn");
    if (bell) bell.onclick = e => { e.stopPropagation(); toggleNotifPanel(rol); };

    const tt = el("themeToggle");
    if (tt) {
      tt.setAttribute("aria-checked", document.body.classList.contains("night") ? "true" : "false");
      tt.onclick = () => {
        const night = document.body.classList.toggle("night");
        try { localStorage.setItem("ubpc:theme", night ? "night" : "day"); } catch (e) {}
        tt.setAttribute("aria-checked", night ? "true" : "false");
      };
    }
  }

  /* ---------- Panel de notificaciones ---------- */
  function toggleNotifPanel(rol) {
    const ui = U.ui;
    let existing = document.querySelector(".notif-panel");
    if (existing) { existing.remove(); return; }
    const attention = U.notif.attention(rol);
    const list = U.notif.forRole(rol);
    const panel = document.createElement("div");
    panel.className = "notif-panel";
    const attItem = n => {
      const cl = n.prioridad === "alta" ? "notif-item--alta" : "";
      const badge = n.prioridad === "alta" ? "<strong style='color:#c62f3b'>Vencido</strong>" : (n.prioridad === "media" ? "<strong style='color:#e0912f'>Hoy</strong>" : "Próximo");
      return `<div class="notif-item notif-item--unread ${cl}" data-nid="${n.id}" data-ref="${ui.esc(n.ref)}">
        <span class="notif-item__dot"></span>
        <div><div class="notif-item__title">${ui.esc(n.titulo)}</div>
          <div class="notif-item__meta">${ui.esc(n.modulo)} · ${badge}</div></div></div>`;
    };
    panel.innerHTML = `
      <div class="notif-panel__head">
        <strong>Notificaciones</strong>
        <div class="flex" style="gap:.3rem">
          <button class="btn btn--ghost btn--sm" data-sound title="Sonido de notificaciones">${U.notif.soundOn() ? "🔔 Sonido" : "🔕 Silencio"}</button>
          <button class="btn btn--ghost btn--sm" data-readall>Marcar todas como leídas</button>
        </div>
      </div>
      <div class="notif-list">
        ${attention.length ? `<div class="notif-sec">⚠️ Requiere atención (${attention.length})</div>` + attention.slice(0, 30).map(attItem).join("") : ""}
        ${list.length ? `<div class="notif-sec">🔔 Otras notificaciones</div>` + list.slice(0, 40).map(n => `
          <div class="notif-item ${n.leida ? "" : "notif-item--unread"} ${n.prioridad === "alta" ? "notif-item--alta" : ""}" data-nid="${n.id}" ${n.ref ? `data-ref="${ui.esc(n.ref)}"` : ""}>
            <span class="notif-item__dot"></span>
            <div>
              <div class="notif-item__title">${ui.esc(n.titulo)}</div>
              <div class="notif-item__meta">${ui.esc(n.modulo || "")} · ${ui.fechaHoraCL(n.fecha)} ${n.prioridad === "alta" ? "· <strong style='color:#c62f3b'>Prioritaria</strong>" : ""}</div>
            </div>
          </div>`).join("") : ""}
        ${!attention.length && !list.length ? `<div style="padding:1.4rem 1rem">${ui.empty("Todo al día. No hay avisos.", "", "✅")}</div>` : ""}
      </div>`;
    const bell = document.querySelector(".bell");
    bell.appendChild(panel);
    panel.querySelector("[data-readall]").onclick = () => { U.notif.markAllRead(rol); panel.remove(); render(); };
    const soundBtn = panel.querySelector("[data-sound]");
    if (soundBtn) soundBtn.onclick = e => {
      e.stopPropagation();
      const on = !U.notif.soundOn();
      U.notif.setSound(on);
      soundBtn.textContent = on ? "🔔 Sonido" : "🔕 Silencio";
      if (on) U.notif.beep(true);  // prueba el sonido al activarlo
      U.ui.toast(on ? "Sonido de notificaciones activado" : "Notificaciones en silencio", "ok");
    };
    panel.querySelectorAll(".notif-item").forEach(item => {
      item.onclick = () => {
        U.notif.markRead(item.dataset.nid);
        const ref = item.dataset.ref;
        panel.remove();
        if (ref) go(ref); else render();
      };
    });
    setTimeout(() => document.addEventListener("click", function close(ev) {
      if (!panel.contains(ev.target)) { panel.remove(); document.removeEventListener("click", close); }
    }), 0);
  }

  window.UBPC.router = { render, go, parse };
})();
