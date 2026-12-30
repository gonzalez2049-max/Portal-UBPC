/* ============================================================
   PORTAL COORDINADOR/A UBPC — Navegación y Home
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui;

  /* ---------- Navegación ---------- */
  const NAV = [
    { label: "Principal", items: [
      { key: "home", label: "Inicio", ico: "🏠" },
      { key: "guia", label: "Agenda Coordinador", ico: "📅" }
    ]},
    { label: "Módulos de gestión", items: [
      { key: "m1", label: "Apoyo y Mejora Continua", ico: "🤝" },
      { key: "m2", label: "Gestión Documental", ico: "📄" },
      { key: "m3", label: "Programa RNAO / BPSO", ico: "🧭" },
      { key: "m4", label: "Fortalecimiento BP", ico: "💪" },
      { key: "indicadores", label: "Indicadores UBPC", ico: "📏" }
    ]},
    { label: "Administración", items: [
      { key: "enlace", label: "Enlace con el Referente", ico: "🔗",
        badgeFn: () => S().all("solicitudes").filter(x => x.direccion === "ref-a-coord" && !/cerrad/i.test(x.estado || "")).length },
      { key: "reportes", label: "Reportes", ico: "📑" },
      { key: "usuarios", label: "Usuarios y perfiles", ico: "👥" },
      { key: "config", label: "Configuración", ico: "⚙️" }
    ]}
  ];

  /* ---------- Cálculo de indicadores (siempre con contexto) ---------- */
  function stats() {
    const s = S();
    const evals = s.all("evaluacionesRNAO");
    const cumplimientos = evals.map(e => globalCumplimiento(e)).filter(v => v != null);
    const global = cumplimientos.length ? Math.round(cumplimientos.reduce((a, b) => a + b, 0) / cumplimientos.length) : null;

    const acciones = s.all("accionesRNAO");
    const planes = s.all("planesNT234");
    const kanban = s.all("kanban");
    const hoy = new Date();

    const vencidas = [].concat(
      acciones.filter(a => a.estado !== "Completado" && venc(a.fechaComprometida)),
      kanban.filter(k => k.columna !== "Completado" && venc(k.fechaLimite))
    ).length;

    const solPend = s.all("solicitudes").filter(x =>
      x.estadoReferente && x.estadoReferente !== "Cerrada por coordinación").length;
    // Solicitudes ENVIADAS por el Referente que esperan la respuesta del Coordinador.
    const solDelRef = s.all("solicitudes").filter(x =>
      x.direccion === "ref-a-coord" && !/cerrad/i.test(x.estado || "")).length;

    const alertas = [];
    if (solDelRef) alertas.push(`${solDelRef} solicitud(es) del Referente por responder`);
    if (solPend) alertas.push(`${solPend} solicitud(es) técnica(s) en gestión`);
    if (vencidas) alertas.push(`${vencidas} tarea(s)/acción(es) vencida(s)`);
    const critNoMeta = evals.reduce((n, e) => n + indicadoresBajoMeta(e).length, 0);
    if (critNoMeta) alertas.push(`${critNoMeta} indicador(es) bajo la meta`);

    return {
      global, metaInst: metaInstitucional(),
      guiasActivas: s.all("guiasBPSO").filter(g => g.estado === "Activa").length,
      procesosActivos: s.all("apoyoMejora").filter(a => (a.estado || "").toLowerCase() !== "finalizado").length,
      docPendientes: s.all("documentos").filter(d => /revisi|borrador|enviado/i.test(d.estado || "")).length,
      personasCapacitadas: s.all("actividades").reduce((n, a) => n + (parseInt(a.personasCapacitadas) || 0), 0),
      cobertura: coberturaUnidades(),
      vencidas, solPend, solDelRef, alertas,
      proxEval: proximaEvaluacion(evals)
    };
  }
  function venc(fecha) { if (!fecha) return false; return new Date(fecha) < new Date().setHours(0,0,0,0); }
  function coberturaUnidades() {
    const set = new Set();
    S().all("apoyoMejora").forEach(a => a.unidad && set.add(a.unidad));
    S().all("actividades").forEach(a => a.unidadResp && set.add(a.unidadResp));
    S().all("evaluacionesRNAO").forEach(e => e.unidad && e.unidad !== "Todas las unidades" && set.add(e.unidad));
    return set.size;
  }
  /* Próximas evaluaciones: reúne lo que hay que medir, indicando de dónde sale cada fecha.
     - Programa RNAO: "Próxima medición" de cada evaluación de guía (y las ya vencidas).
     - NT 234: medición mensual pendiente del mes en curso.
     - Monitoreo del Referente: "Próxima evaluación / auditoría". */
  function proximasEvaluaciones() {
    const s = S(), hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const out = [];
    // RNAO: la última evaluación de cada guía+unidad manda
    const ult = {};
    s.all("evaluacionesRNAO").forEach(e => { const k = (e.guia || "") + "|" + (e.unidad || ""); const f = new Date(e.fecha || e.fechaCreacion || 0);
      if (!ult[k] || f > ult[k]._f) ult[k] = Object.assign({ _f: f }, e); });
    Object.values(ult).forEach(e => { if (!e.proximaMedicion) return; const d = new Date(e.proximaMedicion);
      out.push({ d, venc: d < hoy, t: "Evaluación RNAO · " + (e.guia || "guía"), sub: e.unidad || "Institucional", org: "Programa RNAO", ruta: "#/coord/m3?tab=evaluaciones" }); });
    // NT 234: ¿falta la medición del mes?
    const ym = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0");
    const nt = s.all("nt234");
    if (nt.length && !nt.some(m => m.periodo === ym)) {
      const fin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
      out.push({ d: fin, venc: false, t: "Medición mensual NT 234", sub: "Mes en curso sin registros", org: "NT 234", ruta: "#/coord/m1?tab=nt234&sub=seguimiento" });
    }
    // Monitoreo del Referente
    s.all("monitoreoRef").forEach(r => { if (!r.proximaFecha) return; const d = new Date(r.proximaFecha); if (d < hoy) return;
      out.push({ d, venc: false, t: (r.tipoRegistro || "Evaluación") + (r.guia ? " · " + r.guia : ""), sub: r.unidad || "", org: "Monitoreo Referente", ruta: "#/coord/enlace" }); });
    // Primero las vencidas, luego las más cercanas
    return out.sort((a, b) => (b.venc - a.venc) || (a.d - b.d));
  }
  function proximasHTML(u) {
    const l = proximasEvaluaciones(), top = l.slice(0, 3);
    return `<div class="card hh-prox">
      <span class="hh-lbl">Próximas evaluaciones${l.length ? " · " + l.length : ""}</span>
      ${top.length ? `<div class="hh-prox__list">${top.map(x => `<a class="hh-prox__it${x.venc ? " is-venc" : ""}" href="${x.ruta}" title="Abrir ${u.esc(x.org)}">
          <span class="hh-prox__d">${x.venc ? "⚠️ Vencida " : ""}${u.fechaCL(x.d)}</span>
          <span class="hh-prox__t">${u.esc(x.t)}${x.sub ? ` <span class="muted">· ${u.esc(x.sub)}</span>` : ""}</span>
          <span class="hh-prox__o">${u.esc(x.org)}</span></a>`).join("")}</div>`
        : `<div class="hh-prox__sub">Sin evaluaciones programadas.<br><span style="font-size:11.5px">Se programan con la «Próxima medición» en <a href="#/coord/m3?tab=evaluaciones">Programa RNAO → Evaluación de la guía</a>.</span></div>`}
    </div>`;
  }
  function proximaEvaluacion(evals) {
    const fut = evals.filter(e => e.proximaMedicion && new Date(e.proximaMedicion) >= new Date())
      .sort((a, b) => new Date(a.proximaMedicion) - new Date(b.proximaMedicion));
    return fut[0] || null;
  }

  // Cumplimiento global oficial: si hay resultado oficial informado, se usa; no se promedian %.
  // Motor único (U.calc.rnao): 1 decimal, cumplen / denominador cuando existen.
  function globalCumplimiento(e) { return U.calc.rnao.global(e); }
  function pctIndicador(ind) { return U.calc.rnao.indPct(ind); }
  function indicadoresBajoMeta(e) {
    const meta = Number(e.meta) || 90;
    return (e.indicadores || []).map(i => ({ nombre: i.nombre, pct: pctIndicador(i) }))
      .filter(i => i.pct != null && i.pct < meta);
  }
  // Meta institucional: valor único configurado por el Coordinador. Si no se ha
  // configurado, se infiere de las evaluaciones (la más usada) y por defecto 90.
  function metaInstitucional() {
    const cfg = Number(S().getConfig("metaInstitucional", ""));
    if (cfg > 0) return cfg;
    const metas = S().all("evaluacionesRNAO").map(e => Number(e.meta) || 90).filter(m => m > 0);
    if (!metas.length) return 90;
    const f = {}; metas.forEach(m => f[m] = (f[m] || 0) + 1);
    return Number(Object.keys(f).sort((a, b) => f[b] - f[a] || b - a)[0]);
  }
  U.coordStats = { stats, globalCumplimiento, pctIndicador, indicadoresBajoMeta, metaInstitucional };

  // Cumplimiento promedio por guía BPSO (para el bloom del Home)
  function cumplPorGuia() {
    const evals = S().all("evaluacionesRNAO");
    return U.data.CAT.guiasArea.map(g => {
      const vals = evals.filter(e => e.guia === g).map(globalCumplimiento).filter(v => v != null);
      return { label: g, pct: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0, hasData: vals.length > 0 };
    });
  }

  /* ---------- KPI helper ---------- */
  // Con `href` la tarjeta es accionable: se vuelve un enlace al módulo donde se
  // actúa, con una pista "Ir →".
  function kpi(label, value, sub, kind, icon, href) {
    const cls = `card kpi ${kind ? "kpi--" + kind : ""}${href ? " kpi--link" : ""}`;
    const inner = `<div class="kpi__top">
        <div class="kpi__label">${ui().esc(label)}</div>
        ${icon ? `<span class="kpi__ico kpi__ico--${kind || "info"}">${icon}</span>` : ""}
      </div>
      <div class="kpi__value">${value}</div>
      <div class="kpi__sub">${ui().esc(sub)}</div>
      ${href ? `<div class="kpi__go">Ir →</div>` : ""}`;
    return href ? `<a class="${cls}" href="${href}">${inner}</a>` : `<div class="${cls}">${inner}</div>`;
  }

  /* ---------- Panel "Requiere tu atención" (acciones pendientes) ---------- */
  function focusPanel() {
    const u = ui(), s = S();
    const docs = s.all("docsTrabajo");
    const borradores = docs.filter(d => !d.estado || d.estado === "borrador").length;
    const aprobados = docs.filter(d => d.estado === "aprobado").length;
    const st2 = stats();

    // Próximos eventos (7 días), excluyendo plazos ya cumplidos
    let prox7 = 0;
    if (U.agenda && U.agenda.buildEvents) {
      const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
      const lim = new Date(hoy); lim.setDate(lim.getDate() + 7);
      prox7 = U.agenda.buildEvents().filter(e => !e.done && e.d >= hoy && e.d <= lim).length;
    }

    // Solicitudes del Referente: bloque destacado y aparte (no se mezclan con el resto).
    const refBlock = st2.solDelRef ? `
      <a class="focus-ref" href="#/coord/enlace?tab=solicitudes&focus=solicitudes">
        <span class="focus-ref__ico">📨</span>
        <span class="focus-ref__n">${st2.solDelRef}</span>
        <span class="focus-ref__body">
          <span class="focus-ref__eb">🧑‍⚕️ Del Referente Técnico · Prioritario</span>
          <strong class="focus-ref__txt">solicitud(es) por responder</strong>
        </span>
        <span class="focus-ref__cta">Responder →</span>
      </a>` : "";

    const items = [];
    if (borradores) items.push({ ico: "✏️", n: borradores, txt: `documento(s) en borrador por revisar y aprobar`, href: "#/coord/m2?tab=docs&focus=borradores", cta: "Revisar", kind: "info" });
    if (aprobados) items.push({ ico: "✔️", n: aprobados, txt: `documento(s) aprobado(s) por finalizar y codificar`, href: "#/coord/m2?tab=docs&focus=aprobados", cta: "Finalizar", kind: "info" });
    if (st2.vencidas) items.push({ ico: "⏱️", n: st2.vencidas, txt: `tarea(s) o acción(es) vencida(s)`, href: "#/coord/guia?tab=agenda&focus=vencidos", cta: "Revisar", kind: "danger" });
    if (st2.solPend) items.push({ ico: "🤝", n: st2.solPend, txt: `solicitud(es) técnica(s) en gestión`, href: "#/coord/enlace?tab=solicitudes&focus=solicitudes", cta: "Ver", kind: "info" });
    if (prox7) items.push({ ico: "🗓️", n: prox7, txt: `evento(s) programado(s) en los próximos 7 días`, href: "#/coord/guia?tab=agenda", cta: "Ver agenda", kind: "info" });

    // Chip NT 234 (informativo, siempre visible si hay datos)
    let ntChip = "";
    if (U.ntUtil && U.ntUtil.institNT) {
      const nt = U.ntUtil.institNT();
      if (nt.pct != null) {
        ntChip = `<a class="focus-nt focus-nt--${nt.estado.badge}" href="#/coord/m1?tab=nt234">
          <span class="focus-nt__lbl">NT 234 institucional</span>
          <span class="focus-nt__pct">${nt.pct}%</span>
          <span class="focus-nt__st">${u.esc(nt.estado.label)}</span></a>`;
      }
    }

    const total = items.reduce((a, i) => a + i.n, 0) + (st2.solDelRef || 0);
    const head = `<div class="focus-panel__head">
        <div><span class="focus-panel__eb">Requiere tu atención</span>
          <h2 class="focus-panel__title">Próximos pasos</h2></div>
        <span class="focus-panel__count ${total ? "" : "is-ok"}">${total ? total + " pendiente" + (total > 1 ? "s" : "") : "Todo al día ✨"}</span>
      </div>`;

    const listHTML = items.length
      ? `<div class="focus-list">${items.map(i => `
          <a class="focus-item focus-item--${i.kind}" href="${i.href}">
            <span class="focus-item__ico">${i.ico}</span>
            <span class="focus-item__n">${i.n}</span>
            <span class="focus-item__txt">${u.esc(i.txt)}</span>
            <span class="focus-item__cta">${i.cta} →</span>
          </a>`).join("")}</div>`
      : "";
    const otrosLbl = (refBlock && items.length) ? `<div class="focus-sep">Otras actividades</div>` : "";
    const body = (refBlock || items.length)
      ? `${refBlock}${otrosLbl}${listHTML}`
      : `<div class="focus-empty"><span class="focus-empty__ic">🎉</span>
          <div><strong>No hay acciones pendientes.</strong>
          <div class="kpi__sub">Documentos, tareas, solicitudes y eventos están al día.</div></div></div>`;

    return `<section class="focus-panel card">${head}${body}${ntChip}</section>`;
  }

  /* ---------- TABLERO POR PILARES: qué hacer primero en cada pilar ----------
     Cada tarjeta resume su pilar con datos reales del portal, se pinta según su
     estado (rojo = actuar ya, ámbar = atender, verde = al día) y propone la
     primera acción con enlace directo. Las tarjetas se ordenan por prioridad. */
  function pilaresBoard() {
    const u = ui(), s = S(), hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const dmy = d => d ? new Date(d) : null, vence = d => d && dmy(d) < hoy;
    const sev = { danger: 3, warn: 2, info: 1, ok: 0 };
    const pil = [];
    const mk = (n, ic, t, ruta, c, items) => {
      const its = items.filter(Boolean);
      const peor = its.reduce((m, i) => Math.max(m, sev[i.k] || 0), 0);
      const k = peor >= 3 ? "danger" : peor >= 2 ? "warn" : "ok";
      const accion = its.filter(i => i.a && (sev[i.k] || 0) >= 2).sort((a, b) => (sev[b.k] || 0) - (sev[a.k] || 0))[0];
      pil.push({ n, ic, t, ruta, c, its, k, peor, accion });
    };
    // Pilar 1 · Apoyo y Mejora Continua (NT 234, LPP, Rondas, procesos)
    const NT = U.ntUtil || {}, nt = NT.institNT ? NT.institNT() : { pct: null };
    const meds = s.all("nt234"), uns = [...new Set(meds.map(m => m.unidad).filter(Boolean))];
    // Motor único: última medición de cada unidad, rojo = bajo meta − 10
    const ntR = U.calc.nt.resultado({}), ntMeta = U.calc.nt.meta();
    const bajo = ntR.porUnidad.filter(x => x.ultima && x.ultima.pct < ntMeta - 10).map(x => ({ un: x.unidad, g: x.ultima.pct }));
    const planesNT = s.all("planesNT234").filter(p => !/entreg|complet|cerr/i.test(p.estado || ""));
    const planesNTv = planesNT.filter(p => vence(p.plazo));
    const compR = U.rondas && U.rondas.compromisos ? U.rondas.compromisos() : [];
    const hoyS = hoy.toISOString().slice(0, 10);
    const progC = c => U.rondas && U.rondas.progDe ? U.rondas.progDe(c.ronda) : "NT 234";
    const compVAll = compR.filter(c => c.estado !== "Cerrado" && c.fechaSeg && c.fechaSeg < hoyS);
    const compV = compVAll.filter(c => progC(c) === "NT 234"), compVB = compVAll.filter(c => progC(c) === "BPSO");
    const ym = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0");
    mk(1, "🤝", "Apoyo y Mejora Continua", "#/coord/m1?tab=nt234", "#0f8f83", [
      { l: "NT 234 institucional" + (nt.periodoLabel ? " · última medición (" + nt.periodoLabel + ")" : ""), v: nt.pct != null ? String(nt.pct).replace(".", ",") + "%" : "—", k: nt.pct == null ? "info" : ({ verde: "ok", amarillo: "warn", rojo: "danger" })[nt.estado.k] || "info", a: "Revisar el Mapa de Alertas NT 234", r: "#/coord/m1?tab=nt234" },
      { l: "Unidades en intervención (<" + (ntMeta - 10) + "%)", v: bajo.length, k: bajo.length ? "danger" : "ok", a: "Apoyar a " + bajo.map(x => x.un).slice(0, 2).join(", "), r: "#/coord/m1?tab=nt234" },
      { l: "Planes de mejora NT 234 vencidos", v: planesNTv.length + " / " + planesNT.length, k: planesNTv.length ? "danger" : "ok", a: "Actualizar planes de mejora vencidos", r: "#/coord/m1?tab=nt234" },
      (() => { const v = s.all("planesOperativos").filter(x => x.programa === "NT 234").reduce((n, x) => n + (x.acciones || []).filter(a => a.estado !== "Completado" && a.plazo && a.plazo < hoyS).length, 0);
        return { l: "Acciones de planes operativos NT 234 vencidas", v, k: v ? "warn" : "ok", a: "Actualizar planes operativos NT 234", r: "#/coord/m1?tab=nt234&sub=operativos" }; })(),
      { l: "Compromisos de rondas NT 234 vencidos", v: compV.length, k: compV.length ? "warn" : "ok", a: "Dar seguimiento a compromisos de rondas", r: "#/coord/m1?tab=nt234&sub=rondas" },
      meds.length && !meds.some(m => m.periodo === ym) ? { l: "Medición NT 234 del mes", v: "Pendiente", k: "warn", a: "Registrar la medición NT 234 del mes", r: "#/coord/m1?tab=nt234&sub=seguimiento" } : null
    ]);
    // Pilar 2 · Gestión Documental
    const docs = s.all("docsTrabajo"), borr = docs.filter(d => !d.estado || d.estado === "borrador").length, apr = docs.filter(d => d.estado === "aprobado").length;
    const prot = s.all("protocolosEnf").map(r => U.protocolos && U.protocolos.revisionInfo ? U.protocolos.revisionInfo(r) : null).filter(Boolean);
    const protV = prot.filter(x => x.vencido).length, protP = prot.filter(x => x.porVencer).length;
    const acu = s.all("acuerdos").filter(a => !/cumpl|cerr|complet/i.test(a.estado || ""));
    const acuV = acu.filter(a => vence(a.plazo)).length;
    mk(2, "📄", "Gestión Documental", "#/coord/m2", "#176ac0", [
      { l: "Protocolos vencidos", v: protV, k: protV ? "danger" : "ok", a: "Actualizar protocolos vencidos", r: "#/coord/m2?tab=protocolos" },
      { l: "Protocolos por vencer (90 días)", v: protP, k: protP ? "warn" : "ok", a: "Programar revisión de protocolos", r: "#/coord/m2?tab=protocolos" },
      { l: "Documentos en borrador / por finalizar", v: borr + " / " + apr, k: apr ? "warn" : borr ? "info" : "ok", a: "Finalizar y codificar documentos aprobados", r: "#/coord/m2?tab=docs" },
      { l: "Acuerdos vencidos", v: acuV + " / " + acu.length, k: acuV ? "warn" : "ok", a: "Cerrar acuerdos de reuniones vencidos", r: "#/coord/m2?tab=reuniones" }
    ]);
    // Pilar 3 · Programa RNAO / BPSO
    const st = stats(), guias = cumplPorGuia().filter(g => g.hasData), gBajo = guias.filter(g => g.pct < st.metaInst);
    const evVenc = proximasEvaluaciones().filter(x => x.venc && x.org === "Programa RNAO").length;
    const acc = s.all("accionesRNAO").filter(a => a.estado !== "Completado"), accV = acc.filter(a => vence(a.fechaComprometida)).length;
    mk(3, "🧭", "Programa RNAO / BPSO", "#/coord/m3", "#7a5cd0", [
      { l: "Cumplimiento global por guía", v: st.global != null ? st.global + "%" : "—", k: st.global == null ? "info" : st.global >= st.metaInst ? "ok" : "warn", a: "Reforzar las guías bajo la meta", r: "#/coord/m3?tab=evaluaciones" },
      { l: "Guías bajo la meta (" + st.metaInst + "%)", v: gBajo.length + " / " + guias.length, k: gBajo.length ? "warn" : "ok", a: "Reforzar " + gBajo.map(g => g.label).slice(0, 1).join(""), r: "#/coord/m3?tab=evaluaciones" },
      { l: "Evaluaciones de guía vencidas", v: evVenc, k: evVenc ? "danger" : "ok", a: "Realizar las evaluaciones de guía vencidas", r: "#/coord/m3?tab=evaluaciones" },
      { l: "Acciones de mejora vencidas", v: accV + " / " + acc.length, k: accV ? "danger" : "ok", a: "Actualizar acciones de mejora RNAO", r: "#/coord/m3?tab=planes" },
      (() => { const v = s.all("planesOperativos").filter(x => x.programa !== "NT 234").reduce((n, x) => n + (x.acciones || []).filter(a => a.estado !== "Completado" && a.plazo && a.plazo < hoyS).length, 0);
        return { l: "Acciones de planes operativos BPSO vencidas", v, k: v ? "warn" : "ok", a: "Actualizar planes operativos BPSO", r: "#/coord/m3?tab=planes&fmt=cuadro" }; })(),
      { l: "Compromisos de rondas BPSO vencidos", v: compVB.length, k: compVB.length ? "warn" : "ok", a: "Dar seguimiento a compromisos de rondas BPSO", r: "#/coord/m3?tab=rondas" }
    ]);
    // Pilar 4 · Fortalecimiento BP (capacitación, EVI, reconocimientos)
    const y = hoy.getFullYear();
    const actY = s.all("actividades").filter(a => String(a.fecha || a.fechaInicio || "").slice(0, 4) === String(y));
    const pers = actY.reduce((n, a) => n + (parseInt(a.personasCapacitadas) || 0), 0);
    const evis = s.all("edicionesEVI").map(e => dmy(e.fechaEnvio)).filter(Boolean).sort((a, b) => b - a);
    const diasEVI = evis.length ? Math.round((hoy - evis[0]) / 86400000) : null;
    const mesAnt = (() => { const d = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); })();
    const hayNTant = meds.some(m => m.periodo === mesAnt);
    const lugaresOk = s.all("reconocimientos").some(r => r.periodoNT === mesAnt && /lugar/i.test(r.tipo || ""));
    mk(4, "💪", "Fortalecimiento BP", "#/coord/m4", "#e0912f", [
      { l: "Capacitaciones " + y, v: actY.length + " · " + pers + " personas", k: actY.length ? "ok" : "info", a: "Registrar capacitaciones del año", r: "#/coord/m4?tab=capacitacion" },
      { l: "Última edición EVI", v: diasEVI == null ? "—" : "hace " + diasEVI + " días", k: diasEVI == null ? "info" : diasEVI > 21 ? "warn" : "ok", a: "Preparar la próxima edición EVI", r: "#/coord/m4?tab=evi" },
      hayNTant ? { l: "Lugares NT 234 de " + ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"][Number(mesAnt.slice(5)) - 1], v: lugaresOk ? "Confirmados" : "Por confirmar", k: lugaresOk ? "ok" : "warn", a: "Confirmar los 3 lugares del mes en Reconocimientos", r: "#/coord/m4?tab=reconocimientos" } : null
    ]);
    // Enlace con el Referente
    mk(5, "🔗", "Enlace y Agenda", "#/coord/enlace", "#1554b8", [
      { l: "Solicitudes del Referente por responder", v: st.solDelRef, k: st.solDelRef ? "danger" : "ok", a: "Responder solicitudes del Referente", r: "#/coord/enlace?tab=solicitudes" },
      { l: "Tareas o acciones vencidas", v: st.vencidas, k: st.vencidas ? "danger" : "ok", a: "Revisar tareas vencidas", r: "#/coord/guia?tab=agenda&focus=vencidos" },
      { l: "Solicitudes técnicas en gestión", v: st.solPend, k: st.solPend ? "info" : "ok", r: "#/coord/enlace?tab=solicitudes" },
      (() => { let n7 = 0; if (U.agenda && U.agenda.buildEvents) { const lim = new Date(hoy); lim.setDate(lim.getDate() + 7); n7 = U.agenda.buildEvents().filter(e => !e.done && e.d >= hoy && e.d <= lim).length; }
        return { l: "Eventos de agenda (próximos 7 días)", v: n7, k: n7 ? "info" : "ok", r: "#/coord/guia?tab=agenda" }; })()
    ]);
    const orden = pil.slice().sort((a, b) => b.peor - a.peor || a.n - b.n);
    const prio = orden.filter(p => p.accion);
    const EST = { danger: "Actuar ya", warn: "Atender", ok: "Al día" };
    return `<section class="pil-board">
      <div class="pil-board__h"><div class="pil-board__tt"><span class="focus-panel__eb">Tablero por pilares</span><h2 class="focus-panel__title">¿Qué hago primero?</h2>
          <div class="pil-sum">${[["danger", "Actuar ya"], ["warn", "Atender"], ["ok", "Al día"]].map(([k, l]) => { const c = pil.filter(p => p.k === k).length; return c ? `<span class="pil-sum__i pil-sum__i--${k}"><b>${c}</b> ${l}</span>` : ""; }).join("")}</div></div>
        ${prio.length ? `<ol class="pil-prio">${prio.slice(0, 3).map((p, i) => { const sv = { danger: ["#c62f3b", "Actuar ya"], warn: ["#e0912f", "Atender"] }[p.k] || ["#1e6fd0", "Revisar"];
          return `<li class="pil-prio__i pil-prio__i--${p.k}" style="--sv:${sv[0]};--pc:${p.c}"><a href="${p.accion.r}"><b>${i + 1}</b><strong>${u.esc(p.accion.a)}</strong><span><i>${p.ic || ""} ${u.esc(p.t)}</i><em>${sv[1]}</em></span></a></li>`; }).join("")}</ol>`
          : `<div class="pil-prio pil-prio--ok">✨ Todos los pilares están al día.</div>`}</div>
      <div class="pil-grid">${pil.map(p => `<div class="pil-card pil-card--${p.k}" style="--pc:${p.c}">
          <a class="pil-card__h" href="${p.ruta}"><span class="pil-card__ic">${p.ic}</span><span class="pil-card__t">${p.n <= 4 ? "Pilar " + p.n + " · " : ""}${u.esc(p.t)}</span><span class="pil-card__st">${EST[p.k]}</span></a>
          <ul class="pil-card__l">${p.its.map(i => `<li class="is-${i.k}">${i.r ? `<a href="${i.r}">` : "<span>"}<span class="d"></span><span class="l">${u.esc(i.l)}</span><b>${u.esc(String(i.v))}</b>${i.r ? "</a>" : "</span>"}</li>`).join("")}</ul>
          ${p.accion ? `<a class="pil-card__go" href="${p.accion.r}">👉 Primero: ${u.esc(p.accion.a)} →</a>` : `<div class="pil-card__go pil-card__go--ok">✔ Sin pendientes urgentes</div>`}
        </div>`).join("")}</div></section>`;
  }

  /* ---------- HOME ---------- */
  // Alerta de seguimientos de rondas clínicas (fecha de seguimiento de cada compromiso): vencidos, hoy y próximos 3 días
  function alertaRondas() {
    const u = ui(), R = U.rondas; if (!R || !R.compromisos) return "";
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    // Todos los compromisos abiertos: vencidos, hoy, próximos (≤3 días) y programados; los sin fecha al final
    const items = R.compromisos().filter(c => c.estado !== "Cerrado")
      .map(c => { const dias = c.fechaSeg ? Math.round((new Date(c.fechaSeg.slice(0, 10) + "T00:00") - d0) / 86400000) : null, bp = R.progDe ? R.progDe(c.ronda) === "BPSO" : false;
        return { c, dias, bp, r: c.ronda || {} }; }).sort((a, b) => (a.dias == null ? 1e6 : a.dias) - (b.dias == null ? 1e6 : b.dias));
    if (!items.length) return "";
    const nV = items.filter(x => x.dias != null && x.dias < 0).length, nH = items.filter(x => x.dias === 0).length;
    const nP = items.filter(x => x.dias > 0 && x.dias <= 3).length, nProg = items.filter(x => x.dias > 3).length, nSF = items.filter(x => x.dias == null).length;
    const cuando = d => d == null ? "Sin fecha" : d < 0 ? `Vencido hace ${-d} día${d === -1 ? "" : "s"}` : d === 0 ? "Vence hoy" : d === 1 ? "Vence mañana" : `${d <= 3 ? "Vence" : "Programado"} en ${d} días`;
    const cls = d => d == null ? "s" : d < 0 ? "v" : d === 0 ? "h" : d <= 3 ? "p" : "g";
    const fd = v => v.split("-").reverse().join("-");
    const tono = nV ? "v" : nH || nP ? "p" : "g";
    return `<section class="ral ral--${tono}">
      <div class="ral__h"><span class="ral__ic">${nV ? "⏰" : nH || nP ? "🔔" : "📅"}</span><div><b>Seguimientos de rondas clínicas</b>
        <span>${[nV ? nV + " vencido" + (nV > 1 ? "s" : "") : "", nH ? nH + " para hoy" : "", nP ? nP + " en los próximos 3 días" : "", nProg ? nProg + " programado" + (nProg > 1 ? "s" : "") : "", nSF ? nSF + " sin fecha" : ""].filter(Boolean).join(" · ")}</span></div></div>
      <ul class="ral__l">${items.slice(0, 4).map(x => `<li><a href="${x.bp ? "#/coord/m3?tab=rondas" : "#/coord/m1?tab=nt234&sub=rondas"}">
        <em class="ral__d ral__d--${cls(x.dias)}">${cuando(x.dias)}</em>
        <span class="ral__t"><b>${u.esc(x.r.unidad || "—")}</b> · ${x.bp ? "BPSO" + (x.r.guia ? " · " + u.esc(x.r.guia) : "") : "NT 234"}<small>${u.esc(x.c.accion || x.c.barrera || "Compromiso de seguimiento")}${x.c.responsable ? " · Resp.: " + u.esc(x.c.responsable) : ""}</small></span>
        <span class="ral__f">${x.c.fechaSeg ? fd(x.c.fechaSeg.slice(0, 10)) : "—"}</span></a></li>`).join("")}</ul>
      ${items.length > 4 ? `<a class="ral__mas" href="#/coord/guia?tab=agenda&focus=vencidos">Ver los ${items.length} seguimientos en la agenda →</a>` : ""}
    </section>`;
  }
  // Tarjeta lateral del hero: seguimientos de compromisos de rondas clínicas (mismo estilo que Próximas evaluaciones)
  function segRondasHTML(u) {
    const R = U.rondas; const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const l = R && R.compromisos ? R.compromisos().filter(c => c.estado !== "Cerrado").map(c => {
      const dias = c.fechaSeg ? Math.round((new Date(c.fechaSeg.slice(0, 10) + "T00:00") - d0) / 86400000) : null;
      return { c, dias, bp: R.progDe ? R.progDe(c.ronda) === "BPSO" : false, r: c.ronda || {} };
    }).sort((a, b) => (a.dias == null ? 1e6 : a.dias) - (b.dias == null ? 1e6 : b.dias)) : [];
    const nV = l.filter(x => x.dias != null && x.dias < 0).length;
    const cuando = d => d == null ? "Sin fecha" : d < 0 ? `⚠️ Vencido hace ${-d} d` : d === 0 ? "🔔 Vence hoy" : d === 1 ? "🔔 Vence mañana" : d <= 3 ? `🔔 En ${d} días` : (x => x)(new Date(d0.getTime() + d * 86400000).toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric" }).replace(/\//g, "-"));
    const col = d => d == null ? "#8a94a6" : d < 0 ? "#c62f3b" : d <= 3 ? "#d9761a" : "#0f8f83";
    return `<div class="card hh-prox hh-seg${nV ? " is-venc" : ""}">
      <span class="hh-lbl">Seguimientos de rondas${l.length ? " · " + l.length : ""}${nV ? ` <b style="color:#c62f3b">(${nV} vencido${nV > 1 ? "s" : ""})</b>` : ""}</span>
      ${l.length ? `<div class="hh-prox__list">${l.slice(0, 3).map(x => `<a class="hh-prox__it" href="${x.bp ? "#/coord/m3?tab=rondas" : "#/coord/m1?tab=nt234&sub=rondas"}" title="${u.esc(x.c.accion || "")}">
          <span class="hh-prox__d" style="color:${col(x.dias)}">${cuando(x.dias)}</span>
          <span class="hh-prox__t">${u.esc(x.r.unidad || "—")} <span class="muted">· ${u.esc(x.c.accion || x.c.barrera || "Compromiso")}</span></span>
          <span class="hh-prox__o">${x.bp ? "Ronda BPSO" + (x.r.guia ? " · " + u.esc(x.r.guia) : "") : "Ronda NT 234"}${x.c.responsable ? " · " + u.esc(x.c.responsable) : ""}</span></a>`).join("")}</div>`
        : `<div class="hh-prox__sub">Sin compromisos de rondas abiertos.</div>`}
    </div>`;
  }
  function home() {
    const u = ui();
    const st = stats();
    const globalTxt = st.global == null ? "—" : st.global + "%";
    const globalSub = st.global == null ? "Aún sin evaluaciones registradas"
      : (st.global >= st.metaInst ? "Dentro de la meta institucional" : "Bajo la meta institucional (" + st.metaInst + "%)");

    // HERO BENTO (Nivel 1 — prioridad)
    const me = U.auth.current();
    const guias = cumplPorGuia();
    // Color del bloom por guía = tono CLARO del color de identidad de cada guía
    // (teal=LPP, naranjo=Accesos, morado=Dolor, azul=Cuidados), para que coincida
    // con sus chips y gráficos y no se repitan/crucen colores en el portal.
    const GUIA_BLOOM = {
      "Lesiones por presión": "#7fe0d0",
      "Accesos vasculares": "#ffc178",
      "Dolor": "#c9b6f5",
      "Cuidados centrados en la persona y la familia": "#8fd9f0"
    };
    const bloomPalette = ["#7fe0d0", "#ffc178", "#c9b6f5", "#8fd9f0", "#f6a6c1", "#a7e8b0"];
    const gcColor = (g, i) => GUIA_BLOOM[g] || bloomPalette[i % bloomPalette.length];
    const bloomSegs = guias.map((g, i) => ({ pct: g.pct, color: gcColor(g.label, i) }));
    const bloomLegend = guias.map((g, i) => `
      <div class="bloom-lg"><i style="background:${gcColor(g.label, i)}"></i>
      <span class="nm">${u.esc(g.label)}</span><span class="pc">${g.hasData ? g.pct + "%" : "—"}</span></div>`).join("");
    const globalColor = st.global == null ? "#ffffff" : (st.global >= st.metaInst ? "#eafff7" : "#fff");
    const heroAlertas = st.alertas.length
      ? st.alertas.slice(0, 3).map((a, i) => `<div class="hh-al ${["d","w","i"][i] || "i"}"><span class="dot"></span>${u.esc(a)}</div>`).join("")
      : `<div class="hh-al ok"><span class="dot"></span>No existen alertas activas</div>`;

    // Decisión: qué guía reforzar primero (barras vs meta, de menor a mayor %).
    const guiasConDato = guias.filter(g => g.hasData).slice().sort((a, b) => a.pct - b.pct);
    const guiaBars = guiasConDato.length
      ? `<div class="card">${U.charts.bars(guiasConDato.map(g => ({ label: g.label, value: g.pct })), { meta: st.metaInst, metaMarker: true })}</div>`
      : "";

    const hero = `
    <section class="home-hero">
      <div class="hh-welcome">
        <div class="hh-eb">Resumen ejecutivo · UBPC</div>
        <h1>Buenos días${me ? ", " + u.esc(me.nombre.split(" ")[0]) : ""}</h1>
        <p>Estado general de la gestión y principales indicadores de la Unidad de Buenas Prácticas Clínicas.</p>
        <div class="hh-frase">"La evidencia cobra valor cuando transforma la práctica y mejora el cuidado."</div>
        <div class="pillars-card" style="margin-top:.75rem">
          <span class="pilar"><span class="ic">🛡️</span>Seguridad</span>
          <span class="pilar-sep" aria-hidden="true"></span>
          <span class="pilar ev"><span class="ic">🔬</span>Evidencia</span>
          <span class="pilar-sep" aria-hidden="true"></span>
          <span class="pilar cu"><span class="ic">💙</span>Cuidado</span>
        </div>
      </div>
      <div class="card hh-bloom">
        <div class="hh-bloom__top"><span class="hh-lbl">Cumplimiento por guía</span>
          ${st.global != null ? `<span class="hh-trend ${st.global >= st.metaInst ? "ok" : "warn"}">Meta ${st.metaInst}%</span>` : ""}</div>
        <div class="hh-bloom__mid">
          <div class="ringwrap">${U.charts.bloomRings(bloomSegs, { track: "rgba(255,255,255,.18)", disc: "rgba(9,70,63,.32)" })}
            <div class="ringwrap__ctr"><b style="color:${globalColor}">${globalTxt}</b><span>Global</span></div></div>
          <div class="bloom-legend">${bloomLegend}</div>
        </div>
        <div class="hh-bloom__foot">${st.global == null ? "Aún sin evaluaciones RNAO registradas." : globalSub + "."}</div>
      </div>
      <div class="hh-side">
        ${proximasHTML(u)}
        ${segRondasHTML(u)}
      </div>
    </section>`;
    // Compat: n1 ya no se usa (integrado en el hero)
    const n1 = "";

    // NIVEL 2 — accionable: cada tarjeta lleva a su módulo (toca → ir).
    const n2 = `<div class="grid grid--kpi">
      ${kpi("Documentos pendientes", st.docPendientes, st.docPendientes ? st.docPendientes + " por validar" : "Sin documentos pendientes", st.docPendientes ? "warn" : "ok", "📄", "#/coord/m2?tab=documentos")}
      ${kpi("Procesos activos", st.procesosActivos, st.procesosActivos ? "En desarrollo actualmente" : "Aún sin procesos registrados", "info", "🤝", "#/coord/enlace")}
      ${kpi("Guías BPSO activas", st.guiasActivas, st.guiasActivas ? st.guiasActivas + " en implementación" : "0 guías activas", st.guiasActivas ? "ok" : "neutral", "🧭", "#/coord/m3?tab=seguimiento")}
      ${kpi("Personas capacitadas", st.personasCapacitadas, st.personasCapacitadas ? "Total acumulado" : "Aún sin capacitaciones", "info", "🎓", "#/coord/m4?tab=capbpso")}
      ${kpi("Cobertura institucional", st.cobertura, st.cobertura ? st.cobertura + " unidades con actividad" : "Sin cobertura registrada", "ok", "🏥", "#/coord/m3?tab=evaluaciones")}
    </div>`;

    return `
    ${hero}

    ${pilaresBoard()}

    <div class="section">
      <div class="section__head">
        <div><h2 class="section__title">Tendencia de cumplimiento</h2>
        <p class="section__hint">Evolución de los resultados durante los últimos períodos.</p></div>
      </div>
      <div class="card" id="tendencia">${tendenciaHTML()}</div>
    </div>

    <div class="section">
      <div class="section__head">
        <div><h2 class="section__title">Línea de tiempo de hitos</h2>
        <p class="section__hint">Principales avances de la UBPC.</p></div>
        <button class="btn btn--primary btn--sm" id="addHito">+ Nuevo hito</button>
      </div>
      <div class="card home-scroll" id="timelineBox">${timelineHTML()}</div>
    </div>`;
  }

  /* ---------- Tendencia de cumplimiento: TODAS las mediciones ----------
     Fuentes: Programa RNAO/BPSO (guía · unidad), NT 234 (unidad) e Institucional (ambos programas).
     Vistas: líneas, barras, mapa de calor y tabla. Eje común mensual (YYYY-MM). */
  const _tend = { fuente: "rnao", vista: "lineas", sel: "__all__" };
  const MES_C = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const ymDe = v => { const m = /^(\d{4})-(\d{2})/.exec(String(v || "")); if (m) return m[1] + "-" + m[2]; const d = new Date(v); return isNaN(d) ? null : d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  const ymLab = ym => MES_C[Number(ym.slice(5)) - 1] + " " + ym.slice(2, 4);
  const avgR = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  const PALT = ["#0f8f83", "#1e6fd0", "#e0912f", "#c2185b", "#12b5a5", "#5b6b7c", "#ca8a04", "#0891b2", "#be185d", "#2f9e5b", "#8a5a1a", "#1554b8"];
  function tendDatos() {
    const s = S(), NT = U.ntUtil || {};
    const metaR = metaInstitucional(), metaN = NT.meta234 ? NT.meta234() : 85;
    const rnaoSeries = () => { const g = {};
      s.all("evaluacionesRNAO").forEach(e => { const ym = ymDe(e.periodo && /^\d{4}-\d{2}/.test(e.periodo) ? e.periodo : e.fecha); const v = globalCumplimiento(e); if (!ym || v == null) return;
        const k = (e.guia || "Guía") + " · " + (e.unidad || "Institucional"); (g[k] = g[k] || {})[ym] = Number(v); });
      return Object.keys(g).sort().map((k, i) => ({ name: k, color: U.data.unidadColor ? U.data.unidadColor(k.split(" · ")[1]) : PALT[i % PALT.length], pts: g[k] })); };
    const ntSeries = () => { const g = {};
      U.calc.nt.dedup(s.all("nt234")).forEach(m => { const ym = ymDe(m.periodo || m.fecha); const v = NT.globalNT ? NT.globalNT(m) : null; if (!ym || v == null || !m.unidad) return; (g[m.unidad] = g[m.unidad] || {})[ym] = Number(v); });
      return Object.keys(g).sort().map((k, i) => ({ name: k, color: U.data.unidadColor ? U.data.unidadColor(k) : PALT[i % PALT.length], pts: g[k] })); };
    if (_tend.fuente === "nt") return { series: ntSeries(), meta: metaN, lab: "NT 234 · Indicador Global por unidad", vacio: "Registra mediciones NT 234 para ver su evolución." };
    if (_tend.fuente === "inst") {
      const inst = list => { const by = {}; list.forEach(sr => Object.keys(sr.pts).forEach(ym => (by[ym] = by[ym] || []).push(sr.pts[ym]))); const o = {}; Object.keys(by).forEach(ym => o[ym] = avgR(by[ym])); return o; };
      const r = rnaoSeries(), n = ntSeries(), out = [];
      // Mismo cálculo que los reportes: NT 234 mensual = Σ num / Σ den de las unidades; RNAO = promedio de guía·unidad del mes
      const ntInst = () => { const R = U.calc.nt.resultado({}), o = {}; R.meses.forEach(ym => { if (R.mensual[ym].pct != null) o[ym] = R.mensual[ym].pct; }); return o; };
      const rnInst = () => { const o = {}; [...new Set(r.flatMap(x => Object.keys(x.pts)))].forEach(ym => { const v = U.calc.rnao.resultado({ meses: [ym] }).pct; if (v != null) o[ym] = v; }); return o; };
      if (r.length) out.push({ name: "Programa RNAO / BPSO (institucional)", color: "#0f8f83", pts: rnInst(), meta: metaR });
      if (n.length) out.push({ name: "NT 234 institucional", color: "#1e6fd0", pts: ntInst(), meta: metaN });
      return { series: out, meta: metaR, metas: [[metaR, "Meta RNAO"], [metaN, "Meta NT 234"]].filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i), lab: "Institucional · ambos programas", vacio: "Aún no hay mediciones." };
    }
    return { series: rnaoSeries(), meta: metaR, lab: "Programa RNAO / BPSO · guía · unidad", vacio: "Registra evaluaciones RNAO para visualizar la evolución del cumplimiento." };
  }
  function tendenciaHTML() {
    const u = ui(), D = tendDatos();
    let series = D.series;
    if (_tend.sel !== "__all__" && !series.some(x => x.name === _tend.sel)) _tend.sel = "__all__";
    if (_tend.sel !== "__all__") series = series.filter(x => x.name === _tend.sel);
    const metas = D.metas || [[D.meta, "Meta " + D.meta + "%"]];
    const opt = (v, l, cur) => `<option value="${u.esc(v)}"${v === cur ? " selected" : ""}>${u.esc(l)}</option>`;
    const VISTAS = [["lineas", "📈 Líneas"], ["barras", "📊 Barras"], ["calor", "🟩 Mapa de calor"], ["tabla", "📋 Tabla"]];
    const ctrls = `<div class="tend-ctrl">
      <label>Fuente <select class="doc-tb__sel" data-tend="fuente">${opt("rnao", "Programa RNAO / BPSO", _tend.fuente)}${opt("nt", "NT 234 por unidad", _tend.fuente)}${opt("inst", "Institucional (ambos)", _tend.fuente)}</select></label>
      <label>Ver <select class="doc-tb__sel" data-tend="sel" style="min-width:200px">${opt("__all__", "Todas las series", _tend.sel)}${D.series.map(x => opt(x.name, x.name, _tend.sel)).join("")}</select></label>
      <div class="tend-vis">${VISTAS.map(([k, l]) => `<button type="button" class="tend-vis__b${_tend.vista === k ? " is-on" : ""}" data-tvis="${k}">${l}</button>`).join("")}</div></div>`;
    if (!series.length) return ctrls + u.empty("Sin datos de tendencia todavía.", D.vacio, "📈");
    const yms = [...new Set(series.flatMap(x => Object.keys(x.pts)))].sort();
    const metaDe = sr => sr.meta || D.meta;
    const colV = (v, m) => v == null ? "#eef2f6" : v >= m ? "#1f9d57" : v >= m - 10 ? "#e0912f" : "#c62f3b";
    let graf = "";
    const W = 1100, H = 280, pl = 40, pr = 44, pt = 22, pb = 34, iw = W - pl - pr, ih = H - pt - pb;
    // Escala dinámica: parte cerca del menor valor para que se note la tendencia
    const todosV = series.flatMap(x => Object.values(x.pts)).concat(metas.map(m => m[0]));
    const ymin = _tend.vista === "barras" ? 0 : Math.max(0, Math.floor((Math.min(...todosV) - 8) / 10) * 10);
    const y = v => pt + ih - ih * (Math.max(ymin, Math.min(100, v)) - ymin) / (100 - ymin);
    const ticks = []; for (let t = ymin; t <= 100; t += (100 - ymin) <= 40 ? 5 : (100 - ymin) <= 60 ? 10 : 25) ticks.push(t);
    const grid = () => ticks.map(v => `<line x1="${pl}" y1="${y(v)}" x2="${W - pr}" y2="${y(v)}" stroke="var(--chart-grid,#eef2f8)"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--text-muted)">${v}</text>`).join("");
    const metaLines = () => metas.map(([m, l], i) => `<line x1="${pl}" y1="${y(m)}" x2="${W - pr}" y2="${y(m)}" stroke="${i ? "#1e6fd0" : "var(--morado,#7a5cd0)"}" stroke-width="2" stroke-dasharray="6 4"/><text x="${i ? W - pr : W - pr}" y="${i ? y(m) + 14 : y(m) - 6}" text-anchor="end" font-size="11" font-weight="700" fill="${i ? "#1e6fd0" : "var(--morado,#7a5cd0)"}" paint-order="stroke" stroke="#fff" stroke-width="3.5">${u.esc(l.includes("%") ? l : l + " " + m + "%")}</text>`).join("");
    const xl = () => yms.map((ym, i) => `<text x="${xs(i)}" y="${H - 10}" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--text-2)">${ymLab(ym)}</text>`).join("");
    const xs = i => yms.length === 1 ? pl + iw / 2 : pl + 30 + i * (iw - 60) / (yms.length - 1);
    if (_tend.vista === "lineas") {
      let g = grid();
      series.forEach(sr => {
        const pts = yms.map((ym, i) => sr.pts[ym] != null ? [xs(i), y(sr.pts[ym]), sr.pts[ym], ym] : null);
        // Se une a través de los meses sin medición (la línea sigue la evolución real)
        let d = ""; pts.filter(Boolean).forEach((p, j) => { d += (j ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1) + " "; });
        g += `<path d="${d}" fill="none" stroke="${sr.color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`;
        pts.forEach(p => { if (p) g += `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="#fff" stroke="${sr.color}" stroke-width="2.5"><title>${u.esc(sr.name)} · ${ymLab(p[3])}: ${p[2]}%</title></circle>`; });
        const ult = pts.filter(Boolean).slice(-1)[0];
        if (series.length <= 2) pts.forEach(p => { if (p) g += `<text x="${p[0]}" y="${p[1] - 9}" text-anchor="middle" font-size="10.5" font-weight="800" fill="${sr.color}" paint-order="stroke" stroke="#fff" stroke-width="3">${p[2]}%</text>`; });
        else if (ult) g += `<text x="${ult[0] + 8}" y="${ult[1] + 4}" font-size="10.5" font-weight="800" fill="${sr.color}" paint-order="stroke" stroke="#fff" stroke-width="3">${Math.round(ult[2])}%</text>`;
      });
      graf = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="height:auto;display:block;max-height:320px">${g}${metaLines()}${xl()}</svg>`;
    } else if (_tend.vista === "barras") {
      let g = grid(); const gw = iw / Math.max(1, yms.length);
      yms.forEach((ym, li) => { const it = series.map(sr => ({ sr, v: sr.pts[ym] })).filter(x => x.v != null); const n = it.length, bw = Math.min(40, gw * .82 / Math.max(1, n)), x0 = pl + li * gw + (gw - bw * n) / 2;
        it.forEach((x, i) => { g += `<rect x="${x0 + i * bw + 1.5}" y="${y(x.v)}" width="${bw - 3}" height="${ih * Math.min(100, x.v) / 100}" rx="3" fill="${x.sr.color}"><title>${u.esc(x.sr.name)} · ${ymLab(ym)}: ${x.v}%</title></rect>`;
          if (bw > 22) g += `<text x="${x0 + i * bw + bw / 2}" y="${y(x.v) - 4}" text-anchor="middle" font-size="10" font-weight="800" fill="${x.v >= metaDe(x.sr) ? "#1f7d48" : "#b02a3a"}">${Math.round(x.v)}</text>`; });
        g += `<text x="${pl + li * gw + gw / 2}" y="${H - 10}" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--text-2)">${ymLab(ym)}</text>`; });
      graf = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="height:auto;display:block;max-height:320px">${g}${metaLines()}</svg>`;
    } else {
      const heat = _tend.vista === "calor";
      graf = `<div class="table-wrap"><table class="tbl tend-tbl"><thead><tr><th style="text-align:left">Serie</th>${yms.map(ym => `<th>${ymLab(ym)}</th>`).join("")}<th>Variación</th></tr></thead><tbody>${series.map(sr => {
        const v = yms.map(ym => sr.pts[ym]).filter(x => x != null), dlt = v.length > 1 ? Math.round((v[v.length - 1] - v[0]) * 10) / 10 : null;
        return `<tr><td style="text-align:left"><i class="tend-dot" style="background:${sr.color}"></i><b>${u.esc(sr.name)}</b></td>${yms.map(ym => { const x = sr.pts[ym]; const c = colV(x, metaDe(sr));
          return heat ? `<td class="tend-heat" style="background:${x == null ? "#f4f6f9" : c};color:${x == null ? "#a0a8b4" : "#fff"}">${x == null ? "·" : Math.round(x) + "%"}</td>` : `<td style="color:${x == null ? "#a0a8b4" : c};font-weight:700">${x == null ? "—" : x + "%"}</td>`; }).join("")}
          <td style="font-weight:800;color:${dlt == null ? "#8a94a6" : dlt >= 0 ? "#1f9d57" : "#c62f3b"}">${dlt == null ? "—" : (dlt > 0 ? "▲ +" : dlt < 0 ? "▼ " : "= ") + dlt + " pts"}</td></tr>`; }).join("")}</tbody></table></div>
        ${heat ? `<div class="tend-leg"><span><i style="background:#1f9d57"></i>En meta</span><span><i style="background:#e0912f"></i>Hasta 10 pts bajo la meta</span><span><i style="background:#c62f3b"></i>Más de 10 pts bajo la meta</span></div>` : ""}`;
    }
    // Interpretación automática
    const tr = series.map(sr => { const v = yms.map(ym => sr.pts[ym]).filter(x => x != null); return { n: sr.name, last: v[v.length - 1], d: v.length > 1 ? v[v.length - 1] - v[0] : null, m: metaDe(sr) }; });
    const sube = tr.filter(x => x.d > 0).length, baja = tr.filter(x => x.d < 0), bajo = tr.filter(x => x.last < x.m);
    const interp = `${yms.length} período(s) y ${series.length} serie(s) con mediciones. ${sube ? sube + " mejoran respecto de su primera medición. " : ""}${baja.length ? "Bajan: " + baja.map(x => u.esc(x.n)).slice(0, 4).join(", ") + ". " : ""}${bajo.length ? "Bajo la meta en su última medición: " + bajo.map(x => `${u.esc(x.n)} (${x.last}%)`).slice(0, 4).join(", ") + "." : "Todas las series están en la meta en su última medición."}`;
    const leg = (_tend.vista === "lineas" || _tend.vista === "barras") ? `<div class="tend-leg">${series.map(x => `<span><i style="background:${x.color}"></i>${u.esc(x.name)}</span>`).join("")}${metas.map(([m, l], i) => `<span><i style="background:${i ? "#1e6fd0" : "var(--morado,#7a5cd0)"};height:3px"></i>${u.esc(l.includes("%") ? l : l + " " + m + "%")}</span>`).join("")}</div>` : "";
    return `${ctrls}<div class="card__hint" style="margin:.1rem 0 .3rem"><strong>${u.esc(D.lab)}</strong> · todas las mediciones registradas, por mes</div>${graf}${leg}
      <p class="narrativo" style="margin:.6rem 0 0"><strong>Interpretación:</strong> ${interp}</p>`;
  }

  function bindTendencia() {
    const box = document.getElementById("tendencia"); if (!box) return;
    const re = () => { box.innerHTML = tendenciaHTML(); bindTendencia(); };
    box.querySelectorAll("[data-tend]").forEach(el => el.onchange = () => { _tend[el.dataset.tend] = el.value; if (el.dataset.tend === "fuente") _tend.sel = "__all__"; re(); });
    box.querySelectorAll("[data-tvis]").forEach(b => b.onclick = () => { _tend.vista = b.dataset.tvis; re(); });
  }

  /* ---------- Actividad reciente ---------- */
  function actividadHTML() {
    const acts = S().all("actividadReciente").slice(0, 8);
    if (!acts.length) return ui().empty("No hay actividad reciente.", "Los movimientos del portal aparecerán aquí.", "🕒");
    return `<ul class="feed">${acts.map(a => `
      <li><span class="feed__ico">📝</span>
        <div><div><strong>${ui().esc(a.usuario)}</strong> ${ui().esc(a.verbo)} en <strong>${ui().esc(a.modulo)}</strong>: ${ui().esc(a.titulo)}</div>
        <div class="feed__meta">${ui().fechaHoraCL(a.fecha)}</div></div></li>`).join("")}</ul>`;
  }

  /* ---------- Evidencia de la semana (mascota EVI) ---------- */
  function evidenciaHTML() {
    const list = S().all("evidenciaSemana").sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    const e = list[0];
    const cuerpo = !e ? ui().empty("Aún no hay evidencia de la semana.", "Agrega la primera evidencia para comenzar.", "🔬")
      : `<div class="evi">
          <div>
            <h3 style="margin:.1rem 0">${ui().esc(e.titulo || e.tema || "Evidencia")}</h3>
            <div class="kpi__sub">${ui().esc(e.fuente || "")}${e.fecha ? " · " + ui().fechaCL(e.fecha) : (e.anio ? " · " + ui().esc(e.anio) : "")}</div>
            <p class="narrativo" style="margin:.5rem 0 .3rem">${ui().esc(e.resumen || e.hallazgo || "")}</p>
            <p style="margin:.2rem 0"><strong>Recomendación para la práctica:</strong> ${ui().esc(e.recomendacion || "—")}</p>
            ${e.enlace ? `<a href="${ui().esc(e.enlace)}" target="_blank" rel="noopener">Ver fuente ↗</a>` : ""}
          </div>
          <div class="evi__mascot"><img class="evi-img" src="assets/img/evi-full.png?v=20260731yy" alt="EVI, mascota de la UBPC"></div>
        </div>`;
    return cuerpo + `<p class="evi__quote">"La evidencia cobra valor cuando transforma la práctica y mejora el cuidado."</p>`;
  }

  /* ---------- Línea de tiempo ---------- */
  function timelineHTML() {
    const hitos = S().all("hitos").sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    if (!hitos.length) return ui().empty("Aún no hay hitos registrados.", "Agrega el primer hito para comenzar la línea de tiempo.", "📍");
    return `<div class="timeline">${hitos.map(h => `
      <div class="tl-item">
        <div class="tl-item__dot">${h.icono || "📌"}</div>
        <div class="tl-item__date">${ui().fechaCL(h.fecha)} · ${ui().esc(h.modulo || "")}</div>
        <div class="tl-item__title">${ui().esc(h.titulo)}</div>
        <div class="tl-item__desc narrativo">${ui().esc(h.descripcion || "")}</div>
        <div class="btn-row" style="margin-top:.3rem">
          <button class="btn-icon" data-hedit="${h.id}" title="Editar">✏️</button>
          <button class="btn-icon" data-hdel="${h.id}" title="Eliminar">🗑️</button>
        </div>
      </div>`).join("")}</div>`;
  }

  /* ---------- Binder del Home ---------- */
  function homeBind(root) {
    bindTendencia();

    const addHito = document.getElementById("addHito");
    if (addHito) addHito.onclick = () => hitoForm();

    root.querySelectorAll("[data-hedit]").forEach(b => b.onclick = () => hitoForm(S().get("hitos", b.dataset.hedit)));
    root.querySelectorAll("[data-hdel]").forEach(b => b.onclick = () =>
      ui().confirmDelete("¿Eliminar este hito de la línea de tiempo?", () => { S().remove("hitos", b.dataset.hdel); U.router.render(); }));
  }

  function evidenciaForm() {
    const u = ui();
    const fields = [
      { name: "titulo", label: "Título", required: true, full: true },
      { name: "fuente", label: "Fuente" },
      { name: "fecha", label: "Fecha", type: "date", value: u.hoyISO() },
      { name: "resumen", label: "Resumen", type: "textarea", full: true },
      { name: "recomendacion", label: "Recomendación para la práctica", type: "textarea", full: true },
      { name: "enlace", label: "Enlace", full: true }
    ];
    u.modal({ title: "Nueva evidencia de la semana", body: u.formHTML(fields, {}),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar</button>`,
      onMount(m) { m.querySelector("[data-save]").onclick = () => {
        const d = u.readForm(m);
        if (!d.titulo) { u.toast("El título es obligatorio", "danger"); return; }
        S().insert("evidenciaSemana", d); u.closeModal(); U.router.render();
      }; } });
  }

  function hitoForm(hito) {
    const u = ui();
    const fields = [
      { name: "fecha", label: "Fecha", type: "date", required: true, value: hito ? u.isoDay(hito.fecha) : u.hoyISO() },
      { name: "icono", label: "Emoji / icono", value: hito ? hito.icono : "📌", hint: "Ej: 🚀 📈 🏆 🩺" },
      { name: "modulo", label: "Módulo", value: hito ? hito.modulo : "" },
      { name: "titulo", label: "Título", required: true, full: true, value: hito ? hito.titulo : "" },
      { name: "descripcion", label: "Descripción breve", type: "textarea", full: true, value: hito ? hito.descripcion : "" }
    ];
    u.modal({ title: hito ? "Editar hito" : "Nuevo hito", body: u.formHTML(fields, {}),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar</button>`,
      onMount(m) { m.querySelector("[data-save]").onclick = () => {
        const d = u.readForm(m);
        if (!d.titulo) { u.toast("El título es obligatorio", "danger"); return; }
        // Ancla al mediodía local para que no se corra un día por zona horaria (Chile UTC-3/-4).
        d.fecha = d.fecha ? new Date(d.fecha + "T12:00:00").toISOString() : "";
        if (hito) S().update("hitos", hito.id, d); else S().insert("hitos", d);
        u.closeModal(); U.router.render();
      }; } });
  }

  /* ---------- Vistas de administración ---------- */
  function usuarios() {
    const u = ui(); const list = U.auth.perfiles();
    return `<div class="page-head"><h1>Usuarios y perfiles</h1><p>Gestión de perfiles habilitados. Estructura preparada para agregar nuevos colaboradores.</p></div>
      <div class="section"><button class="btn btn--primary" id="addUser">+ Agregar colaborador</button></div>
      <div class="table-wrap"><table class="tbl"><thead><tr>
        <th>Nombre</th><th>Cargo</th><th>Unidad</th><th>Rol</th><th>Acciones</th></tr></thead><tbody>
        ${list.map(p => `<tr>
          <td><div class="flex"><div class="avatar" style="width:32px;height:32px;font-size:12px">${p.foto ? `<img src="${u.esc(p.foto)}">` : u.initials(p.nombre)}</div><strong>${u.esc(p.nombre)}</strong></div></td>
          <td>${u.esc(p.cargo)}</td><td>${u.esc(p.unidad)}</td>
          <td><span class="tag">${u.esc(p.rol)}</span></td>
          <td class="acciones"><div class="btn-row">
            <button class="btn-icon" data-uedit="${p.id}" title="Editar">✏️</button>
            ${p.rol === "coordinador" || p.rol === "referente" ? "" : `<button class="btn-icon" data-udel="${p.id}" title="Eliminar">🗑️</button>`}
          </div></td></tr>`).join("")}
      </tbody></table></div>`;
  }
  function usuariosBind() {
    document.getElementById("addUser").onclick = () => addColaborador();
    document.querySelectorAll("[data-uedit]").forEach(b => b.onclick = () => U.views.editPerfil(b.dataset.uedit, () => U.router.render()));
    document.querySelectorAll("[data-udel]").forEach(b => b.onclick = () =>
      ui().confirmDelete("¿Eliminar este colaborador? No se eliminan sus registros históricos.", () => { S().remove("usuarios", b.dataset.udel); U.router.render(); }));
  }
  function addColaborador() {
    const u = ui();
    const fields = [
      { name: "nombre", label: "Nombre completo", required: true, full: true },
      { name: "cargo", label: "Cargo", required: true, full: true },
      { name: "unidad", label: "Unidad", full: true },
      { name: "rol", label: "Rol", type: "select", options: [
        { value: "colaborador", label: "Colaborador/a" },
        { value: "referente", label: "Referente Técnico" },
        { value: "coordinador", label: "Coordinador/a" }
      ] },
      { name: "foto", label: "URL de fotografía (opcional)", full: true }
    ];
    u.modal({ title: "Agregar colaborador", body: u.formHTML(fields, { rol: "colaborador" }),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Agregar</button>`,
      onMount(m) { m.querySelector("[data-save]").onclick = () => {
        const d = u.readForm(m);
        if (!d.nombre || !d.cargo) { u.toast("Nombre y cargo son obligatorios", "danger"); return; }
        S().insert("usuarios", d); u.closeModal(); U.router.render();
      }; } });
  }

  function cloudStatusText(st) {
    const map = {
      pending: "Cambios pendientes de subir…",
      syncing: "Sincronizando con la nube…",
      ok: "✅ " + (st.msg || "Sincronizado"),
      error: "⚠️ " + (st.msg || "Error al sincronizar")
    };
    return map[st.state] || "Tus datos se guardan automáticamente en la nube.";
  }
  function cloudCardHTML() {
    const C = U.cloud, u = ui();
    if (!C) return "";
    let inner;
    if (!C.configured()) {
      inner = `<p class="card__hint">Conecta tu proyecto de Supabase para guardar todo en la nube. Copia los dos datos desde Supabase → <strong>Settings → API</strong>.</p>
        <div class="form-grid">
          <div class="field"><label>URL del proyecto</label><input class="input" id="cloudUrl" placeholder="https://xxxxx.supabase.co"></div>
          <div class="field"><label>Clave pública (anon key)</label><input class="input" id="cloudKey" placeholder="eyJhbGciOi…"></div>
        </div>
        <button class="btn btn--primary" id="cloudSaveCfg">Guardar conexión</button>`;
    } else if (!C.signedIn()) {
      inner = `<p class="card__hint">Conexión lista ✅. Ahora inicia sesión con el usuario (correo y contraseña) que creaste en Supabase.</p>
        <div class="form-grid">
          <div class="field"><label>Correo</label><input class="input" id="cloudEmail" type="email" placeholder="correo@ejemplo.cl"></div>
          <div class="field"><label>Contraseña</label><input class="input" id="cloudPass" type="password" placeholder="••••••••"></div>
        </div>
        <div class="btn-row"><button class="btn btn--primary" id="cloudSignIn">Iniciar sesión</button>
          <button class="btn btn--ghost btn--sm" id="cloudLink">🔗 Copiar enlace de conexión</button>
          <button class="btn btn--ghost btn--sm" id="cloudReset">Cambiar conexión</button></div>`;
    } else {
      inner = `<div style="margin-bottom:.5rem"><span class="storage-badge storage-badge--ok">☁️ Conectado como <strong>${u.esc(C.email())}</strong></span></div>
        <p class="card__hint" id="cloudStatus">${cloudStatusText(C.status())}</p>
        <p class="card__hint">💡 Si este equipo borra los datos del navegador cada día, copia el <strong>enlace de conexión</strong> y guárdalo como marcador: al abrirlo, la URL y la clave se rellenan solas (solo escribes tu contraseña).</p>
        <div class="btn-row">
          <button class="btn btn--primary btn--sm" id="cloudSync">🔄 Sincronizar ahora</button>
          <button class="btn btn--ghost btn--sm" id="cloudLink">🔗 Copiar enlace de conexión</button>
          <button class="btn btn--ghost btn--sm" id="cloudSignOut">Cerrar sesión en la nube</button>
        </div>`;
    }
    return `<div class="card" style="margin-bottom:1rem;border-left:5px solid var(--c-morado)">
      <h3 class="card__title">☁️ Sincronización en la nube (recomendado)</h3>${inner}</div>`;
  }
  function bindCloud() {
    const C = U.cloud, u = ui();
    if (!C) return;
    C.onStatus(st => { const el = document.getElementById("cloudStatus"); if (el) el.textContent = cloudStatusText(st); });
    const saveCfg = document.getElementById("cloudSaveCfg");
    if (saveCfg) saveCfg.onclick = () => {
      const url = (document.getElementById("cloudUrl").value || "").trim();
      const key = (document.getElementById("cloudKey").value || "").trim();
      if (!/^https:\/\/.+\.supabase\.co/.test(url)) { u.toast("Revisa la URL del proyecto (https://…supabase.co)", "danger"); return; }
      if (key.length < 30) { u.toast("Revisa la clave pública (anon key)", "danger"); return; }
      C.setConfig(url, key); u.toast("Conexión guardada", "ok"); U.router.render();
    };
    const signIn = document.getElementById("cloudSignIn");
    if (signIn) signIn.onclick = async () => {
      const mail = (document.getElementById("cloudEmail").value || "").trim();
      const pass = document.getElementById("cloudPass").value || "";
      if (!mail || !pass) { u.toast("Ingresa correo y contraseña", "danger"); return; }
      signIn.disabled = true; signIn.textContent = "Ingresando…";
      try {
        await C.signIn(mail, pass);
        u.toast("Sesión iniciada en la nube", "ok");
        const r = await C.initialSync();
        if (r && r.error) u.toast(r.error, "danger");
        U.router.render();
      } catch (e) { u.toast(e.message || "No se pudo iniciar sesión", "danger"); signIn.disabled = false; signIn.textContent = "Iniciar sesión"; }
    };
    const link = document.getElementById("cloudLink");
    if (link) link.onclick = () => {
      const c = C.getConfig && C.getConfig();
      if (!c || !c.url || !c.anonKey) { u.toast("Primero guarda la conexión (URL y clave)", "warn"); return; }
      let b64; try { b64 = btoa(unescape(encodeURIComponent(c.url + "|" + c.anonKey))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); } catch (e) { u.toast("No se pudo generar el enlace", "danger"); return; }
      const enlace = location.origin + location.pathname + "?conn=" + b64 + "#/coord/config";
      const ok = () => u.toast("Enlace copiado ✅ Guárdalo como marcador ⭐", "ok");
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(enlace).then(ok).catch(() => window.prompt("Copia este enlace y guárdalo como marcador:", enlace));
      else window.prompt("Copia este enlace y guárdalo como marcador:", enlace);
    };
    const reset = document.getElementById("cloudReset");
    if (reset) reset.onclick = () => { C.clearAll(); U.router.render(); };
    const sync = document.getElementById("cloudSync");
    if (sync) sync.onclick = async () => { const r = await C.syncNow(); u.toast(r && r.ok ? "Sincronizado" : (r && r.error) || "Sin cambios", r && r.ok ? "ok" : "warn"); };
    const signOut = document.getElementById("cloudSignOut");
    if (signOut) signOut.onclick = () => u.confirmDelete("¿Cerrar sesión en la nube en este equipo? Tus datos seguirán guardados en la nube y en este equipo.", () => { C.signOut(); U.router.render(); });
  }

  function config() {
    const u = ui(); const me = U.auth.current();
    const rolLabel = { coordinador: "Coordinador/a", referente: "Referente Técnico", colaborador: "Colaborador/a" }[me.rol] || me.rol || "";
    const lb = S().getConfig("__lastBackup", null);
    const lastBackup = lb ? u.fechaHoraCL(lb) : null;
    return `<div class="page-head"><h1>Configuración</h1><p>Tu perfil, respaldo, trazabilidad y mantenimiento de datos.</p></div>
      <div class="prof-hero prof-hero--solo" style="margin-bottom:1.1rem">
        <div class="prof-hero__banner"><span class="prof-hero__glow"></span></div>
        <div class="prof-hero__row">
          <div class="avatar avatar--lg prof-hero__avatar">${me.foto ? `<img src="${u.esc(me.foto)}">` : u.initials(me.nombre)}</div>
          <div class="prof-hero__id">
            <h2>${u.esc(me.nombre)}</h2>
            <div class="prof-hero__role">${rolLabel ? `<span class="tag tag--role">${u.esc(rolLabel)}</span>` : ""}<span class="muted">${u.esc(me.cargo || "")}</span></div>
            <div class="kpi__sub">🏥 ${u.esc(me.unidad || "Unidad de Buenas Prácticas Clínicas – UBPC")}</div>
          </div>
          <button class="btn btn--primary prof-hero__edit" id="editMe">✏️ Editar perfil</button>
        </div>
      </div>
      <div class="card" style="margin-bottom:1rem">
        <h3 class="card__title">Apariencia · Tema del portal</h3>
        <p class="card__hint">Elige la paleta de color y el modo claro u oscuro. Se aplica en todo el portal y se recuerda en este dispositivo.</p>
        ${U.theme ? U.theme.pickerHTML() : ""}
      </div>
      <div class="card" style="margin-bottom:1rem;border-left:5px solid var(--morado)">
        <h3 class="card__title">🎯 Meta institucional de cumplimiento</h3>
        <p class="card__hint">Un único valor para todo el portal (panel del Home, gauge institucional y comparaciones). Las evaluaciones nuevas la toman como meta por defecto.</p>
        <div class="btn-row" style="align-items:center;gap:.6rem;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:.3rem">
            <input type="number" id="metaInstInput" class="input" style="max-width:110px" min="1" max="100" value="${u.esc(U.coordStats.metaInstitucional())}">
            <strong>%</strong>
          </div>
          <button class="btn btn--primary" id="metaInstSave">💾 Guardar meta</button>
          <button class="btn btn--ghost" id="metaInstApply" title="Iguala la meta de todas las evaluaciones ya registradas">↻ Aplicar a todas las evaluaciones</button>
        </div>
        <p class="kpi__sub" style="margin-top:.5rem">Meta actual en uso: <strong>${u.esc(U.coordStats.metaInstitucional())}%</strong>.</p>
      </div>
      <div class="card" style="margin-bottom:1rem;border-left:5px solid var(--ok)">
        <h3 class="card__title">Guardado en este equipo</h3>
        <p class="card__hint">Todo lo que ingresas (tu nombre, foto, registros y configuración) se guarda automáticamente en este dispositivo. Para que el navegador <strong>no borre</strong> tus datos con el tiempo, mantén activada la protección.</p>
        <div id="cfg-storage" class="storage-row"><span class="muted">Comprobando estado del almacenamiento…</span></div>
        <p class="card__hint" style="margin-top:.6rem">💡 Consejo: exporta un respaldo cada cierto tiempo (abajo). Es tu copia de seguridad si cambias de navegador o equipo, o si limpias el historial.</p>
      </div>
      ${cloudCardHTML()}
      <div class="card" style="margin-bottom:1rem">
        <h3 class="card__title">🔒 Ingreso al portal</h3>
        <p class="card__hint">Si lo activas, al abrir el portal se pedirá tu <strong>correo y contraseña</strong> (los de la nube) antes de entrar. Si lo dejas apagado, entras rápido eligiendo tu perfil.</p>
        <label class="switch-row">
          <input type="checkbox" id="askPass" ${S().getConfig("pedirClaveIngreso", false) ? "checked" : ""}>
          <span class="switch"></span>
          <span>Pedir contraseña al abrir el portal</span>
        </label>
      </div>
      <div class="card" style="margin-bottom:1rem;border-left:5px solid var(--c-turquesa)">
        <h3 class="card__title">Datos de demostración</h3>
        <p class="card__hint">Carga un conjunto de datos de ejemplo (evaluaciones RNAO, documentos, reuniones, colaboraciones, capacitaciones, solicitudes, tablero, hitos y más) para ver el portal con contenido. <strong>Tu nombre y foto de perfil se conservan.</strong></p>
        <button class="btn btn--primary" id="loadDemo">✨ Cargar datos de ejemplo</button>
      </div>
      <div class="grid grid--2">
        <div class="card"><h3 class="card__title">Respaldo de datos</h3>
          <p class="card__hint">Exporta o restaura todos los registros del portal (formato JSON). ${lastBackup ? `<br><span class="muted">Último respaldo exportado: <strong>${lastBackup}</strong>.</span>` : `<br><span class="muted">Aún no has exportado un respaldo.</span>`}</p>
          <div class="btn-row">
            <button class="btn btn--primary" id="expJson">⬇️ Exportar respaldo</button>
            <button class="btn btn--ghost" id="impJson">⬆️ Importar respaldo</button>
          </div>
          <input type="file" id="impFile" accept="application/json" class="hidden">
        </div>
        <div class="card"><h3 class="card__title">Información del sistema</h3>
          <p class="card__hint">Versión de esquema: ${U.store.SCHEMA_VERSION}. Los registros históricos se conservan al modificar formularios.</p>
          <button class="btn btn--danger" id="resetAll">Restablecer datos (con confirmación)</button>
        </div>
      </div>`;
  }
  async function renderStorage() {
    const box = document.getElementById("cfg-storage");
    if (!box || !U.storage) return;
    const supported = await U.storage.supported();
    if (!supported) {
      box.innerHTML = `<span class="storage-badge storage-badge--warn">ⓘ Este navegador guarda los datos localmente, pero no permite marcarlos como protegidos. Exporta un respaldo con frecuencia.</span>`;
      return;
    }
    const persisted = await U.storage.isPersisted();
    if (persisted) {
      box.innerHTML = `<span class="storage-badge storage-badge--ok">✅ Protegido · el navegador no borrará automáticamente tus datos en este equipo.</span>`;
    } else {
      box.innerHTML = `<span class="storage-badge storage-badge--warn">⚠️ Sin protección · el navegador podría borrar los datos tras un tiempo sin usar el portal.</span>
        <button class="btn btn--primary btn--sm" id="protectBtn">🔒 Proteger mis datos</button>`;
      const b = document.getElementById("protectBtn");
      if (b) b.onclick = async () => {
        const ok = await U.storage.ensurePersist();
        ui().toast(ok ? "Datos protegidos en este equipo" : "El navegador no concedió la protección. Exporta un respaldo por seguridad.", ok ? "ok" : "warn");
        renderStorage();
      };
    }
  }

  function configBind() {
    const u = ui(); const me = U.auth.current();
    if (U.theme) U.theme.bindPicker(document);
    renderStorage();
    bindCloud();
    const askPass = document.getElementById("askPass");
    if (askPass) askPass.onchange = () => {
      S().setConfig("pedirClaveIngreso", askPass.checked);
      u.toast(askPass.checked ? "Se pedirá contraseña al entrar" : "Ingreso rápido activado (sin contraseña)", "ok");
    };
    // Meta institucional (valor único)
    const metaSave = document.getElementById("metaInstSave");
    if (metaSave) metaSave.onclick = () => {
      const v = Math.round(Number(document.getElementById("metaInstInput").value));
      if (!(v > 0 && v <= 100)) { u.toast("Ingresa una meta entre 1 y 100", "danger"); return; }
      S().setConfig("metaInstitucional", v);
      u.toast("Meta institucional guardada: " + v + "%", "ok");
      U.router.render();
    };
    const metaApply = document.getElementById("metaInstApply");
    if (metaApply) metaApply.onclick = () => {
      const v = Math.round(Number(document.getElementById("metaInstInput").value));
      if (!(v > 0 && v <= 100)) { u.toast("Ingresa una meta entre 1 y 100", "danger"); return; }
      const evals = S().all("evaluacionesRNAO");
      const indRnao = S().all("indicadores").filter(i => i.guia === "Lesiones por presión" && i.sentido === "Mayor es mejor").length;
      u.modal({
        title: "Aplicar meta a todas las evaluaciones",
        body: `<p class="narrativo">Se igualará la meta de las <strong>${evals.length}</strong> evaluación(es) RNAO${indRnao ? ` y de los <strong>${indRnao}</strong> indicador(es) de proceso de LPP` : ""} a <strong>${v}%</strong>, y quedará como meta institucional del portal. ¿Continuar?</p>`,
        footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>Aplicar ${v}%</button>`,
        onMount(m) {
          m.querySelector("[data-ok]").onclick = () => {
            S().setConfig("metaInstitucional", v);
            evals.forEach(e => S().update("evaluacionesRNAO", e.id, { meta: v }));
            if (U.indicadoresApi && U.indicadoresApi.aplicarMetaInst) U.indicadoresApi.aplicarMetaInst(v);
            u.closeModal();
            u.toast("Meta aplicada a evaluaciones e indicadores", "ok");
            U.router.render();
          };
        }
      });
    };
    document.getElementById("editMe").onclick = () => U.views.editPerfil(me.id, () => U.router.render());
    document.getElementById("expJson").onclick = () => {
      u.download("respaldo-ubpc-" + u.hoyISO() + ".json", S().exportJSON(), "application/json");
      S().setConfig("__lastBackup", new Date().toISOString());
      u.toast("Respaldo descargado. Guárdalo en un lugar seguro.", "ok");
    };
    document.getElementById("impJson").onclick = () => document.getElementById("impFile").click();
    document.getElementById("impFile").onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        let data; try { data = JSON.parse(r.result); } catch (err) { u.toast("Archivo inválido", "danger"); return; }
        u.confirmDelete("Esto reemplazará TODOS los datos actuales por el respaldo importado. ¿Continuar?", () => {
          try { S().importJSON(data); u.toast("Respaldo importado", "ok"); U.router.render(); }
          catch (err) { u.toast("No se pudo importar el respaldo", "danger"); }
        });
      };
      r.readAsText(f);
      e.target.value = "";
    };
    document.getElementById("resetAll").onclick = () =>
      u.confirmDelete("Esto eliminará TODOS los registros del portal. ¿Continuar?", () => { S().reset(); U.data.seedIfEmpty(); U.router.render(); });
    const demo = document.getElementById("loadDemo");
    if (demo) demo.onclick = () => u.confirmDelete("Esto reemplazará los datos actuales por un conjunto de ejemplo. ¿Continuar?", () => {
      U.demo.load(); u.toast("Datos de ejemplo cargados", "ok"); U.router.go("#/coord/home");
    });
  }

  /* ---------- Placeholder de módulos (se completan por etapas) ---------- */
  function moduloEnConstruccion(titulo, desc) {
    return () => `<div class="page-head"><h1>${titulo}</h1><p>${desc}</p></div>
      ${ui().empty("Módulo en implementación por etapas.", "Esta sección se está construyendo. La estructura de datos y trazabilidad ya está preparada.", "🛠️")}`;
  }

  U.coord = {
    default: "home",
    nav: NAV,
    views: {
      home,
      m1: moduloEnConstruccion("Apoyo y Mejora Continua", "Apoyo técnico, asesorías, intervenciones y procesos de mejora del cuidado."),
      m2: moduloEnConstruccion("Gestión Documental", "Protocolos, normas, procedimientos, manuales y documentos institucionales."),
      m3: moduloEnConstruccion("Programa RNAO", "Guías BPSO, línea base, seguimiento, Red Champion e índice de implementación."),
      m4: moduloEnConstruccion("Programa de Fortalecimiento", "Actividades, capacitación, EVI y reconocimientos."),
      m5: moduloEnConstruccion("Centro de Gestión, Articulación y Respaldo", "Reuniones, documentos, acuerdos, articulación y solicitudes de apoyo."),
      m6: moduloEnConstruccion("Norma Técnica 234", "Cumplimiento por unidad, semáforo, planes de mejora e informe A4."),
      m7: moduloEnConstruccion("Red de Colaboración UBPC", "Asesorías, visitas técnicas, cursos y colaboraciones institucionales."),
      solicitudes: moduloEnConstruccion("Solicitudes de apoyo técnico", "Consolidación y flujo de cierre de solicitudes al Referente Técnico."),
      usuarios, config
    },
    binders: {
      home: homeBind, usuarios: usuariosBind, config: configBind
    }
  };
})();
