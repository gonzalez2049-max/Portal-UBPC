/* ============================================================
   MÓDULOS 1, 2 y 5 — Coordinador (Fase 2)
   Se registran sobre U.coord definido en coordinator.js
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui, CAT = () => U.data.CAT, R = () => U.components.resource;

  function kpiStrip(items) {
    return `<div class="grid grid--kpi" style="margin-bottom:1.1rem">${items.map(i =>
      `<div class="card kpi ${i.kind ? "kpi--" + i.kind : ""}"><div class="kpi__label">${ui().esc(i.label)}</div>
       <div class="kpi__value">${i.value}</div><div class="kpi__sub">${ui().esc(i.sub)}</div></div>`).join("")}</div>`;
  }
  function solicitarAction(modulo, mkPrefill) {
    return { ico: "📨", title: "Solicitar intervención técnica",
      fn: (rec, refresh) => U.solicitudes.crearDesde(modulo, mkPrefill(rec), refresh) };
  }

  /* ===================== MÓDULO 1 — APOYO Y MEJORA CONTINUA ===================== */
  const M1_TABS = [
    { key: "procesos", label: "Procesos de apoyo" },
    { key: "nt234", label: "Norma Técnica 234" }
  ];
  function m1(params) {
    const tab = (params && params.tab) || "procesos";
    return `<div class="page-head"><h1>Apoyo y Mejora Continua</h1>
      <p>Apoyo técnico, asesorías, intervenciones y procesos de mejora del cuidado.</p></div>
      ${R().tabsBar("coord", "m1", M1_TABS, tab)}<div id="m1-tab"></div>`;
  }
  function m1Bind(main, params) {
    const tab = (params && params.tab) || "procesos";
    const box = document.getElementById("m1-tab");
    if (tab === "nt234") { U.nt234Embed(box, params); return; }
    box.innerHTML = `<div id="m1-kpi"></div><div id="m1-body"></div>`;
    procesosApoyo();
  }
  function procesosApoyo() {
    const list = S().all("apoyoMejora");
    const fin = list.filter(a => /finaliz/i.test(a.estado || "")).length;
    const unidades = new Set([].concat(...list.map(a => String(a.unidad || "").split(/\s*,\s*/).filter(Boolean)))).size;
    document.getElementById("m1-kpi").innerHTML = R().secHead("📌", "Resumen de indicadores", "Procesos de apoyo técnico de la UBPC") + kpiStrip([
      { label: "Procesos apoyados", value: list.length, sub: list.length ? "Registrados en total" : "Aún sin procesos", kind: "info" },
      { label: "Unidades apoyadas", value: unidades, sub: unidades ? "Con apoyo registrado" : "Sin unidades aún", kind: "ok" },
      { label: "En desarrollo", value: list.length - fin, sub: "Procesos activos", kind: "warn" },
      { label: "Finalizados", value: fin, sub: "Procesos concluidos", kind: "ok" }
    ]);
    R().mount(document.getElementById("m1-body"), {
      dash: { date: r => r.fecha || r.fechaCreacion, dateLabel: "fecha de registro", estado: "estado", unidad: "unidad", charts: ["mes", "avance", "unidad"], avanceTitle: "Avance de los procesos", finLab: "finalizados", labels: { fin: "Finalizados", curso: "En desarrollo / curso", pend: "Pendientes" } },
      collection: "apoyoMejora", title: "Proceso de apoyo", icon: "🤝",
      hint: "Registra el apoyo técnico, la intervención y el resultado por unidad.",
      newLabel: "Nuevo proceso",
      filters: [{ key: "estado", label: "Estado" }, { key: "unidad", label: "Unidad" }],
      emptyMsg: "Aún no hay procesos de apoyo registrados.",
      columns: [
        { key: "unidad", label: "Unidad" },
        { key: "responsable", label: "Responsable" },
        { key: "problema", label: "Problema o necesidad" },
        { key: "resultado", label: "Resultado" },
        { key: "estado", label: "Estado", badge: true }
      ],
      fields: [
        { name: "responsable", label: "Responsable", required: true },
        { name: "unidad", label: "Unidad(es)", type: "multi", options: CAT().unidades, placeholder: "+ Agregar unidad…", required: true, hint: "Puedes agregar varias unidades." },
        { name: "problema", label: "Problema o necesidad", type: "textarea", full: true },
        { name: "intervencion", label: "Intervención realizada", type: "textarea", full: true },
        { name: "resultado", label: "Resultado", type: "textarea", full: true },
        { name: "proximaAccion", label: "Próxima acción", full: true },
        { name: "estado", label: "Estado", type: "select", options: ["Pendiente", "En desarrollo", "En curso", "Finalizado"] },
        { name: "respaldo", label: "Respaldo (documento/enlace)", full: true }
      ],
      defaults: () => ({ estado: "En desarrollo" }),
      detail: (rec) => detalleGenerico("Proceso de apoyo", rec, [
        ["Unidad", rec.unidad], ["Responsable", rec.responsable], ["Estado", ui().estadoBadge(rec.estado), true],
        ["Problema o necesidad", rec.problema], ["Intervención realizada", rec.intervencion],
        ["Resultado", rec.resultado], ["Próxima acción", rec.proximaAccion], ["Respaldo", rec.respaldo]
      ]),
      rowActions: [solicitarAction("Apoyo y Mejora Continua", r => ({
        titulo: "Apoyo en " + (r.unidad || "unidad"), unidad: String(r.unidad || "").split(/\s*,\s*/)[0], descripcion: r.problema || "" }))],
      afterSave: () => procesosApoyo()
    });
  }

  /* ===================== MÓDULO 2 — GESTIÓN DOCUMENTAL ===================== */
  const M2_TABS = [
    { key: "documentos", label: "Documentos institucionales" },
    { key: "protocolos", label: "Control de protocolos" },
    { key: "docs", label: "Documentos de trabajo" },
    { key: "generador", label: "Generador de código" },
    { key: "reuniones", label: "Reuniones" },
    { key: "respaldos", label: "Respaldos" }
  ];
  function m2(params) {
    const tab = (params && params.tab) || "documentos";
    return `<div class="page-head"><h1>Gestión Documental</h1>
      <p>Protocolos, normas, procedimientos, manuales, documentos institucionales, reuniones y respaldos. Códigos automáticos y permanentes.</p></div>
      ${R().tabsBar("coord", "m2", M2_TABS, tab)}
      <div id="m2-body"></div>`;
  }
  function m2Bind(main, params) {
    const tab = (params && params.tab) || "documentos";
    const box = document.getElementById("m2-body");
    if (tab === "docs") { U.docsEditor.mount(box, params); return; }
    if (tab === "protocolos") protocolosTab(box);
    else if (tab === "generador") generadorTab(box);
    else if (tab === "reuniones") m5Reuniones(box);
    else if (tab === "respaldos") m5Respaldos(box);
    else documentosTab(box);
  }

  /* ===================== GENERADOR DE CÓDIGO INTERNO =====================
     Entrega el próximo código correlativo REAL (avanza el contador, igual que
     al crear en el portal), para usarlo en documentos trabajados fuera del
     sistema y mantener coherencia y correlación. Cada código queda registrado. */
  const GEN_FAMILIAS = [
    { key: "documentos", label: "Documento institucional (UBPC-DOC)" },
    { key: "informesTec", label: "Informe técnico (UBPC-INF)" },
    { key: "auditorias", label: "Informe de auditoría (UBPC-AUD)" },
    { key: "recursosEdu", label: "Material educativo (UBPC-EDU)" },
    { key: "fichasTec", label: "Ficha técnica / instrumento (UBPC-FIC)" },
    { key: "presentaciones", label: "Presentación / material (UBPC-PPT)" },
    { key: "protocolosEnf", label: "Protocolo de enfermería · control (UBPC-PRO)" },
    { key: "planesIntervencion", label: "Plan de intervención RNAO (UBPC-PIN)" },
    { key: "reuniones", label: "Acta / Reunión (UBPC-REU)" },
    { key: "acuerdos", label: "Acuerdo (UBPC-ACU)" },
    { key: "actividades", label: "Capacitación (UBPC-CAP)" },
    { key: "colaboraciones", label: "Colaboración (UBPC-COL)" }
  ];
  // Accesos rápidos: lo que más se registra, con Material educativo destacado
  const GEN_RAPIDOS = [
    { key: "recursosEdu", ic: "🎓", l: "Material educativo", c: "#7a5cd0" },
    { key: "documentos", ic: "📄", l: "Documento", c: "#176ac0" },
    { key: "informesTec", ic: "📊", l: "Informe técnico", c: "#0f8f83" },
    { key: "auditorias", ic: "🔍", l: "Auditoría", c: "#e0912f" },
    { key: "presentaciones", ic: "🖥️", l: "Presentación", c: "#c0447a" },
    { key: "fichasTec", ic: "📋", l: "Ficha / instrumento", c: "#5f7d76" }
  ];
  const EDU_TIPOS = ["Infografía", "Afiche", "Tríptico / díptico", "Video / cápsula", "Presentación educativa", "Manual / guía de bolsillo", "Material para pacientes y familia", "Caso clínico / simulación", "Evaluación / pre-post test", "Otro"];
  const EDU_PUBLICO = ["Funcionarios clínicos", "Jefaturas", "Técnicos (TENS)", "Pacientes y familia", "Estudiantes", "Comunidad hospitalaria"];
  const hoyISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  function generadorTab(box, famInicial) {
    const u = ui();
    const fam0 = famInicial || box.dataset.genFam || "documentos";
    const otrosOpts = GEN_FAMILIAS.filter(f => !GEN_RAPIDOS.some(r => r.key === f.key)).map(f => `<option value="${f.key}" ${f.key === fam0 ? "selected" : ""}>${u.esc(f.label)}</option>`).join("");
    // Recordatorio del mes: cuántos materiales educativos se han registrado
    const now = new Date(), ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
    const MES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"][now.getMonth()];
    const cods = S().all("codigosInternos");
    const eduMes = cods.filter(c => c.familia === "recursosEdu" && String(c.fecha || "").slice(0, 7) === ym).length;
    const eduAnio = cods.filter(c => c.familia === "recursosEdu" && String(c.fecha || "").slice(0, 4) === String(now.getFullYear())).length;
    const recordatorio = eduMes
      ? `<div class="gen-rec gen-rec--ok">🎓 <span><b>${eduMes}</b> material${eduMes === 1 ? "" : "es"} educativo${eduMes === 1 ? "" : "s"} registrado${eduMes === 1 ? "" : "s"} en ${MES} · <b>${eduAnio}</b> en el año. Se suman solos al Reporte Consolidado.</span></div>`
      : `<div class="gen-rec">🎓 <span><b>Aún no registras material educativo en ${MES}.</b> ¿Hiciste alguna infografía, afiche, cápsula, video o material para pacientes? Regístralo aunque sea de días anteriores: puedes elegir la fecha real.</span>
         <button class="btn btn--primary btn--sm" data-genfam="recursosEdu">Registrar material educativo</button></div>`;
    box.innerHTML = `
      ${recordatorio}
      <div class="card" style="border-left:5px solid var(--morado);margin-bottom:1rem">
        <h3 class="card__title">🔢 Generar código interno</h3>
        <p class="card__hint">Para documentos y materiales trabajados <strong>fuera del portal</strong>. El correlativo es el mismo del portal, así no se repiten códigos.</p>
        <div class="gen-rap__t">¿Qué vas a registrar?</div>
        <div class="gen-rap">${GEN_RAPIDOS.map(r => `<button type="button" class="gen-rap__b ${r.key === fam0 ? "is-on" : ""}" data-genfam="${r.key}" style="--gc:${r.c}"><span>${r.ic}</span>${u.esc(r.l)}</button>`).join("")}
          <select class="gen-rap__otros" id="gen-otros" title="Otros registros"><option value="">➕ Otros…</option>${otrosOpts}</select>
          <input type="hidden" id="gen-fam" value="${fam0}"></div>
        <div class="form-grid">
          <div class="field"><label for="gen-tipo" id="gen-tipo-l">Tipo de documento</label>
            <select id="gen-tipo" class="select"></select></div>
          <div class="field"><label for="gen-fecha">Fecha de elaboración</label>
            <input id="gen-fecha" type="date" class="input" value="${hoyISO()}" max="${hoyISO()}"></div>
          <div class="field" style="grid-column:1/-1"><label for="gen-nombre" id="gen-nombre-l">Nombre del documento</label>
            <input id="gen-nombre" class="input" placeholder="Ej: Protocolo de manejo de accesos vasculares"></div>
          <div class="field gen-edu"><label for="gen-pub">Público objetivo</label>
            <select id="gen-pub" class="select"><option value="">—</option>${EDU_PUBLICO.map(x => `<option>${u.esc(x)}</option>`).join("")}</select></div>
          <div class="field gen-edu"><label for="gen-uni">Unidad / servicio</label>
            <select id="gen-uni" class="select"><option value="">—</option>${(CAT().unidades || []).map(x => `<option>${u.esc(x)}</option>`).join("")}</select></div>
          <div class="field gen-edu"><label for="gen-link">Enlace al material (opcional)</label>
            <input id="gen-link" class="input" placeholder="Drive, Canva, YouTube…"></div>
          <div class="field"><label for="gen-resp">Responsable</label>
            <input id="gen-resp" class="input" value="${u.esc((U.auth.current() || {}).nombre || "")}"></div>
        </div>
        <div class="gen-preview" id="gen-preview"></div>
        <div class="btn-row" style="margin-top:.7rem">
          <button class="btn btn--primary" id="gen-btn">🔢 Generar código</button>
        </div>
      </div>
      <div class="section__head"><div><h3 class="section__title">Códigos generados</h3>
        <p class="section__hint">Registro completo de los códigos UBPC emitidos, dentro y fuera del portal.</p></div></div>
      <div id="gen-filtros" class="gen-fil"></div>
      <div id="gen-list"></div>`;

    const famSel = box.querySelector("#gen-fam");
    const prevEl = box.querySelector("#gen-preview");
    const tipoSel = box.querySelector("#gen-tipo");
    const paintFam = () => {
      const edu = famSel.value === "recursosEdu";
      box.dataset.genFam = famSel.value;
      const tipos = edu ? EDU_TIPOS : CAT().tiposDocumento;
      tipoSel.innerHTML = tipos.map(t => `<option>${u.esc(t)}</option>`).join("");
      box.querySelector("#gen-tipo-l").textContent = edu ? "Tipo de material educativo" : "Tipo de documento";
      box.querySelector("#gen-nombre-l").textContent = edu ? "Nombre o tema del material" : "Nombre del documento";
      box.querySelector("#gen-nombre").placeholder = edu ? "Ej: Infografía prevención de caídas" : "Ej: Protocolo de manejo de accesos vasculares";
      box.querySelectorAll(".gen-edu").forEach(f => f.style.display = edu ? "" : "none");
      box.querySelectorAll(".gen-rap__b").forEach(b => b.classList.toggle("is-on", b.dataset.genfam === famSel.value));
      const ot = box.querySelector("#gen-otros"), esOtro = !GEN_RAPIDOS.some(r => r.key === famSel.value);
      ot.value = esOtro ? famSel.value : ""; ot.classList.toggle("is-on", esOtro);
      const code = S().peekCode(famSel.value);
      prevEl.innerHTML = `Próximo código disponible: <span class="gen-code">${u.esc(code || "—")}</span>`;
    };
    box.querySelector("#gen-otros").onchange = (e) => { if (e.target.value) { famSel.value = e.target.value; paintFam(); box.querySelector("#gen-nombre").focus(); } else paintFam(); };
    box.querySelectorAll("[data-genfam]").forEach(b => b.onclick = () => {
      famSel.value = b.dataset.genfam; paintFam();
      if (b.closest(".gen-rec")) box.querySelector(".card").scrollIntoView({ behavior: "smooth", block: "start" });
      box.querySelector("#gen-nombre").focus();
    });
    paintFam();

    box.querySelector("#gen-btn").onclick = () => {
      const fam = famSel.value, edu = fam === "recursosEdu";
      const nombre = box.querySelector("#gen-nombre").value.trim();
      if (!nombre) { u.toast(edu ? "Indica el nombre o tema del material" : "Indica el nombre del documento", "danger"); return; }
      const f = box.querySelector("#gen-fecha").value || hoyISO();
      const codigo = S().nextCode(fam);
      if (!codigo) { u.toast("No se pudo generar el código", "danger"); return; }
      const rec = {
        codigo, familia: fam,
        familiaLabel: (GEN_FAMILIAS.find(x => x.key === fam) || {}).label || fam,
        tipo: tipoSel.value,
        nombre, responsable: box.querySelector("#gen-resp").value.trim(),
        // Fecha real de elaboración (permite registrar después), a mediodía para no cambiar de día por zona horaria
        fecha: f === hoyISO() ? new Date().toISOString() : new Date(f + "T12:00:00").toISOString()
      };
      if (edu) Object.assign(rec, { publico: box.querySelector("#gen-pub").value, unidad: box.querySelector("#gen-uni").value, enlace: box.querySelector("#gen-link").value.trim() });
      S().insert("codigosInternos", rec);
      u.toast("Código generado: " + codigo, "ok");
      generadorTab(box, fam); // redibuja (actualiza recordatorio, preview y lista)
      setTimeout(() => { const pv = box.querySelector("#gen-preview"); if (pv) pv.innerHTML = `Último código generado: <span class="gen-code gen-code--new">${u.esc(codigo)}</span> <button class="btn btn--ghost btn--sm" data-copy="${u.esc(codigo)}">📋 Copiar</button>`; bindCopy(box); }, 30);
    };

    renderGenLista(box);
    bindCopy(box);
  }
  function bindCopy(box) {
    box.querySelectorAll("[data-copy]").forEach(b => b.onclick = () => {
      const txt = b.dataset.copy;
      const done = () => ui().toast("Código copiado: " + txt, "ok");
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
      else fallbackCopy(txt, done);
    });
  }
  function fallbackCopy(txt, done) {
    try { const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); done(); } catch (e) { ui().toast("No se pudo copiar automáticamente: " + txt, "warn"); }
  }
  /* Registro COMPLETO de códigos: los del generador + todos los que el portal asignó
     al crear registros (documentos, documentos de trabajo, actas, capacitaciones…)
     + los correlativos emitidos que ya no tienen registro asociado. */
  const ORIGEN_COL = { documentos: "Documentos institucionales", docsTrabajo: "Documentos de trabajo", reuniones: "Reuniones / actas", acuerdos: "Acuerdos",
    actividades: "Capacitación", colaboraciones: "Red de colaboración", accionesRNAO: "Acciones RNAO", edicionesEVI: "Boletín EVI", edicionesEVIClinico: "EVI Clínico",
    entrenamientoBPSO: "Entrenamiento BPSO", planesIntervencion: "Planes de intervención RNAO", protocolosEnf: "Control de protocolos", evidenciaSemana: "Evidencia de la semana",
    kanban: "Tareas", solicitudes: "Enlace con el Referente", articulaciones: "Articulaciones", planesOperativos: "Planes operativos", rondasClinicas: "Rondas Clínicas UBPC" };
  const PREF_LABEL = { DOC: "Documento", INF: "Informe técnico", AUD: "Auditoría", EDU: "Material educativo", FIC: "Ficha / instrumento", PPT: "Presentación",
    PRO: "Protocolo enfermería", PIN: "Plan intervención RNAO", REU: "Acta / reunión", ACU: "Acuerdo", CAP: "Capacitación", COL: "Colaboración",
    EVI: "Boletín EVI", EVIC: "EVI Clínico", SOL: "Solicitud", TAR: "Tarea", ENT: "Entrenamiento BPSO", ACC: "Acción RNAO", EVA: "Evidencia", ART: "Articulación", RON: "Ronda clínica" };
  const RX_COD = /^UBPC-([A-Z]+)-(\d{4})-(\d{3,})$/;
  function registroCodigos() {
    const out = [], vistos = new Set();
    S().all("codigosInternos").forEach(r => { if (!r.codigo) return; vistos.add(r.codigo); out.push(Object.assign({ origen: "Generador de código", gen: true }, r)); });
    (S().collections || []).forEach(col => {
      if (/^(codigosInternos|config|usuarios)$/.test(col)) return;
      S().all(col).forEach(r => {
        const c = String(r.codigo || "").trim(); if (!RX_COD.test(c) || vistos.has(c)) return; vistos.add(c);
        out.push({ id: r.id, codigo: c, col, origen: ORIGEN_COL[col] || col,
          nombre: nombreReg(col, r),
          tipo: r.tipoDocumento || r.tipo || "", responsable: r.responsable || r.elaboradoPor || r.creadoPor || "",
          fecha: r.fecha || r.fechaEnvio || r.fechaElaboracion || r.fechaCreacion || "" });
      });
    });
    // Correlativos emitidos sin registro (p. ej. un borrador que se eliminó): quedan a la vista.
    const seq = (S().raw && S().raw().__seq) || {};
    Object.keys(seq).forEach(k => {
      const m = /^([A-Z]+)-(\d{4})$/.exec(k); if (!m) return;
      for (let n = 1; n <= Number(seq[k]) || 0; n++) {
        const c = `UBPC-${m[1]}-${m[2]}-${String(n).padStart(3, "0")}`;
        if (!vistos.has(c)) out.push({ codigo: c, origen: "Sin registro asociado", sinReg: true, nombre: "", fecha: "" });
      }
    });
    return out;
  }
  // Nombre legible según el módulo (EVI muestra solo la edición, no todo el contenido).
  function nombreReg(col, r) {
    if (col === "edicionesEVI") return "Boletín EVI · Edición N.º " + (r.numeroEdicion || "s/n") + (r.version ? " · v" + r.version : "");
    if (col === "edicionesEVIClinico") return "EVI Clínico · Boletín N.º " + (r.numeroEdicion || "s/n") + (r.titulo ? " · " + r.titulo : "");
    if (col === "acuerdos") return r.compromiso ? "Acuerdo: " + r.compromiso : "";
    return r.titulo || r.nombre || r.actividad || r.tema || r.asunto || r.compromiso || r.problema || r.institucion || r.unidad || "";
  }
  const RUTA_COL = { documentos: "#/coord/m2?tab=documentos", docsTrabajo: "#/coord/m2?tab=docs", protocolosEnf: "#/coord/m2?tab=protocolos",
    reuniones: "#/coord/m2?tab=reuniones", acuerdos: "#/coord/m2?tab=reuniones", colaboraciones: "#/coord/m2?tab=respaldos",
    edicionesEVI: "#/coord/m4?tab=evi", edicionesEVIClinico: "#/coord/m4?tab=evi", entrenamientoBPSO: "#/coord/m4?tab=capbpso", actividades: "#/coord/m4?tab=capbpso",
    planesIntervencion: "#/coord/m3?tab=planes", accionesRNAO: "#/coord/m3", solicitudes: "#/coord/enlace", planesOperativos: "#/coord/m3?tab=planes&fmt=cuadro", rondasClinicas: "#/coord/m1?tab=nt234&sub=rondas" };
  const CAMPOS_OCULTOS = /^(id|codigo|_.*|creado.*|actualizado.*|modificado.*|fechaCreacion|fechaModificacion|esquemaVersion|updatedAt|createdAt|year|evidencias|historial|owner.*|sync.*)$/i;
  const ETQ = { compromiso: "Compromiso", responsable: "Responsable", plazo: "Plazo", estado: "Estado", reunionOrigen: "Reunión de origen", observaciones: "Observaciones",
    numeroEdicion: "N.º de edición", version: "Versión", fechaEnvio: "Fecha de envío", titulo: "Título", tema: "Tema", fecha: "Fecha", nombre: "Nombre", tipo: "Tipo",
    enlace: "Enlace", mensajeClave: "Mensaje clave", publico: "Público", unidad: "Unidad", objetivo: "Temas y acuerdos", lugar: "Lugar", evidenciaOrigen: "Evidencia de origen" };
  function verCodigo(box, r) {
    const u = ui();
    const rec = r.col ? S().get(r.col, r.id) : null;
    const filas = rec ? Object.keys(rec).filter(k => !CAMPOS_OCULTOS.test(k) && rec[k] !== "" && rec[k] != null && typeof rec[k] !== "object").map(k =>
      `<tr><th style="text-align:left;width:34%;font-weight:600">${u.esc(ETQ[k] || k)}</th><td>${u.esc(String(rec[k]).slice(0, 300))}</td></tr>`).join("") : "";
    const extra = rec && rec.evidencias && rec.evidencias.length ? `<p class="muted" style="margin:.3rem 0 0">Contiene ${rec.evidencias.length} evidencia(s) en la edición.</p>` : "";
    const vacio = !rec || !filas || !r.nombre; // sin contenido propio (solo responsable/plazo o nada)
    const ruta = r.col && RUTA_COL[r.col];
    u.modal({ title: "Código " + r.codigo,
      body: `<p style="margin:0 0 .5rem"><b>Origen:</b> ${u.esc(r.origen)}${ruta ? ` · <a href="${ruta}" data-ir>Ir al módulo →</a>` : ""}</p>
        ${r.sinReg ? `<p>Este correlativo se emitió, pero su registro ya no existe (se eliminó o nunca se guardó). Puedes dejarlo como constancia; el número no se reutiliza.</p>`
          : vacio ? `<div class="gen-rec" style="margin:0 0 .5rem">⚠️ <span>Este registro está <b>vacío</b>: tiene código, pero no tiene contenido (título, compromiso o edición). Si no corresponde a nada, puedes eliminarlo.</span></div>${filas ? `<div class="table-wrap"><table class="tbl">${filas}</table></div>` : ""}`
          : `<div class="table-wrap"><table class="tbl">${filas}</table></div>${extra}`}`,
      footer: `${r.col && rec ? `<button class="btn ${vacio ? "btn--danger" : "btn--ghost"}" data-delreg>🗑️ Eliminar registro</button>` : ""}<button class="btn btn--primary" data-cerrar>Cerrar</button>`,
      onMount: m => {
        m.querySelector("[data-cerrar]").onclick = () => u.closeModal();
        const ir = m.querySelector("[data-ir]"); if (ir) ir.onclick = () => u.closeModal();
        const d = m.querySelector("[data-delreg]");
        if (d) d.onclick = () => { u.closeModal(); u.confirmDelete(vacio ? "¿Eliminar este registro vacío? El código queda como constancia." : `¿Eliminar este registro de «${r.origen}»? Se borra también en su módulo.`, () => { S().remove(r.col, r.id); u.toast("Registro eliminado", "ok"); renderGenLista(box); }); };
      } });
  }
  function prefDe(c) { const m = RX_COD.exec(c || ""); return m ? m[1] : ""; }
  function renderGenLista(box) {
    const u = ui();
    const el = box.querySelector("#gen-list");
    const all = registroCodigos().sort((a, b) => String(b.codigo).localeCompare(String(a.codigo)) );
    // Orden: año y correlativo descendente dentro de cada familia, mostrando primero lo más reciente
    all.sort((a, b) => { const ma = RX_COD.exec(a.codigo) || [], mb = RX_COD.exec(b.codigo) || []; return (mb[2] || "").localeCompare(ma[2] || "") || String(b.fecha || "").localeCompare(String(a.fecha || "")) || (Number(mb[3]) - Number(ma[3])); });
    const fil = box.dataset.genFil || "", q = (box.dataset.genQ || "").toLowerCase();
    const fe = box.querySelector("#gen-filtros");
    if (fe) {
      const cnt = {}; all.forEach(r => { const p = prefDe(r.codigo); cnt[p] = (cnt[p] || 0) + 1; });
      const nSin = all.filter(r => r.sinReg).length;
      fe.innerHTML = all.length ? `<input class="input gen-fil__q" id="gen-q" placeholder="🔎 Buscar código o nombre…" value="${u.esc(box.dataset.genQ || "")}">
        <button class="gen-fil__b ${!fil ? "is-on" : ""}" data-genfil="">Todos <b>${all.length}</b></button>` + Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map(p =>
        `<button class="gen-fil__b ${fil === p ? "is-on" : ""}" data-genfil="${p}">${u.esc(PREF_LABEL[p] || p)} <b>${cnt[p]}</b></button>`).join("")
        + (nSin ? `<button class="gen-fil__b ${fil === "__sin" ? "is-on" : ""}" data-genfil="__sin" title="Correlativos emitidos cuyo registro ya no existe">Sin registro <b>${nSin}</b></button>` : "") : "";
      fe.querySelectorAll("[data-genfil]").forEach(b => b.onclick = () => { box.dataset.genFil = b.dataset.genfil; renderGenLista(box); });
      const qi = fe.querySelector("#gen-q"); if (qi) qi.oninput = () => { box.dataset.genQ = qi.value; clearTimeout(qi._t); qi._t = setTimeout(() => { renderGenLista(box); const n = box.querySelector("#gen-q"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
    }
    let list = fil === "__sin" ? all.filter(r => r.sinReg) : fil ? all.filter(r => prefDe(r.codigo) === fil) : all;
    if (q) list = list.filter(r => (r.codigo + " " + (r.nombre || "") + " " + (r.responsable || "") + " " + r.origen).toLowerCase().includes(q));
    if (!all.length) { el.innerHTML = u.empty("Aún no hay códigos emitidos.", "Genera el primero arriba o crea un documento en el portal.", "🔢"); return; }
    el.innerHTML = `<p class="section__hint" style="margin:.2rem 0 .5rem">Incluye <b>todos</b> los códigos UBPC: los generados aquí, los asignados por el portal al crear documentos y registros, y los correlativos emitidos que ya no tienen registro.</p>
      <div class="table-wrap"><table class="tbl"><thead><tr>
      <th>Código</th><th>Documento / material</th><th class="center">Tipo</th><th class="center">Origen</th><th class="center">Responsable</th><th class="center">Fecha</th><th></th></tr></thead><tbody>
      ${list.length ? list.map(r => `<tr${r.sinReg ? ' style="opacity:.75"' : ""}>
        <td style="white-space:nowrap"><span class="mono"><strong>${u.esc(r.codigo)}</strong></span></td>
        <td>${r.sinReg ? `<span class="muted">Código emitido · el registro asociado se eliminó o nunca se guardó</span>` : r.nombre ? u.esc(r.nombre) : `<span class="gen-vacio">⚠️ Registro sin datos</span> <button class="btn btn--ghost btn--sm" data-genver="${u.esc(r.codigo)}">Ver / eliminar</button>`}${r.familia === "recursosEdu" && (r.publico || r.unidad) ? `<div class="kpi__sub">${u.esc([r.publico, r.unidad].filter(Boolean).join(" · "))}</div>` : ""}${r.enlace ? ` <a href="${u.esc(r.enlace)}" target="_blank" rel="noopener" title="Abrir material">📎</a>` : ""}</td>
        <td class="center">${r.tipo ? tipoDocChip(r.tipo, u) : "—"}</td>
        <td class="center"><span class="badge badge--${r.gen ? "info" : r.sinReg ? "neutral" : "ok"}">${u.esc(r.origen)}</span></td>
        <td class="center">${u.esc(r.responsable || "—")}</td>
        <td class="center" style="white-space:nowrap">${r.fecha ? u.fechaCL(r.fecha) : "—"}</td>
        <td class="right"><div class="btn-row" style="justify-content:flex-end">
          <button class="btn-icon" data-copy="${u.esc(r.codigo)}" title="Copiar código">📋</button>
          ${r.gen ? `<button class="btn-icon" data-gendel="${r.id}" title="Eliminar del registro">🗑️</button>` : `<button class="btn-icon" data-genver="${u.esc(r.codigo)}" title="Ver qué es y dónde está">👁️</button>`}</div></td></tr>`).join("")
        : `<tr><td colspan="7" class="center muted">Ningún código coincide con la búsqueda.</td></tr>`}
      </tbody></table></div>`;
    el.querySelectorAll("[data-genver]").forEach(b => b.onclick = () => { const r = all.find(x => x.codigo === b.dataset.genver); if (r) verCodigo(box, r); });
    el.querySelectorAll("[data-gendel]").forEach(b => b.onclick = () =>
      u.confirmDelete("¿Quitar este código del registro? (No revierte el contador correlativo.)", () => { S().remove("codigosInternos", b.dataset.gendel); renderGenLista(box); bindCopy(box); }));
    bindCopy(box);
  }

  /* ---------- Control de protocolos de enfermería ---------- */
  const VIGENCIAS = ["6 meses", "1 año", "2 años", "3 años", "4 años", "5 años"];
  const VIG_MESES = { "6 meses": 6, "1 año": 12, "2 años": 24, "3 años": 36, "4 años": 48, "5 años": 60 };
  const FORMATO_OPC = ["Vigente", "Actualizado", "En revisión", "Por vencer", "Obsoleto"];
  const FORMATO_BADGE = { "Vigente": "ok", "Actualizado": "ok", "En revisión": "warn", "Por vencer": "warn", "Obsoleto": "danger" };
  function proximaRevision(rec) {
    const mo = VIG_MESES[rec.vigencia]; if (!mo || !rec.fecha) return null;
    const d = new Date(rec.fecha); if (isNaN(d)) return null;
    d.setMonth(d.getMonth() + mo); d.setHours(0, 0, 0, 0); return d;
  }
  function revisionInfo(rec) {
    const d = proximaRevision(rec); if (!d) return null;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dias = Math.round((d - today) / 86400000);
    return { d, dias, vencido: dias < 0, porVencer: dias >= 0 && dias <= 90 };
  }
  function respElab(rec) {
    const arr = (rec.responsablesElab && rec.responsablesElab.length) ? rec.responsablesElab : (rec.responsable ? [{ nombre: rec.responsable }] : []);
    return arr.map(x => x.nombre + (x.cargo ? " (" + x.cargo + ")" : "")).join(" · ") || "—";
  }
  function protRespRow(r) {
    const u = ui(); r = r || {};
    return `<tr data-rrow>
      <td><input class="input input--sm" data-f="nombre" value="${u.esc(r.nombre || "")}" placeholder="Nombre"></td>
      <td><input class="input input--sm" data-f="cargo" value="${u.esc(r.cargo || "")}" placeholder="Cargo / estamento"></td>
      <td class="pf-rep__x"><button type="button" class="btn-icon" data-rrm title="Quitar">🗑️</button></td></tr>`;
  }
  function protRespHTML(rows) {
    rows = (rows && rows.length) ? rows : [{}];
    return `<div class="field" style="grid-column:1/-1">
      <label>Responsables de la elaboración</label>
      <div class="kpi__sub" style="margin-bottom:.35rem">Agrega una o más personas que elaboraron el protocolo, con su cargo o estamento.</div>
      <div class="pf-rep" id="prot-resp"><div class="table-wrap"><table class="tbl pf-rep__t"><thead><tr>
        <th>Nombre</th><th>Cargo / estamento</th><th></th></tr></thead>
        <tbody>${rows.map(protRespRow).join("")}</tbody></table></div>
        <button type="button" class="btn btn--ghost btn--sm" id="prot-addresp">+ Agregar responsable</button></div></div>`;
  }
  function protocoloDetalle(rec) {
    const u = ui(); const ri = revisionInfo(rec);
    const revTxt = ri ? (u.fechaCL(ri.d) + " · " + (ri.vencido ? "Vencido" : ri.porVencer ? "Por vencer (" + ri.dias + " días)" : "Vigente")) : "—";
    detalleGenerico("Protocolo de enfermería", rec, [
      ["Código", `<span class="mono">${u.esc(rec.codigo || "—")}</span>`, true],
      ["Protocolo", rec.nombre], ["Unidad", rec.unidad], ["Versión", "v" + (rec.version || "1")],
      ["Fecha", u.fechaCL(rec.fecha)], ["Vigencia", rec.vigencia],
      ["Próxima revisión / modificación", revTxt, true],
      ["Estado del formato (Coordinación)", u.estadoBadge(rec.estadoFormato), true],
      ["Responsables de la elaboración", respElab(rec)], ["Ubicación / respaldo", rec.ubicacion],
      ["Observaciones", rec.observaciones]
    ]);
  }
  function protocolosTab(box) {
    const u = ui();
    const list = S().all("protocolosEnf");
    const venc = list.filter(r => { const ri = revisionInfo(r); return ri && ri.vencido; }).length;
    const porV = list.filter(r => { const ri = revisionInfo(r); return ri && !ri.vencido && ri.porVencer; }).length;
    const obs = list.filter(r => r.estadoFormato === "Obsoleto").length;
    const kpiC = (n, lab, kind) => `<div class="card kpi kpi--${kind}"><div class="kpi__label">${u.esc(lab)}</div><div class="kpi__value">${n}</div></div>`;
    box.innerHTML = `<div class="grid grid--kpi" style="margin-bottom:1rem">
        ${kpiC(list.length, "Protocolos registrados", "info")}
        ${kpiC(porV, "Por vencer (≤90 días)", porV ? "warn" : "ok")}
        ${kpiC(venc, "Con revisión vencida", venc ? "danger" : "ok")}
        ${kpiC(obs, "Marcados obsoletos", obs ? "danger" : "ok")}
      </div><div id="prot-res"></div>`;
    R().mount(document.getElementById("prot-res"), {
      dash: { date: "fecha", dateLabel: "fecha de emisión", estado: "estadoFormato", unidad: "unidad", tipo: "vigencia", tipoLabel: "vigencia", charts: ["mes", "avance", "unidad"], avanceTitle: "Protocolos vigentes", finLab: "vigentes o actualizados", labels: { fin: "Vigentes / actualizados", curso: "En revisión", pend: "Por vencer", out: "Obsoletos" }, grupo: r => /vigente|actualiz/i.test(r.estadoFormato || "") ? "fin" : /obsolet/i.test(r.estadoFormato || "") ? "out" : /vencer/i.test(r.estadoFormato || "") ? "pend" : r.estadoFormato ? "curso" : "nd", pendientes: [{ lab: "Por vencer", fn: r => /vencer/i.test(r.estadoFormato || "") }, { lab: "En revisión", fn: r => /revisi/i.test(r.estadoFormato || "") }, { lab: "Obsoletos (requieren actualización)", fn: r => /obsolet/i.test(r.estadoFormato || "") }] },
      collection: "protocolosEnf", title: "Protocolo de enfermería", icon: "📋", withCode: true, wideForm: true,
      hint: "Registro de control de protocolos de enfermería. La próxima revisión se calcula desde la fecha y la vigencia; el estado del formato lo declara la Coordinación UBPC.",
      newLabel: "Nuevo protocolo",
      filters: [{ key: "unidad", label: "Unidad" }, { key: "estadoFormato", label: "Estado" }],
      emptyMsg: "Aún no hay protocolos de enfermería registrados.",
      emptySub: "Agrega el primero para llevar el control de vigencia y revisiones.",
      columns: [
        { key: "codigo", label: "Código", mono: true, width: "140px" },
        { key: "nombre", label: "Protocolo" },
        { key: "unidad", label: "Unidad" },
        { key: "version", label: "Versión", center: true, render: (r, u2) => `v${u2.esc(r.version || "1")}` },
        { key: "fecha", label: "Fecha", date: true, center: true },
        { key: "vigencia", label: "Vigencia", center: true },
        { key: "proxRev", label: "Próxima revisión", center: true, exportVal: r => { const ri = revisionInfo(r); return ri ? ui().fechaCL(ri.d) : ""; },
          render: (r, u2) => { const ri = revisionInfo(r); if (!ri) return `<span class="muted">—</span>`; const cls = ri.vencido ? "danger" : ri.porVencer ? "warn" : "ok"; return `${u2.fechaCL(ri.d)} <span class="badge badge--${cls}">${ri.vencido ? "Vencido" : ri.porVencer ? "Por vencer" : "Vigente"}</span>`; } },
        { key: "estadoFormato", label: "Estado (Coord.)", center: true, render: (r, u2) => `<span class="badge badge--${FORMATO_BADGE[r.estadoFormato] || "neutral"}">${u2.esc(r.estadoFormato || "—")}</span>` }
      ],
      fields: [
        { name: "nombre", label: "Nombre del protocolo", required: true, full: true },
        { name: "unidad", label: "Unidad(es)", type: "multi", options: CAT().unidades, placeholder: "+ Agregar unidad…" },
        { name: "version", label: "Versión", value: "1" },
        { name: "fecha", label: "Fecha (emisión / aprobación)", type: "date" },
        { name: "vigencia", label: "Vigencia", type: "select", options: VIGENCIAS },
        { name: "estadoFormato", label: "Estado del formato (Coordinación UBPC)", type: "select", options: FORMATO_OPC },
        { name: "ubicacion", label: "Ubicación / respaldo (enlace o carpeta)", full: true },
        { name: "observaciones", label: "Observaciones", type: "textarea", full: true }
      ],
      defaults: () => ({ version: "1", vigencia: "3 años", estadoFormato: "Vigente", fecha: ui().hoyISO() }),
      canDelete: () => true,
      detail: protocoloDetalle,
      afterChange: () => protocolosTab(box),
      onFormMount(m, rec) {
        const grid = m.querySelector(".form-grid");
        grid.insertAdjacentHTML("afterend", protRespHTML(rec && rec.responsablesElab));
        const wrap = m.querySelector("#prot-resp");
        const bindRm = () => wrap.querySelectorAll("[data-rrm]").forEach(b => b.onclick = () => {
          if (wrap.querySelectorAll("[data-rrow]").length > 1) b.closest("tr").remove();
          else ui().toast("Debe quedar al menos una fila", "warn");
        });
        m.querySelector("#prot-addresp").onclick = () => { wrap.querySelector("tbody").insertAdjacentHTML("beforeend", protRespRow({})); bindRm(); };
        bindRm();
      },
      onBeforeSave(data, rec, m) {
        const rows = [...m.querySelectorAll("#prot-resp [data-rrow]")].map(tr => ({
          nombre: (tr.querySelector('[data-f="nombre"]').value || "").trim(),
          cargo: (tr.querySelector('[data-f="cargo"]').value || "").trim()
        })).filter(r => r.nombre || r.cargo);
        data.responsablesElab = rows;
        data.responsable = rows.map(r => r.nombre).filter(Boolean).join(", ");
        return data;
      }
    });
  }

  // Color propio por tipo documental (distintos entre sí y del color base de las etiquetas)
  const TIPO_DOC_COLOR = {
    "Protocolo": "#1554b8", "Guía": "#2f9d57", "Norma": "#7a5cd0", "Procedimiento": "#e0912f",
    "Manual": "#0891b2", "Instructivo": "#be185d", "Flujograma": "#b45309", "Otro": "#5f7d76",
    "Infografía": "#7a5cd0", "Afiche": "#c0447a", "Tríptico / díptico": "#0f8f83", "Video / cápsula": "#c62f3b", "Presentación educativa": "#176ac0",
    "Manual / guía de bolsillo": "#0891b2", "Material para pacientes y familia": "#2f9d57", "Caso clínico / simulación": "#b45309", "Evaluación / pre-post test": "#5b34b0"
  };
  function tipoDocChip(tipo, u) {
    const t = tipo || "—";
    const c = TIPO_DOC_COLOR[t] || "#5f7d76";
    return `<span class="tag tipo-chip" style="background:${c}22;color:${c};border-color:${c}">`
      + `<span class="tipo-chip__dot" style="background:${c}"></span>${u.esc(t)}</span>`;
  }

  // Tablero documental compacto: estado del inventario (orienta) + prioridades (operativo) + producción.
  const DOC_EST_C = { "Vigente": "#1f9d57", "En revisión": "#e0912f", "Enviado a Calidad": "#1e6fd0", "Borrador": "#8a94a6", "Obsoleto": "#c62f3b" };
  function documentosKPIs(el) {
    if (!el) return;
    const u = ui(), docs = S().all("documentos"), total = docs.length;
    if (!total) { el.innerHTML = ""; return; }
    const by = est => docs.filter(d => (d.estado || "Borrador") === est).length;
    const vig = by("Vigente"), obs = by("Obsoleto"), activos = total - obs;
    const pctVig = activos ? Math.round(vig / activos * 100) : 0;
    const orden = ["Vigente", "Enviado a Calidad", "En revisión", "Borrador", "Obsoleto"];
    const segs = orden.map(e => ({ e, n: by(e) })).filter(x => x.n);
    const bar = `<div class="dt-bar">${segs.map(x => `<i style="flex:${x.n};background:${DOC_EST_C[x.e]}" title="${u.esc(x.e)}: ${x.n}"></i>`).join("")}</div>
      <div class="dt-leg">${segs.map(x => `<span><i style="background:${DOC_EST_C[x.e]}"></i>${u.esc(x.e)} <b>${x.n}</b></span>`).join("")}</div>`;
    const sinVB = docs.filter(d => !/s[íi]/i.test(d.revisadoUBP || "") && !/obsolet/i.test(d.estado || "")).length;
    const sinEnviar = docs.filter(d => !/s[íi]/i.test(d.envioCalidad || "") && !/vigente|obsolet|enviado/i.test(d.estado || "")).length;
    const enRev = by("En revisión"), enCal = by("Enviado a Calidad"), borr = by("Borrador");
    // Lectura orientadora (una frase)
    const lectura = pctVig >= 70 ? `El inventario está mayoritariamente vigente (${pctVig} %).`
      : `Solo ${vig} de ${activos} documentos activos está${vig === 1 ? "" : "n"} vigente${vig === 1 ? "" : "s"} (${pctVig} %)` + (enRev + enCal ? `; ${enRev + enCal} se encuentran en revisión o en Calidad, por lo que la prioridad es cerrar esos procesos.` : ".");
    const prios = [
      { n: enRev, t: "en revisión / validación", a: "Hacer seguimiento hasta su aprobación", f: "En revisión" },
      { n: sinEnviar, t: "sin enviar a Calidad", a: "Enviar a Calidad los que estén listos" },
      { n: enCal, t: "en Calidad", a: "Consultar el estado con Calidad", f: "Enviado a Calidad" },
      { n: sinVB, t: "sin V°B° UBPC", a: "Revisar y registrar el V°B°" },
      { n: borr, t: "en borrador", a: "Completar y pasar a revisión", f: "Borrador" }
    ].filter(x => x.n).sort((x, y) => y.n - x.n).slice(0, 3);
    const yr = new Date().getFullYear(), mes = new Date().getMonth();
    const fd = d => d.fecha ? new Date(d.fecha) : null;
    const anio = docs.filter(d => fd(d) && fd(d).getFullYear() === yr).length;
    const esteMes = docs.filter(d => fd(d) && fd(d).getFullYear() === yr && fd(d).getMonth() === mes).length;
    const meses = Array.from({ length: 12 }, (_, i) => { const d = new Date(yr, mes - 11 + i, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
    const cnt = meses.map(x => docs.filter(d => fd(d) && fd(d).getFullYear() === x.y && fd(d).getMonth() === x.m).length);
    const mx = Math.max(1, ...cnt);
    const spark = `<div class="dt-spark">${cnt.map((c, i) => `<i style="height:${Math.max(3, c / mx * 100)}%;${i === 11 ? "background:#0f8f83" : ""}" title="${["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"][meses[i].m]} ${meses[i].y}: ${c}"></i>`).join("")}</div>`;
    el.innerHTML = `<div class="dt">
      <div class="card dt-c dt-c--est">
        <div class="dt-h"><h4>Estado del inventario</h4><span>${total} documentos · ${pctVig} % vigentes</span></div>
        ${bar}
        <p class="dt-lect">${lectura}</p>
      </div>
      <div class="card dt-c">
        <div class="dt-h"><h4>Prioridades</h4><span>Qué gestionar primero</span></div>
        ${prios.length ? `<ol class="dt-pr">${prios.map((p, i) => `<li${p.f ? ` data-dtf="${u.esc(p.f)}" title="Ver en el listado"` : ""}><b>${p.n}</b><div><strong>${p.n === 1 ? "1 documento" : p.n + " documentos"} ${u.esc(p.t)}</strong><small>${u.esc(p.a)}</small></div>${p.f ? "<em>Ver →</em>" : ""}</li>`).join("")}</ol>`
          : `<p class="dt-ok">✔ Sin pendientes de gestión.</p>`}
      </div>
      <div class="card dt-c dt-c--prod">
        <div class="dt-h"><h4>Producción ${yr}</h4><span>Por fecha del documento</span></div>
        <div class="dt-prod"><b>${anio}</b><span>documentos en el año<br><strong>${esteMes}</strong> este mes</span></div>
        ${spark}<div class="dt-spark__l"><span>hace 12 meses</span><span>este mes</span></div>
      </div></div>`;
    el.querySelectorAll("[data-dtf]").forEach(li => li.onclick = () => {
      const sel = document.querySelector('#doc-list select[data-fkey="estado"]');
      if (sel) { sel.value = li.dataset.dtf; sel.dispatchEvent(new Event("change", { bubbles: true })); sel.scrollIntoView({ behavior: "smooth", block: "center" }); }
    });
  }

  function documentosTab(box) {
    box.innerHTML = `<div id="doc-kpis"></div><div id="doc-list"></div>`;
    const kpisEl = document.getElementById("doc-kpis");
    documentosKPIs(kpisEl);
    R().mount(document.getElementById("doc-list"), {
      dash: { hidden: true, date: "fecha", dateLabel: "fecha del documento", estado: "estado", tipo: "tipo", tipoLabel: "tipo documental", unidad: "unidadResponsable", charts: ["mes", "avance", "estado", "tipo", "pendientes", "unidad"], avanceTitle: "Documentos vigentes", finLab: "vigentes", labels: { fin: "Vigentes", curso: "En revisión / Calidad", pend: "En borrador", out: "Obsoletos" }, pendTitle: "Pendientes de gestión", pendientes: [{ lab: "Sin V°B° UBPC", fn: r => !/s[íi]/i.test(r.revisadoUBP || "") }, { lab: "En revisión / validación", fn: r => /revisi|valid/i.test(r.estado || "") }, { lab: "En borrador", fn: r => /borrador/i.test(r.estado || "") }, { lab: "No enviados a Calidad", fn: r => !/s[íi]/i.test(r.envioCalidad || "") && !/vigente|obsolet|enviado/i.test(r.estado || "") }] },
      collection: "documentos", title: "Documento", icon: "📄", withCode: true,
      afterChange: () => documentosKPIs(kpisEl),
      hint: "Cada documento recibe un código automático permanente (UBPC-DOC-AAAA-000) y conserva su historial de versiones.",
      newLabel: "Nuevo documento",
      filters: [{ key: "estado", label: "Estado" }, { key: "tipo", label: "Tipo" }],
      emptyMsg: "Aún no hay documentos registrados.",
      columns: [
        { key: "codigo", label: "Código", mono: true, width: "150px" },
        { key: "nombre", label: "Documento", render: (r, u) => {
          const meta = [r.unidadResponsable, r.responsable].filter(Boolean).map(x => u.esc(x)).join(" · ");
          return `<div style="font-weight:700;line-height:1.25">${u.esc(r.nombre || "—")}</div>${meta ? `<div class="kpi__sub">🏥 ${meta}</div>` : ""}`;
        } },
        { key: "tipo", label: "Tipo", render: (r, u) => tipoDocChip(r.tipo, u) },
        { key: "version", label: "Versión", center: true, render: (r, u) => `<span class="tag" style="font-weight:700">v${u.esc(r.version || "1")}</span>` },
        { key: "estado", label: "Estado", badge: true },
        { key: "revisadoUBP", label: "V°B° UBPC", center: true,
          render: r => /s[íi]/i.test(r.revisadoUBP || "") ? `<span class="badge badge--ok" title="Revisado por la UBPC${r.responsableRevision ? " · " + r.responsableRevision : ""}">✔ Sí</span>` : `<span class="badge badge--neutral" title="Sin V°B° de la UBPC">—</span>`,
          exportVal: r => /s[íi]/i.test(r.revisadoUBP || "") ? "Sí" : "No" },
        { key: "fecha", label: "Fecha", date: true }
      ],
      fields: [
        { name: "nombre", label: "Nombre del documento", required: true, full: true },
        { name: "tipo", label: "Tipo documental", type: "select", options: CAT().tiposDocumento, required: true },
        { name: "version", label: "Versión", value: "1" },
        { name: "fecha", label: "Fecha", type: "date" },
        { name: "unidadResponsable", label: "Unidad responsable", type: "select", options: CAT().unidades, placeholder: "Seleccionar…" },
        { name: "responsable", label: "Responsable" },
        { name: "estado", label: "Estado actual", type: "select", options: CAT().estadosDoc },
        { name: "envioCalidad", label: "Envío a Calidad", type: "select", options: ["No", "Sí"] },
        { name: "fechaEnvio", label: "Fecha de envío", type: "date" },
        { name: "revisadoUBP", label: "Revisado por Unidad Buenas Prácticas", type: "select", options: ["No", "Sí"] },
        { name: "responsableRevision", label: "Responsable de la revisión" },
        { name: "fechaRecepcion", label: "Fecha de recepción del documento", type: "date" },
        { name: "observaciones", label: "Observaciones", type: "textarea", full: true },
        { name: "respaldo", label: "Respaldo (enlace)", full: true }
      ],
      defaults: () => ({ version: "1", estado: "Borrador", envioCalidad: "No", fecha: ui().hoyISO() }),
      canDelete: () => true,
      detail: detalleDocumento,
      rowActions: [
        { ico: "🆕", title: "Registrar nueva versión", fn: nuevaVersion },
        solicitarAction("Gestión Documental", r => ({ titulo: "Validación técnica: " + (r.nombre || ""), descripcion: "Solicitud de validación técnica del documento " + (r.codigo || "") }))
      ]
    });
  }
  function nuevaVersion(rec, refresh) {
    const u = ui();
    const fields = [
      { name: "version", label: "Nueva versión", required: true, value: String((parseFloat(rec.version) || 1) + 1) },
      { name: "fecha", label: "Fecha", type: "date", value: u.hoyISO() },
      { name: "responsable", label: "Responsable del cambio", value: rec.responsable },
      { name: "cambio", label: "Descripción del cambio", type: "textarea", full: true, required: true }
    ];
    u.modal({ title: "Nueva versión · " + (rec.codigo || ""), body: u.formHTML(fields, {}),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar versión</button>`,
      onMount(m) { m.querySelector("[data-save]").onclick = () => {
        const d = u.readForm(m);
        if (!d.version || !d.cambio) { u.toast("Versión y descripción del cambio son obligatorios", "danger"); return; }
        const hist = (rec.historialVersiones || []).concat([{ version: rec.version, fecha: rec.fecha, responsable: rec.responsable, cambio: rec.__ultimoCambio || "Versión previa" }]);
        S().update("documentos", rec.id, { version: d.version, fecha: d.fecha, responsable: d.responsable, __ultimoCambio: d.cambio, historialVersiones: hist });
        u.closeModal(); u.toast("Versión registrada", "ok"); if (refresh) refresh();
      }; } });
  }
  function detalleDocumento(rec) {
    const u = ui();
    const hist = rec.historialVersiones || [];
    const histHTML = hist.length ? `<div class="traza"><strong>Historial de versiones</strong>
      <table class="tbl" style="margin-top:.3rem"><thead><tr><th>Versión</th><th>Fecha</th><th>Responsable</th><th>Cambio</th></tr></thead>
      <tbody>${hist.map(h => `<tr><td>v${u.esc(h.version)}</td><td>${u.fechaCL(h.fecha)}</td><td>${u.esc(h.responsable || "—")}</td><td>${u.esc(h.cambio || "—")}</td></tr>`).join("")}</tbody></table></div>`
      : `<p class="muted">Sin versiones anteriores registradas.</p>`;
    detalleGenerico("Documento", rec, [
      ["Código", `<span class="mono">${u.esc(rec.codigo)}</span>`, true],
      ["Nombre", rec.nombre], ["Tipo", rec.tipo], ["Versión actual", "v" + (rec.version || "1")],
      ["Unidad responsable", rec.unidadResponsable], ["Responsable", rec.responsable],
      ["Estado", u.estadoBadge(rec.estado), true], ["Envío a Calidad", rec.envioCalidad],
      ["Fecha de envío", u.fechaCL(rec.fechaEnvio)],
      ["Revisado por Unidad Buenas Prácticas", rec.revisadoUBP],
      ["Responsable de la revisión", rec.responsableRevision],
      ["Fecha de recepción", rec.fechaRecepcion ? u.fechaCL(rec.fechaRecepcion) : "—"],
      ["Observaciones", rec.observaciones]
    ], histHTML);
  }

  /* ===================== MÓDULO 5 — ARTICULACIÓN Y RESPALDO INSTITUCIONAL =====================
     Fusiona el antiguo "Gestión y Respaldo" con "Red de Colaboración": reúne
     reuniones, acuerdos, colaboraciones, articulación, solicitudes y documentos.
     No elimina datos: solo agrupa colecciones ya existentes en un solo módulo. */
  const M5_TABS = [
    { key: "reuniones", label: "Reuniones" },
    { key: "respaldos", label: "Documentos y respaldos" }
  ];
  function m5(params) {
    let tab = (params && params.tab) || "reuniones";
    if (tab !== "respaldos") tab = "reuniones";
    return `<div class="page-head"><h1>Gestión Institucional</h1>
      <p>Reuniones de la UBPC y documentos de respaldo.</p></div>
      ${R().tabsBar("coord", "m5", M5_TABS, tab)}
      <div id="m5-body"></div>`;
  }
  function m5Bind(main, params) {
    const tab = (params && params.tab) || "reuniones";
    // Gestión Institucional se integró en Gestión Documental: los enlaces antiguos redirigen.
    U.router.go("#/coord/m2?tab=" + (tab === "respaldos" ? "respaldos" : "reuniones")); return;
    const box = document.getElementById("m5-body");
    // Entrenamiento BPSO ahora vive en Fortalecimiento BP (mismos registros).
    if (tab === "entrenamiento") { location.hash = "#/coord/m4?tab=capbpso"; return; }
    // "acuerdos" quedó fusionado dentro de "reuniones" (son actas de la misma reunión).
    if (tab === "respaldos") return m5Respaldos(box);
    return m5Reuniones(box);
  }

  // Chips de los acuerdos ligados a una reunión (por su código en reunionOrigen).
  function acuerdosDeReunion(r, u) {
    if (!r.codigo) return "—";
    const ligados = S().all("acuerdos").filter(a => a.reunionOrigen === r.codigo);
    if (!ligados.length) return `<span class="muted">Sin acuerdos</span>`;
    const badge = e => /complet/i.test(e || "") ? "ok" : /curso/i.test(e || "") ? "warn" : "neutral";
    return ligados.map(a => `<span class="tag" title="${u.esc(a.compromiso || "")}" style="display:inline-flex;gap:.3rem;align-items:center;margin:.1rem .15rem">
      <span class="badge badge--${badge(a.estado)}" style="font-size:.62rem">${u.esc(a.estado || "—")}</span>
      ${u.esc((a.compromiso || "").slice(0, 42))}${(a.compromiso || "").length > 42 ? "…" : ""}</span>`).join(" ");
  }
  // ---- Reuniones: campos, columna de temas y detalle (compartidos coord/referente) ----
  const REU_MODALIDAD = ["Presencial", "Videollamada", "Teléfono", "Mixta"];
  function reunionFields(tipos) {
    return [
      { name: "fecha", label: "Fecha", type: "date", required: true },
      { name: "hora", label: "Hora", type: "time" },
      { name: "tipo", label: "Tipo", type: "select", options: tipos },
      { name: "tema", label: "Tema o título", required: true, full: true },
      { name: "modalidad", label: "Modalidad", type: "select", options: ["—"].concat(REU_MODALIDAD) },
      { name: "lugar", label: "Lugar o enlace (sala / link)", full: true },
      { name: "objetivo", label: "Temas a tratar / objetivo de la reunión", type: "textarea", full: true },
      { name: "unidad", label: "Unidad o institución" },
      { name: "responsable", label: "Responsable" },
      { name: "resultado", label: "Resultado o próxima acción", type: "textarea", full: true }
    ];
  }
  function reunionTemasCol(r, u) {
    const t = r.objetivo || "";
    if (!t) return `<span class="muted">—</span>`;
    return `<span title="${u.esc(t)}">${u.esc(t.length > 70 ? t.slice(0, 70) + "…" : t)}</span>`;
  }
  function reunionDetalle(rec) {
    const u = ui();
    const fila = (label, val) => `<div><span>${u.esc(label)}</span><strong>${val ? u.esc(val) : "—"}</strong></div>`;
    u.modal({
      title: "Reunión " + (rec.codigo || ""), wide: true,
      body: `<div class="dl">
          ${fila("Código", rec.codigo)}
          ${fila("Fecha", u.fechaCL(rec.fecha) + (rec.hora ? " · " + rec.hora : ""))}
          ${fila("Tipo", rec.tipo)}
          ${fila("Modalidad", rec.modalidad && rec.modalidad !== "—" ? rec.modalidad : "")}
          ${fila("Lugar / enlace", rec.lugar)}
          ${fila("Responsable", rec.responsable)}
          ${rec.referente ? fila("Con", rec.referente) : ""}
          ${rec.estado ? fila("Estado", rec.estado) : ""}
        </div>
        <div style="grid-column:1/-1"><span class="muted" style="font-size:12px;font-weight:600">Tema</span>
          <p class="narrativo">${u.esc(rec.tema || "—")}</p></div>
        ${rec.nParticipantes || rec.unidadesParticipantes ? `<div style="grid-column:1/-1"><span class="muted" style="font-size:12px;font-weight:600">Participación</span><p class="narrativo">${rec.nParticipantes ? u.esc(rec.nParticipantes) + " participante(s)" : ""}${rec.nParticipantes && rec.unidadesParticipantes ? " · " : ""}${u.esc(rec.unidadesParticipantes || "")}</p></div>` : ""}
        ${rec.participantes ? `<div style="grid-column:1/-1"><span class="muted" style="font-size:12px;font-weight:600">Participantes</span><p class="narrativo">${u.esc(rec.participantes)}</p></div>` : ""}
        ${rec.respaldoPapel && rec.respaldoPapel !== "—" ? `<div style="grid-column:1/-1"><span class="muted" style="font-size:12px;font-weight:600">Respaldo en papel</span><p class="narrativo">${u.esc(rec.respaldoPapel)}</p></div>` : ""}
        ${rec.respaldo ? `<div style="grid-column:1/-1"><span class="muted" style="font-size:12px;font-weight:600">Documento / acta</span><p><a class="btn btn--ghost btn--sm" href="${u.esc(rec.respaldo)}" target="_blank" rel="noopener">📎 Abrir documento</a></p></div>` : ""}
        ${rec.objetivo ? `<div style="grid-column:1/-1"><span class="muted" style="font-size:12px;font-weight:600">Temas tratados / notas</span><p class="narrativo">${u.esc(rec.objetivo)}</p></div>` : ""}
        ${rec.resultado ? `<div style="grid-column:1/-1"><span class="muted" style="font-size:12px;font-weight:600">Resultado / próxima acción</span><p class="narrativo">${u.esc(rec.resultado)}</p></div>` : ""}`,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button>`
    });
  }
  U.reunionHelpers = { fields: reunionFields, detalle: reunionDetalle, temasCol: reunionTemasCol };

  // Celda "N° participantes": número grande + unidades como chips compactos.
  function reuParticipantesCell(r, u) {
    const n = r.nParticipantes !== undefined && r.nParticipantes !== "" ? Number(r.nParticipantes) : null;
    const uds = String(r.unidadesParticipantes || "").split(/\s*,\s*/).filter(x => x && x !== "—");
    if (n === null && !uds.length) {
      const t = r.participantes || "";
      return t ? `<span class="muted" title="${u.esc(t)}">${u.esc(t.length > 40 ? t.slice(0, 40) + "…" : t)}</span>` : `<span class="muted">—</span>`;
    }
    const chips = uds.slice(0, 3).map(x => `<span class="reu-ud">${u.esc(x)}</span>`).join("") + (uds.length > 3 ? `<span class="reu-ud reu-ud--more" title="${u.esc(uds.slice(3).join(", "))}">+${uds.length - 3}</span>` : "");
    return `<div class="reu-part">${n === null ? `<span class="reu-part__sin" title="Edita la reunión (✏️) para ingresar el N° de participantes">Sin N°</span>` : `<strong class="reu-part__n">${n}</strong>`}${chips ? `<div class="reu-part__uds">${chips}</div>` : ""}</div>`;
  }
  // Celda "Respaldo en papel": Sí / No / sin registrar (+ 📎 si hay acta digital).
  function reuPapelCell(r, u) {
    const v = r.respaldoPapel;
    const b = v === "Sí" ? `<span class="badge badge--ok">Sí</span>` : v === "No" ? `<span class="badge badge--danger">No</span>` : `<span class="muted" title="Edita la reunión para indicar si existe acta en papel">Sin registrar</span>`;
    const l = r.respaldo ? ` <a class="btn-icon" style="display:inline-flex" href="${u.esc(r.respaldo)}" target="_blank" rel="noopener" title="Abrir acta digital">📎</a>` : "";
    return `<span style="display:inline-flex;align-items:center;gap:.35rem">${b}${l}</span>`;
  }
  // Nombres de participantes escritos uno por línea o separados por coma / punto y coma.
  const reuNombres = t => String(t || "").split(/[\n,;]+/).map(x => x.trim()).filter(x => x && !/^\d+$/.test(x));
  function m5Reuniones(box) {
    // Si en "participantes" quedó solo un número, pasarlo a N° de participantes.
    S().all("reuniones").forEach(r => {
      const t = String(r.participantes || "").trim();
      if ((r.nParticipantes === undefined || r.nParticipantes === "") && /^\d+$/.test(t)) S().update("reuniones", r.id, { nParticipantes: t });
    });
    R().mount(box, {
      dash: { date: "fecha", dateLabel: "fecha de la reunión", unidad: "unidadesParticipantes", charts: ["mes", "unidad"] },
      collection: "reuniones", title: "Reunión", icon: "📅", withCode: true, wideForm: true,
      hint: "Registra el nombre de la reunión, la fecha y quiénes participaron. El código UBPC-REU-AAAA-000 se asigna solo.",
      newLabel: "Nueva reunión",
      emptyMsg: "Aún no hay reuniones registradas.",
      emptySub: "Registra la primera reunión: nombre, fecha y participantes.",
      columns: [
        { key: "fecha", label: "Fecha", date: true, center: true, width: "110px" },
        { key: "tema", label: "Reunión", render: (r, u) => `<div style="font-weight:700;line-height:1.25">${u.esc(r.tema || "—")}</div>${r.codigo ? `<div class="kpi__sub mono">${u.esc(r.codigo)}</div>` : ""}` },
        { key: "nParticipantes", label: "Participantes", center: true, width: "210px", render: (r, u) => { const nn = reuNombres(r.participantes); return reuParticipantesCell(r, u) + (nn.length && r.nParticipantes ? `<div class="kpi__sub" title="${u.esc(nn.join(", "))}" style="margin-top:.15rem">${u.esc(nn.slice(0, 3).join(", "))}${nn.length > 3 ? " +" + (nn.length - 3) : ""}</div>` : ""); }, exportVal: r => [r.nParticipantes || "", r.participantes && !/^\d+$/.test(String(r.participantes).trim()) ? r.participantes : "", r.unidadesParticipantes || ""].filter(Boolean).join(" · ") },
        { key: "objetivo", label: "Temas y acuerdos", render: (r, u) => { const t = String(r.objetivo || r.resultado || ""); return t ? `<span title="${u.esc(t)}">${u.esc(t.length > 90 ? t.slice(0, 90) + "…" : t)}</span>` : `<span class="muted">—</span>`; }, exportVal: r => r.objetivo || "" },
        { key: "respaldo", label: "Acta", center: true, width: "90px", render: (r, u) => r.respaldo ? `<a class="btn-icon" style="display:inline-flex" href="${u.esc(r.respaldo)}" target="_blank" rel="noopener" title="Abrir acta">📎</a>` : (r.respaldoPapel === "Sí" ? `<span class="badge badge--ok" title="Acta en papel">Papel</span>` : `<span class="muted">—</span>`), exportVal: r => r.respaldo || (r.respaldoPapel === "Sí" ? "Papel" : "") }
      ],
      fields: [
        { name: "tema", label: "Nombre de la reunión", required: true, full: true, hint: "Ej.: Reunión mensual con Champions de LPP · Comité de calidad." },
        { name: "fecha", label: "Fecha", type: "date", required: true },
        { name: "hora", label: "Hora", type: "time" },
        { name: "participantes", label: "Participantes", type: "textarea", full: true, hint: "Escribe los nombres, uno por línea o separados por coma. El N° de participantes se cuenta solo." },
        { name: "unidadesParticipantes", label: "Unidades participantes (opcional)", type: "multi", options: CAT().unidades, placeholder: "+ Agregar unidad…", full: true },
        { name: "objetivo", label: "Temas tratados y acuerdos", type: "textarea", full: true },
        { name: "respaldo", label: "Enlace al acta (opcional)", full: true, hint: "Drive, SharePoint o acta escaneada." }
      ],
      defaults: () => ({ fecha: ui().hoyISO() }),
      onFormMount: (m) => {
        const ta = m.querySelector('[name="participantes"]'); if (!ta) return;
        const out = document.createElement("div"); out.className = "kpi__sub"; out.style.marginTop = ".25rem";
        const upd = () => { const n = reuNombres(ta.value).length; out.textContent = n ? n + " participante(s)" : ""; };
        ta.insertAdjacentElement("afterend", out); ta.addEventListener("input", upd); upd();
      },
      onBeforeSave: (data, rec) => {
        const n = reuNombres(data.participantes).length;
        if (n) data.nParticipantes = String(n);
        else if (!rec || !rec.nParticipantes) data.nParticipantes = "";
        return data;
      },
      detail: (rec) => reunionDetalle(rec)
    });
  }
  // Registro maestro: vincula automáticamente los Documentos UBPC (estación
  // tipo Word) sin duplicarlos — muestra código, versión, responsable, estado
  // y última acción, con acceso directo al documento.
  function renderRegistroMaestro(cont) {
    const u = ui();
    const docs = S().all("docsTrabajo").sort((a, b) => new Date(b.fechaModificacion || 0) - new Date(a.fechaModificacion || 0));
    const meta = U.docsEditor || {};
    const estadoDe = meta.estadoDe || (() => ({ label: "—", color: "#8a94a6", ic: "" }));
    const plMeta = meta.plMeta || (() => ({ label: "Documento" }));
    const ultimaAccion = d => {
      const h = d.historial && d.historial.length ? d.historial[d.historial.length - 1] : null;
      if (h) return h.accion + " · " + u.fechaCL(h.fecha);
      return "Modificado · " + u.fechaCL(d.fechaModificacion);
    };
    const responsable = d => d.finalizadoPor || d.aprobadoPor || d.modificadoPor || d.creadoPor || "—";
    const filas = docs.map(d => {
      const est = estadoDe(d), p = plMeta(d.plantilla);
      return `<tr>
        <td>${d.codigo ? `<span class="mono">${u.esc(d.codigo)}</span>` : `<span class="muted">— sin código —</span>`}</td>
        <td><strong>${u.esc(d.titulo || "Documento")}</strong><div class="kpi__sub">${u.esc(p.label)}</div></td>
        <td>v${d.version || 1}</td>
        <td><span class="doc-estado doc-estado--sm" style="--ec:${est.color}">${est.ic} ${u.esc(est.label)}</span></td>
        <td>${u.esc(responsable(d))}</td>
        <td>${u.esc(ultimaAccion(d))}</td>
        <td class="acciones"><a class="btn btn--ghost btn--sm" href="#/coord/m2?tab=docs&doc=${d.id}">Abrir ↗</a></td>
      </tr>`;
    }).join("");
    const finalizados = docs.filter(d => d.estado === "finalizado").length;
    cont.innerHTML = `
      <div class="section__head"><div><h3 class="section__title">Registro maestro · Documentos UBPC</h3>
        <p class="section__hint">Vinculado automáticamente a la estación de Documentos (Apoyo y Mejora). ${docs.length} documento(s), ${finalizados} finalizado(s).</p></div>
        <a class="btn btn--primary btn--sm" href="#/coord/m2?tab=docs">+ Nuevo documento</a></div>
      ${docs.length ? `<div class="table-wrap"><table class="tbl"><thead><tr>
        <th>Código</th><th>Documento</th><th>Versión</th><th>Estado</th><th>Responsable</th><th>Última acción</th><th></th>
        </tr></thead><tbody>${filas}</tbody></table></div>`
        : u.empty("Aún no hay documentos UBPC.", "Créalos en Apoyo y Mejora → Documentos de trabajo; aquí aparecerán con su código y estado.", "🗂️")}`;
  }
  function m5Respaldos(box) {
    box.innerHTML = `<div id="doc-registro"></div><div class="section__head" style="margin-top:1.4rem"><div><h3 class="section__title">Otros respaldos</h3><p class="section__hint">Documentos externos, escaneos, presentaciones y enlaces.</p></div></div><div id="respaldos-mount"></div>`;
    renderRegistroMaestro(document.getElementById("doc-registro"));
    R().mount(document.getElementById("respaldos-mount"), {
      dash: { date: "fecha", dateLabel: "fecha", estado: "estado", tipo: "tipo", plazo: "plazo", charts: ["mes", "avance", "tipo"], avanceTitle: "Avance de los respaldos" },
      collection: "respaldos", title: "Documento o respaldo", icon: "🗄️",
      hint: "Documentos, informes, actas, presentaciones, memorandos y resoluciones.",
      newLabel: "Nuevo respaldo",
      emptyMsg: "Aún no hay documentos de respaldo.",
      columns: [
        { key: "fecha", label: "Fecha", date: true },
        { key: "tipo", label: "Tipo", render: (r, u) => `<span class="tag">${u.esc(r.tipo || "—")}</span>` },
        { key: "titulo", label: "Título" },
        { key: "responsable", label: "Responsable" },
        { key: "enlace", label: "Respaldo", render: (r, u) => r.enlace ? `<a href="${u.esc(r.enlace)}" target="_blank" rel="noopener">Abrir ↗</a>` : "—" }
      ],
      fields: [
        { name: "fecha", label: "Fecha", type: "date", required: true },
        { name: "tipo", label: "Tipo", type: "select", options: ["Documento", "Informe", "Acta", "Presentación", "Memorando", "Resolución", "Otro"] },
        { name: "titulo", label: "Título", required: true, full: true },
        { name: "responsable", label: "Responsable" },
        { name: "observaciones", label: "Observaciones", type: "textarea", full: true },
        { name: "enlace", label: "Enlace / ubicación del respaldo", full: true }
      ],
      defaults: () => ({ fecha: ui().hoyISO() })
    });
  }
  function m5Acuerdos(box) {
    R().mount(box, {
      dash: { date: "plazo", dateLabel: "mes del plazo", estado: "estado", plazo: "plazo", tipo: "responsable", tipoLabel: "responsable", charts: ["mes", "avance", "tipo"], avanceTitle: "Cumplimiento de acuerdos", finLab: "cumplidos", labels: { fin: "Cumplidos", curso: "En curso", pend: "Pendientes" } },
      collection: "acuerdos", title: "Acuerdo o acción", icon: "🤝", withCode: true,
      hint: "Compromisos derivados de reuniones. Código UBPC-ACU-AAAA-000.",
      newLabel: "Nuevo acuerdo",
      emptyMsg: "Aún no hay acuerdos registrados.",
      columns: [
        { key: "codigo", label: "Código", mono: true, width: "150px" },
        { key: "compromiso", label: "Compromiso" },
        { key: "reunionOrigen", label: "Reunión de origen", mono: true },
        { key: "responsable", label: "Responsable" },
        { key: "plazo", label: "Plazo", date: true },
        { key: "estado", label: "Estado", badge: true }
      ],
      fields: () => ([
        { name: "compromiso", label: "Compromiso o acción", required: true, full: true, type: "textarea" },
        { name: "reunionOrigen", label: "Reunión de origen", type: "select", placeholder: "Sin reunión asociada",
          options: S().all("reuniones").map(r => ({ value: r.codigo, label: (r.codigo || "") + " · " + (r.tema || "") })) },
        { name: "responsable", label: "Responsable" },
        { name: "plazo", label: "Plazo", type: "date" },
        { name: "estado", label: "Estado", type: "select", options: ["Pendiente", "En curso", "Completado"] }
      ]),
      defaults: () => ({ estado: "Pendiente" })
    });
  }
  function crearAcuerdoDesde(reunion, done) {
    const u = ui();
    u.modal({ title: "Nuevo acuerdo desde " + (reunion.codigo || "reunión"),
      body: u.formHTML([
        { name: "compromiso", label: "Compromiso o acción", required: true, full: true, type: "textarea" },
        { name: "responsable", label: "Responsable", value: reunion.responsable },
        { name: "plazo", label: "Plazo", type: "date" },
        { name: "estado", label: "Estado", type: "select", options: ["Pendiente", "En curso", "Completado"] }
      ], { estado: "Pendiente" }),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Crear acuerdo</button>`,
      onMount(m) { m.querySelector("[data-save]").onclick = () => {
        const d = u.readForm(m);
        if (!d.compromiso) { u.toast("El compromiso es obligatorio", "danger"); return; }
        d.reunionOrigen = reunion.codigo;
        S().insert("acuerdos", d, { withCode: true });
        u.closeModal(); u.toast("Acuerdo creado", "ok"); if (done) done();
      }; } });
  }
  function m5Articulacion(box) {
    R().mount(box, {
      collection: "articulaciones", title: "Articulación", icon: "🌐", withCode: true,
      hint: "Articulación y posicionamiento institucional de la UBPC.",
      newLabel: "Nueva articulación",
      emptyMsg: "Aún no hay articulaciones registradas.",
      columns: [
        { key: "codigo", label: "Código", mono: true, width: "150px" },
        { key: "institucion", label: "Institución o espacio" },
        { key: "aporte", label: "Aporte técnico" },
        { key: "resultado", label: "Resultado" },
        { key: "continuidad", label: "Continuidad", render: (r, u) => `<span class="tag">${u.esc(r.continuidad || "—")}</span>` }
      ],
      fields: [
        { name: "institucion", label: "Institución o espacio", required: true, full: true },
        { name: "participacion", label: "Participación de la UBPC", type: "textarea", full: true },
        { name: "aporte", label: "Aporte técnico", type: "textarea", full: true },
        { name: "resultado", label: "Resultado", type: "textarea", full: true },
        { name: "continuidad", label: "Continuidad", type: "select", options: ["Sí", "No", "Por definir"] },
        { name: "proximaAccion", label: "Próxima acción", full: true }
      ],
      defaults: () => ({ continuidad: "Por definir" })
    });
  }

  /* ---------- ENTRENAMIENTO BPSO ----------
     Intervenciones, microintervenciones y actividades del Referente Técnico.
     Un solo registro (colección "entrenamientoBPSO") que ven Coordinación y Referente. */
  const ENT_TIPOS = ["Intervención", "Microintervención", "Capacitación en servicio", "Acompañamiento en terreno", "Retroalimentación al equipo",
    "Simulación / taller práctico", "Ronda / auditoría breve", "Educación a paciente o familia", "Difusión de evidencia", "Otra"];
  function entrenamientoMount(box, opts) { return R().mount(box, entrenamientoConfig(opts)); }
  function entrenamientoConfig(opts) {
    opts = opts || {};
    const me = U.auth.current();
    return {
      collection: "entrenamientoBPSO", title: "Entrenamiento BPSO", icon: "🎯", withCode: true, wideForm: true,
      dash: { date: "fecha", dateLabel: "fecha", estado: "estado", tipo: "tipo", tipoLabel: "tipo de actividad", unidad: "unidad",
        charts: ["mes", "avance", "tipo", "unidad"], avanceTitle: "Actividades realizadas", finLab: "realizadas",
        labels: { fin: "Realizadas", curso: "En curso", pend: "Programadas", out: "Suspendidas" }, title: "Evolución del entrenamiento BPSO",
        intro: "Intervenciones, microintervenciones y actividades del Referente Técnico" },
      hint: "Registra cada intervención o microintervención: qué se hizo, dónde, con quién y cuánto duró.",
      newLabel: "Nueva actividad",
      filters: [{ key: "tipo", label: "Tipo" }, { key: "guia", label: "Guía" }, { key: "unidad", label: "Unidad" }, { key: "estado", label: "Estado" }],
      emptyMsg: "Aún no hay actividades de entrenamiento registradas.",
      emptySub: "Registra la primera intervención o microintervención.",
      columns: [
        { key: "codigo", label: "Código", mono: true, width: "150px" },
        { key: "fecha", label: "Fecha", date: true },
        { key: "actividad", label: "Actividad / tema" },
        { key: "tipo", label: "Tipo" },
        { key: "guia", label: "Guía BPSO", render: r => r.guia && r.guia !== "—" ? U.data.guiaChip(r.guia) : `<span class="muted">—</span>`, exportVal: r => r.guia || "" },
        { key: "participantes", label: "Participantes", center: true, render: r => r.participantes !== "" && r.participantes != null ? `<b>${ui().esc(r.participantes)}</b>` : "—", exportVal: r => r.participantes || "" },
        { key: "minutos", label: "Duración", center: true, render: r => Number(r.minutos) > 0 ? ui().esc(r.minutos) + " min" : "—", exportVal: r => r.minutos || "" },
        { key: "estado", label: "Estado", badge: true },
        { key: "unidad", label: "Unidad" },
        { key: "responsable", label: "Realizado por" }
      ],
      fields: [
        { name: "fecha", label: "Fecha", type: "date", required: true },
        { name: "tipo", label: "Tipo de actividad", type: "select", options: ENT_TIPOS, required: true },
        { name: "actividad", label: "Actividad o tema", required: true, full: true, hint: "Ej.: Microintervención en cambios de posición · Retroalimentación de la valoración de riesgo." },
        { name: "guia", label: "Guía BPSO", type: "select", options: ["—"].concat(CAT().guiasArea) },
        { name: "unidad", label: "Unidad(es)", type: "multi", options: CAT().unidades, placeholder: "+ Agregar unidad…" },
        { name: "estamento", label: "Dirigido a (estamento)", type: "select", options: CAT().estamentos, placeholder: "Seleccionar…" },
        { name: "participantes", label: "N° de participantes", type: "number", attrs: 'min="0"' },
        { name: "minutos", label: "Duración (minutos)", type: "number", attrs: 'min="0" step="5"' },
        { name: "responsable", label: "Realizado por" },
        { name: "estado", label: "Estado", type: "select", options: ["Realizada", "Programada", "En curso", "Suspendida"] },
        { name: "descripcion", label: "Qué se hizo", type: "textarea", full: true }
      ],
      defaults: () => ({ fecha: ui().hoyISO(), estado: "Realizada", responsable: me ? me.nombre : "" }),
      detail: (rec) => detalleGenerico("Entrenamiento BPSO", rec, [
        ["Fecha", ui().fechaCL(rec.fecha)], ["Tipo", rec.tipo], ["Actividad", rec.actividad, true], ["Guía BPSO", rec.guia],
        ["Unidad", rec.unidad], ["Dirigido a", rec.estamento], ["Participantes", rec.participantes], ["Duración", rec.minutos ? rec.minutos + " min" : ""],
        ["Realizado por", rec.responsable], ["Estado", ui().estadoBadge(rec.estado), true], ["Qué se hizo", rec.descripcion, true],
        ["Resultado / compromiso", rec.resultado, true], ["Evidencia", rec.evidencia, true]
      ])
    };
  }
  U.entrenamientoBPSO = { mount: entrenamientoMount, config: entrenamientoConfig, TIPOS: ENT_TIPOS };

  /* ---------- Detalle genérico reutilizable ---------- */
  function detalleGenerico(titulo, rec, filas, extraHTML) {
    const u = ui();
    const body = `<div class="dl">${filas.map(f =>
      `<div style="${f[2] ? "grid-column:1/-1" : ""}"><span>${u.esc(f[0])}</span><strong>${f[1] != null && f[1] !== "" ? f[1] : "—"}</strong></div>`
    ).join("")}</div>${extraHTML || ""}${U.components.resource.trazabilidad(rec)}`;
    u.modal({ title: titulo + (rec.codigo ? " · " + rec.codigo : ""), wide: true, body,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button>` });
  }

  /* ---------- Registro en el portal del Coordinador ---------- */
  Object.assign(U.coord.views, { m1, m2, m5, solicitudes: solicitudesCoord });
  Object.assign(U.coord.binders, { m1: m1Bind, m2: m2Bind, m5: m5Bind, solicitudes: solicitudesCoordBind });
  // Utilidad para la Agenda: próxima revisión de protocolos
  U.protocolos = { proximaRevision, revisionInfo };

  // El módulo "Solicitudes técnicas" se integró en "Enlace con el Referente".
  // Se conserva la ruta como redirección para no romper enlaces o marcadores previos.
  function solicitudesCoord() { return ""; }
  function solicitudesCoordBind() { U.router.go("#/coord/enlace"); }
})();
