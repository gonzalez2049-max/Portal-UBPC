/* ============================================================
   MÓDULO 3 — PROGRAMA RNAO (Fase 3)
   Guías BPSO · Seguimiento de guías · Evaluación de la guía · Dashboard ·
   Acciones de mejora · Red Champion · Índice de implementación
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui, CAT = () => U.data.CAT, IND = () => U.data.INDICADORES;
  const CS = () => U.coordStats;
  // Ruta al documento vinculado, según el portal (Coordinador o Referente).
  const docRoute = docId => (U.auth.isReferente && U.auth.isReferente()) ? ("#/ref/docs?doc=" + docId) : ("#/coord/m2?tab=docs&doc=" + docId);

  const TABS = [
    { key: "dashboard", label: "Dashboard" },
    { key: "seguimiento", label: "Seguimiento" },
    { key: "evaluaciones", label: "Evaluación de la guía" },
    { key: "planes", label: "Plan de intervención" },
    { key: "guias", label: "Guías BPSO" },
    { key: "champion", label: "Red Champion" },
    { key: "rondas", label: "Rondas Clínicas" },
    { key: "indice", label: "Índice" }
  ];
  // Unidad seleccionada en el filtro del seguimiento por guía (se conserva en sesión).
  let segFiltroUnidad = "Todas las unidades";

  function m3(params) {
    const tab = (params && params.tab) || "dashboard";
    return `<div class="page-head"><h1>Programa RNAO / BPSO</h1>
      <p>Implementación de Guías de Buenas Prácticas (BPSO): evaluación, seguimiento y mejora continua.</p></div>
      ${U.components.resource.tabsBar("coord", "m3", TABS, tab)}
      ${tab === "dashboard" ? ui().printBar("#m3-body", "Dashboard Programa RNAO / BPSO") : ""}<div id="m3-body"></div>`;
  }
  function m3Bind(main, params) {
    const tab = (params && params.tab) || "dashboard";
    const box = document.getElementById("m3-body");
    const fns = { seguimiento: seguimientoGuias, dashboard, evaluaciones, planes: b => planesTab(b, params), guias: guiasTab, champion: championTab, indice: indiceTab,
      rondas: b => U.rondas ? U.rondas.render(b, Object.assign({}, params, { prog: "BPSO" })) : (b.innerHTML = "") };
    (fns[tab] || dashboard)(box);
  }

  /* ============================================================
     SEGUIMIENTO DE GUÍAS — pantalla principal de RNAO/BPSO.
     Reutiliza la MISMA fuente de datos que el módulo Indicadores
     (colección "indicadores" + U.indicadoresCalc + U.indicadoresApi),
     por lo que ambos módulos quedan sincronizados automáticamente.
     Organiza los indicadores por guía clínica, con registro mensual
     (num/den → % automático), tarjetas, tendencia, gráficos y filtro
     por unidad clínica. No duplica ni modifica datos históricos.
     ============================================================ */
  function segViewFor(ind) {
    // Vista del indicador según el filtro de unidad: si hay una unidad
    // seleccionada, se calcula solo con sus mediciones; "Todas" usa la serie completa.
    if (segFiltroUnidad === "Todas las unidades") return ind;
    const segs = (ind.seguimientos || []).filter(s => (s.unidad || "") === segFiltroUnidad);
    return Object.assign({}, ind, { seguimientos: segs, lineaBase: "", numerador: null, denominador: null });
  }
  function segIndCard(ind) {
    const u = ui(); const IC = U.indicadoresCalc || {};
    const v = segViewFor(ind);
    const sem = (IC.SEM && IC.SEM[IC.semaforo(v)]) || { k: "neutral", l: "Sin datos", c: "var(--neutral)" };
    const cur = IC.currentValue ? IC.currentValue(v) : null;
    const cmp = IC.cumplimiento ? IC.cumplimiento(v) : null;
    const t = IC.tendencia ? IC.tendencia(v) : { arrow: "→", txt: "", fav: null };
    const s = IC.serie ? IC.serie(v) : [];
    const spark = (s.length > 1 && U.charts.sparkline) ? U.charts.sparkline(s.map(x => x.valor), { color: sem.c, meta: Number(ind.meta) }) : "";
    const tipoC = (IC.TIPO_COLOR && IC.TIPO_COLOR[ind.tipo]) || "#5f7d76";
    return `<div class="card" style="border-left:4px solid ${sem.c}">
      <div class="card__head" style="flex-wrap:wrap;gap:.3rem">
        <span class="tag" style="background:${tipoC}22;color:${tipoC}">${u.esc(ind.tipo || "")}</span>
        <span class="badge badge--${sem.k}">${sem.l}</span></div>
      <h4 class="doc-card__title" style="margin:.4rem 0 .2rem;font-size:.98rem">${u.esc(ind.nombre || "Indicador")}</h4>
      <div class="flex" style="justify-content:space-between;align-items:flex-end;margin:.3rem 0 .2rem">
        <div><div style="font-size:1.9rem;font-weight:800;font-family:var(--font-disp);color:${sem.c};line-height:1">${cur == null ? "—" : cur + "%"}</div>
          <div class="kpi__sub">Meta ${ind.meta != null && ind.meta !== "" ? ind.meta + "%" : "—"}${cmp != null ? " · Cumpl. " + cmp + "%" : ""}</div></div>
        <div class="right" style="font-weight:800;color:${t.fav == null ? "var(--text-2)" : (t.fav ? "var(--verde)" : "var(--danger)")}">${t.arrow} ${u.esc(t.txt || "")}</div>
      </div>
      ${spark ? `<div style="margin:.2rem 0 .3rem">${spark}</div>` : ""}
      <div class="btn-row" style="flex-wrap:wrap;gap:.35rem">
        <button class="btn btn--primary btn--sm" data-segreg="${ind.id}">+ Registro mensual</button>
        <button class="btn btn--ghost btn--sm" data-segevo="${ind.id}">📈 Ver evolución</button>
      </div></div>`;
  }
  function seguimientoGuias(box) {
    const u = ui();
    const refresh = () => seguimientoGuias(box);
    // Siembra los indicadores oficiales RNAO/BPSO · LPP si aún no existen
    // (mismo seed del módulo Indicadores; no duplica por codigoNquire).
    try { if (U.indicadoresApi && U.indicadoresApi.seedRnaoLPP) U.indicadoresApi.seedRnaoLPP(); } catch (e) {}
    const inds = S().all("indicadores");
    // Unidades clínicas con mediciones registradas (para el filtro)
    const units = new Set();
    inds.forEach(i => (i.seguimientos || []).forEach(s => { if (s.unidad) units.add(s.unidad); }));
    const unitOptions = ["Todas las unidades"].concat(Array.from(units).sort());
    if (unitOptions.indexOf(segFiltroUnidad) === -1) segFiltroUnidad = "Todas las unidades";

    const secciones = U.data.CAT.guiasArea.map(g => {
      const list = inds.filter(i => (i.guia || "") === g).sort((a, b) => String(a.nombre || "").localeCompare(String(b.nombre || "")));
      const color = U.data.guiaColor(g);
      const cuerpo = list.length
        ? `<div class="grid grid--3">${list.map(segIndCard).join("")}</div>`
        : `<div class="seg-empty">Aún no hay indicadores en esta guía. <button class="btn btn--ghost btn--sm" data-segnew="${u.esc(g)}">+ Registrar indicador</button></div>`;
      return `<section class="seg-guia">
        <div class="seg-guia__hd" style="border-left:4px solid ${color}">
          ${U.data.guiaChip(g)} <span class="muted" style="font-size:12.5px">${list.length} indicador(es)</span>
          <button class="btn btn--ghost btn--sm" data-segnew="${u.esc(g)}" style="margin-left:auto">+ Indicador</button></div>
        ${cuerpo}</section>`;
    }).join("");

    // Indicadores que no pertenecen a ninguna de las guías (General, NT 234, etc.):
    // se muestran para no ocultar ni "perder" ninguno.
    const otros = inds.filter(i => U.data.CAT.guiasArea.indexOf(i.guia || "") === -1)
      .sort((a, b) => String(a.nombre || "").localeCompare(String(b.nombre || "")));
    const seccionOtros = otros.length ? `<section class="seg-guia">
      <div class="seg-guia__hd" style="border-left:4px solid var(--neutral)">
        <span class="tag" style="background:var(--surface-2);color:var(--text-2)">Otros / General</span>
        <span class="muted" style="font-size:12.5px">${otros.length} indicador(es)</span></div>
      <div class="grid grid--3">${otros.map(segIndCard).join("")}</div></section>` : "";

    box.innerHTML = `
      <div class="seg-top">
        <div class="seg-top__f">
          <label class="seg-flbl">🏥 Unidad clínica</label>
          <select id="seg-unidad" class="seg-select">${unitOptions.map(o => `<option${o === segFiltroUnidad ? " selected" : ""}>${u.esc(o)}</option>`).join("")}</select>
        </div>
        <button class="btn btn--primary btn--sm" id="seg-reg">+ Registrar medición</button>
      </div>
      <p class="section__hint" style="margin:.2rem 0 .8rem">Pantalla principal de seguimiento de las <strong>guías de buenas prácticas</strong>. Los indicadores son la <strong>misma fuente única</strong> del módulo Indicadores: lo que registras aquí se refleja allá y viceversa. ${segFiltroUnidad !== "Todas las unidades" ? `Mostrando <strong>${u.esc(segFiltroUnidad)}</strong>.` : "Mostrando el consolidado de todas las unidades."}</p>
      ${secciones}${seccionOtros}`;

    const sel = box.querySelector("#seg-unidad");
    if (sel) sel.onchange = () => { segFiltroUnidad = sel.value; refresh(); };
    const api = U.indicadoresApi || {};
    const preU = segFiltroUnidad !== "Todas las unidades" ? segFiltroUnidad : "";
    box.querySelectorAll("[data-segreg]").forEach(b => b.onclick = () => api.registrarMedicion && api.registrarMedicion(S().get("indicadores", b.dataset.segreg), refresh, preU));
    box.querySelectorAll("[data-segevo]").forEach(b => b.onclick = () => api.verEvolucion && api.verEvolucion(S().get("indicadores", b.dataset.segevo), refresh));
    box.querySelectorAll("[data-segnew]").forEach(b => b.onclick = () => api.editarFicha && api.editarFicha(null, { guia: b.dataset.segnew }, refresh));
    const regBtn = box.querySelector("#seg-reg");
    if (regBtn) regBtn.onclick = () => segElegirIndicador(inds, refresh, preU);
  }
  // Selector de indicador para el botón "Registrar medición" (elige guía → indicador).
  function segElegirIndicador(inds, refresh, preU) {
    const u = ui();
    if (!inds.length) { u.toast("Primero registra un indicador en alguna guía", "danger"); return; }
    const grupos = U.data.CAT.guiasArea.map(g => {
      const list = inds.filter(i => (i.guia || "") === g);
      if (!list.length) return "";
      return `<optgroup label="${u.esc(g)}">${list.map(i => `<option value="${i.id}">${u.esc(i.nombre || "Indicador")}</option>`).join("")}</optgroup>`;
    }).join("");
    const otros = inds.filter(i => U.data.CAT.guiasArea.indexOf(i.guia || "") === -1);
    const otrosHTML = otros.length ? `<optgroup label="Otros / General">${otros.map(i => `<option value="${i.id}">${u.esc(i.nombre || "Indicador")}</option>`).join("")}</optgroup>` : "";
    u.modal({
      title: "Registrar medición mensual",
      body: `<p class="card__hint">Elige el indicador que vas a medir. Luego ingresas unidad, mes, numerador y denominador (el % se calcula solo).</p>
        <label class="seg-flbl" style="display:block;margin:.2rem 0">Indicador</label>
        <select id="seg-pick" class="seg-select" style="width:100%">${grupos}${otrosHTML}</select>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-go>Continuar</button>`,
      onMount(m) {
        m.querySelector("[data-go]").onclick = () => {
          const id = m.querySelector("#seg-pick").value;
          u.closeModal();
          const ind = S().get("indicadores", id);
          if (ind && U.indicadoresApi && U.indicadoresApi.registrarMedicion) U.indicadoresApi.registrarMedicion(ind, refresh, preU);
        };
      }
    });
  }

  /* ---------- Utilidades de cálculo ---------- */
  function indicadoresPct(e) {
    return (e.indicadores || []).map(i => ({ nombre: i.nombre, pct: CS().pctIndicador(i), raw: i }))
      .filter(i => i.pct != null).sort((a, b) => a.pct - b.pct);
  }
  function metaDe(e) { return Number(e.meta) || 90; }
  // Chip con el tipo Donabedian del indicador (Estructura / Proceso / Resultado)
  function indTipoChip(nombre, tipoOverride) {
    const t = tipoOverride || U.data.indicadorTipo(nombre);
    const d = (U.data.TIPO_DONABEDIAN || {})[t] || {};
    const c = d.color || "#5f7d76";
    return `<span class="tag" style="background:${c}1f;color:${c};border:1px solid ${c}55" title="${(d.def || "").replace(/"/g, "&quot;")}">${d.ic || ""} ${t}</span>`;
  }
  function donabedianLeyenda() {
    const T = U.data.TIPO_DONABEDIAN || {};
    return `<div class="don-leg">${Object.keys(T).map(k => `<span class="don-leg__i" title="${(T[k].def || "").replace(/"/g, "&quot;")}"><span class="don-leg__dot" style="background:${T[k].color}"></span>${T[k].ic} <strong>${k}</strong>: ${U.ui.esc(T[k].def)}</span>`).join("")}</div>`;
  }

  /* ===================== EVALUACIONES (tarjetas consolidadas) ===================== */
  function evaluaciones(box) {
    const u = ui();
    const evals = S().all("evaluacionesRNAO").sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    box.innerHTML = `<div class="section__head">
        <p class="section__hint"><strong>Cumplimiento global</strong> de cada guía por evaluación (línea base y seguimiento institucional). Para el detalle indicador por indicador usa la pestaña <em>“Seguimiento de guías”</em>. Cada evaluación se consolida en una tarjeta, ordenada del menor al mayor cumplimiento.</p>
        <button class="btn btn--primary btn--sm" id="newEval">+ Nueva evaluación</button>
      </div>
      ${evals.length ? `<div class="grid grid--3" id="eval-cards">${evals.map(evalCard).join("")}</div>`
        : u.empty("Sin evaluaciones programadas.", "Registra la línea base institucional para comenzar.", "🧭")}`;
    document.getElementById("newEval").onclick = () => evalForm(null, () => evaluaciones(box));
    box.querySelectorAll("[data-everdetail]").forEach(b => b.onclick = () => verIndicadores(S().get("evaluacionesRNAO", b.dataset.everdetail), () => evaluaciones(box)));
    box.querySelectorAll("[data-eveedit]").forEach(b => b.onclick = () => evalForm(S().get("evaluacionesRNAO", b.dataset.eveedit), () => evaluaciones(box)));
    box.querySelectorAll("[data-evedel]").forEach(b => b.onclick = () => u.confirmDelete("¿Eliminar esta evaluación? Se conserva la trazabilidad de otros registros.", () => { S().remove("evaluacionesRNAO", b.dataset.evedel); evaluaciones(box); }));
    box.querySelectorAll("[data-evesol]").forEach(b => b.onclick = () => {
      const e = S().get("evaluacionesRNAO", b.dataset.evesol);
      U.solicitudes.crearDesde("Programa RNAO", { titulo: "Intervención técnica RNAO · " + (e.guia || ""), unidad: e.unidad, prioridad: "alta",
        descripcion: "Evaluación " + (e.periodo || "") + " · Cumplimiento " + (CS().globalCumplimiento(e) || 0) + "%. Requiere intervención técnica." }, () => {});
    });
  }

  function evalCard(e) {
    const u = ui();
    const inds = indicadoresPct(e);
    const meta = metaDe(e);
    const global = CS().globalCumplimiento(e);
    const globalTxt = global == null ? "—" : global + "%";
    const color = global == null ? "var(--neutral)" : (global >= meta ? "var(--verde)" : (global >= meta - 15 ? "var(--naranjo)" : "var(--danger)"));
    const bajos = inds.slice(0, 2);
    // Filete superior verde para todas las guías (identidad común). El número
    // grande conserva su color de semáforo para leer el desempeño. La guía se
    // distingue por una etiqueta con su color propio.
    const gc = U.data.guiaColor(e.guia);
    return `<div class="card" style="border-left:4px solid var(--verde)">
      <div class="card__head"><div>
        ${U.data.guiaChip(e.guia)}
        <span class="tag" style="background:var(--surface-2);color:var(--text-2)">${u.esc(e.tipo || "")}</span>
      </div>${u.estadoBadge(e.estado || (global >= meta ? "Dentro de meta" : "En seguimiento"))}</div>
      <div class="kpi__sub">${U.data.unidadChip(e.unidad)} · ${u.esc(e.periodo || u.fechaCL(e.fecha))}</div>
      <div class="center" style="margin:.6rem 0">
        <div style="font-size:2.4rem;font-weight:800;color:${color};line-height:1">${globalTxt}</div>
        <div class="kpi__sub">Cumplimiento global ${global != null && e.resultadoGlobalOficial != null && e.resultadoGlobalOficial !== "" ? "(oficial)" : ""} · Meta ${meta}%</div>
      </div>
      <div class="kpi__sub" style="margin-bottom:.2rem">${inds.length} indicador(es) · Fuente: ${u.esc(e.fuente || "—")}</div>
      ${bajos.length ? `<div style="font-size:12.5px">Menor cumplimiento:
        ${bajos.map(b => `<div class="flex" style="justify-content:space-between"><span>${u.esc(b.nombre)}</span><strong style="color:${b.pct < meta ? "var(--danger)" : "var(--text)"}">${b.pct}%</strong></div>`).join("")}
      </div>` : `<div class="kpi__sub">Sin indicadores por porcentaje.</div>`}
      <div class="btn-row" style="margin-top:.7rem">
        <button class="btn btn--ghost btn--sm" data-everdetail="${e.id}">Ver indicadores</button>
        <button class="btn btn--ghost btn--sm" data-eveedit="${e.id}">✏️ Editar</button>
        <button class="btn btn--ghost btn--sm" data-evesol="${e.id}" title="Solicitar intervención técnica">📨</button>
        <button class="btn-icon" data-evedel="${e.id}" title="Eliminar">🗑️</button>
      </div>
    </div>`;
  }

  function verIndicadores(e, onChange) {
    const u = ui();
    const inds = indicadoresPct(e);
    const meta = metaDe(e);
    const rows = inds.map(i => `<tr>
      <td>${u.esc(i.nombre)}</td>
      <td>${indTipoChip(i.nombre, (i.raw || {}).tipo)}</td>
      <td class="num"><strong style="color:${i.pct < meta ? "var(--danger)" : "var(--verde)"}">${i.pct}%</strong></td>
      <td>${i.pct < meta ? `<button class="btn btn--ghost btn--sm" data-genacc="${u.esc(i.nombre)}">Generar plan de intervención</button>` : `<span class="badge badge--ok">En meta</span>`}</td>
    </tr>`).join("");
    u.modal({
      title: "Indicadores · " + (e.guia || "") + " · " + (e.unidad || ""), wide: true,
      body: `<div class="dl"><div><span>Cumplimiento global</span><strong>${CS().globalCumplimiento(e) != null ? CS().globalCumplimiento(e) + "%" : "—"}</strong></div>
        <div><span>Meta</span><strong>${meta}%</strong></div><div><span>Tipo</span><strong>${u.esc(e.tipo || "")}</strong></div>
        <div><span>Periodo</span><strong>${u.esc(e.periodo || "")}</strong></div></div>
        ${inds.length ? donabedianLeyenda() + `<div class="table-wrap"><table class="tbl"><thead><tr><th>Indicador</th><th>Tipo</th><th class="right">Cumplimiento</th><th>Brecha</th></tr></thead><tbody>${rows}</tbody></table></div>`
          : u.empty("Esta evaluación no tiene indicadores con porcentaje.", "", "📊")}
        ${e.brechas ? `<p style="margin-top:.6rem"><strong>Brechas:</strong> ${u.esc(e.brechas)}</p>` : ""}`,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button>`,
      onMount(m) {
        m.querySelectorAll("[data-genacc]").forEach(b => b.onclick = () => {
          const ind = inds.find(x => x.nombre === b.dataset.genacc);
          u.closeModal(); crearPlanDesde(e, ind, meta);
        });
      }
    });
  }

  /* ---------- Editor de evaluación (2 modos de ingreso) ---------- */
  function evalForm(rec, onDone) {
    const u = ui();
    rec = rec || {};
    let guia = rec.guia || CAT().guiasArea[0];
    let modo = rec.modoIngreso || CAT().modoIngreso[0];
    const esPct = () => modo === CAT().modoIngreso[0];

    const header = u.formHTML([
      { name: "anio", label: "Año", value: rec.anio || new Date().getFullYear() },
      { name: "periodo", label: "Periodo de evaluación", value: rec.periodo || "", hint: "Ej: 2026-S1" },
      { name: "fecha", label: "Fecha", type: "date", value: rec.fecha ? u.isoDay(rec.fecha) : u.hoyISO() },
      { name: "tipo", label: "Tipo", type: "select", options: CAT().tipoEvaluacion, value: rec.tipo || "Línea base" },
      { name: "guia", label: "Guía BPSO", type: "select", options: CAT().guiasArea, value: guia },
      { name: "unidad", label: "Cobertura / unidad evaluada", type: "select", options: CAT().unidades, value: rec.unidad || "Todas las unidades" },
      { name: "frecuencia", label: "Frecuencia de medición", type: "select", options: CAT().frecuencias, value: rec.frecuencia || "" },
      { name: "fuente", label: "Fuente de verificación", value: rec.fuente || "" },
      { name: "responsable", label: "Responsable de la evaluación", value: rec.responsable || "" },
      { name: "referente", label: "Referente UBPC", value: rec.referente || (U.auth.referente() ? U.auth.referente().nombre : "") },
      { name: "meta", label: "Meta de cumplimiento (%)", type: "number", value: rec.meta || CS().metaInstitucional() },
      { name: "proximaMedicion", label: "Próxima medición", type: "date", value: rec.proximaMedicion ? u.isoDay(rec.proximaMedicion) : "", hint: "Se calcula desde la frecuencia; puedes ajustarla." }
    ], {});

    const modoSel = `<div class="field"><label class="req">Modo de ingreso</label>
      <select class="select" id="ev-modo">${CAT().modoIngreso.map(o => `<option ${modo === o ? "selected" : ""}>${o}</option>`).join("")}</select>
      <div class="kpi__sub">A: ingresas porcentajes del informe. B: ingresas casos auditados y el portal calcula el % con denominadores reales.</div></div>`;

    u.modal({
      title: (rec.id ? "Editar" : "Nueva") + " evaluación RNAO", wide: true,
      body: `<div class="rnao-flow">🧭 <strong>Flujo RNAO:</strong> Guía → Unidad(es) → <strong>Indicadores</strong> (se definen una vez) → <strong>Línea base (T0)</strong> = primera medición → <strong>Seguimientos</strong> (T1, T2…) con el mismo método, para que sean comparables.</div>
        <h4>Datos de la evaluación</h4>${header}${modoSel}
        <h4 style="margin-top:.6rem">Indicadores de la guía <span class="kpi__sub" style="font-weight:400">— clasificados por tipo (Donabedian / NQuIRE)</span></h4>
        <div id="ev-inds"></div>
        <div class="form-grid" style="margin-top:.6rem">
          <div class="field" style="grid-column:1/-1"><label>Resultado global oficial (%) <span class="muted">— si se informa, no se promedian los indicadores</span></label>
            <input class="input" type="number" name="resultadoGlobalOficial" min="0" max="100" value="${rec.resultadoGlobalOficial != null ? rec.resultadoGlobalOficial : ""}"></div>
          <div class="field" style="grid-column:1/-1"><label>Brechas</label><textarea class="textarea" name="brechas">${u.esc(rec.brechas || "")}</textarea></div>
        </div>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar evaluación</button>`,
      onMount(m) {
        const indsBox = m.querySelector("#ev-inds");
        const guiaSel = m.querySelector('select[name="guia"]');
        const tipoSel = m.querySelector('select[name="tipo"]');
        const unidadSel = m.querySelector('select[name="unidad"]');
        const modoDD = m.querySelector("#ev-modo");

        function renderRows() {
          guia = guiaSel.value; modo = modoDD.value;
          const names = IND()[guia] || [];
          const existing = {};
          (rec.indicadores || []).forEach(i => existing[i.nombre] = i);
          // Celda del indicador con su fórmula oficial (numerador ÷ denominador) debajo.
          const indCell = n => { const f = (U.data.indicadorFormula ? U.data.indicadorFormula(n) : ""); return `<td>${u.esc(n)}${f ? `<div class="kpi__sub" title="${u.esc(f)}" style="font-size:11px;margin-top:2px">${u.esc(f.length > 78 ? f.slice(0, 78) + "…" : f)}</div>` : ""}</td>`; };
          indsBox.innerHTML = `${donabedianLeyenda()}<div class="table-wrap"><table class="tbl"><thead><tr>
            <th>Indicador</th><th>Tipo</th>${esPct()
              ? `<th class="right">% cumplimiento</th>`
              : `<th class="right">Denominador</th><th class="right">Cumplen</th><th class="right">No cumplen</th><th class="right">No aplica</th><th class="right">%</th>`}
            </tr></thead><tbody>
            ${names.map((n, idx) => {
              const ex = existing[n] || {};
              if (esPct()) return `<tr>${indCell(n)}<td>${indTipoChip(n)}</td>
                <td class="num"><input class="input" style="width:90px" type="number" min="0" max="100" data-ind="${idx}" data-f="porcentaje" value="${ex.porcentaje != null ? ex.porcentaje : ""}"></td></tr>`;
              return `<tr>${indCell(n)}<td>${indTipoChip(n)}</td>
                <td class="num"><input class="input" style="width:80px" type="number" min="0" data-ind="${idx}" data-f="denominador" value="${ex.denominador != null ? ex.denominador : ""}"></td>
                <td class="num"><input class="input" style="width:80px" type="number" min="0" data-ind="${idx}" data-f="cumplen" value="${ex.cumplen != null ? ex.cumplen : ""}"></td>
                <td class="num"><input class="input" style="width:80px" type="number" min="0" data-ind="${idx}" data-f="noCumplen" value="${ex.noCumplen != null ? ex.noCumplen : ""}"></td>
                <td class="num"><input class="input" style="width:80px" type="number" min="0" data-ind="${idx}" data-f="noAplica" value="${ex.noAplica != null ? ex.noAplica : ""}"></td>
                <td class="num" data-pct="${idx}">—</td></tr>`;
            }).join("")}
          </tbody></table></div>
          ${names.length ? "" : u.empty("Selecciona una guía para cargar sus indicadores.", "", "📊")}`;
          if (!esPct()) indsBox.querySelectorAll("input[data-f]").forEach(inp => inp.oninput = () => computePct(idx => idx));
          computeAll();
        }
        function computeAll() {
          if (esPct()) return;
          indsBox.querySelectorAll("td[data-pct]").forEach(td => {
            const idx = td.dataset.pct;
            const den = Number(val(idx, "denominador")), cum = Number(val(idx, "cumplen"));
            td.textContent = den > 0 ? Math.round(cum / den * 100) + "%" : "—";
          });
        }
        function computePct() { computeAll(); }
        function val(idx, f) { const el = indsBox.querySelector(`input[data-ind="${idx}"][data-f="${f}"]`); return el ? el.value : ""; }

        // Próxima medición = fecha + frecuencia (medición periódica RNAO). Editable.
        const fechaEl = m.querySelector('input[name="fecha"]');
        const frecEl = m.querySelector('select[name="frecuencia"]');
        const proxEl = m.querySelector('input[name="proximaMedicion"]');
        const FREC_MESES = { "Mensual": 1, "Bimensual": 2, "Trimestral": 3, "Semestral": 6, "Anual": 12 };
        function calcProx() {
          const meses = FREC_MESES[frecEl.value];
          if (!meses || !fechaEl.value) return;
          const d = new Date(fechaEl.value + "T12:00:00"); d.setMonth(d.getMonth() + meses);
          proxEl.value = d.toISOString().slice(0, 10);
        }
        if (frecEl) frecEl.addEventListener("change", calcProx);
        if (fechaEl) fechaEl.addEventListener("change", () => { if (frecEl.value) calcProx(); });

        // tipo Línea base → cobertura "Todas las unidades"
        tipoSel.onchange = () => { if (tipoSel.value === "Línea base") unidadSel.value = "Todas las unidades"; };
        guiaSel.onchange = renderRows;
        modoDD.onchange = renderRows;
        indsBox.addEventListener("input", computeAll);
        renderRows();

        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m); // toma header + resultadoGlobalOficial + brechas
          d.modoIngreso = modoDD.value;
          const names = IND()[guiaSel.value] || [];
          d.indicadores = names.map((n, idx) => {
            const tipo = U.data.indicadorTipo(n);
            if (esPct()) { const p = val(idx, "porcentaje"); return p === "" ? null : { nombre: n, tipo, porcentaje: Number(p) }; }
            const den = val(idx, "denominador");
            if (den === "") return null;
            return { nombre: n, tipo, denominador: Number(den), cumplen: Number(val(idx, "cumplen") || 0),
              noCumplen: Number(val(idx, "noCumplen") || 0), noAplica: Number(val(idx, "noAplica") || 0) };
          }).filter(Boolean);
          if (d.fecha) d.fecha = new Date(String(d.fecha).slice(0, 10) + "T12:00:00").toISOString();
          if (d.proximaMedicion) d.proximaMedicion = new Date(String(d.proximaMedicion).slice(0, 10) + "T12:00:00").toISOString();
          if (!d.periodo) { u.toast("Indica el periodo de evaluación", "danger"); return; }
          if (rec.id) S().update("evaluacionesRNAO", rec.id, d); else S().insert("evaluacionesRNAO", d);
          u.closeModal(); u.toast("Evaluación guardada", "ok"); if (onDone) onDone();
        };
      }
    });
  }

  /* ===================== DASHBOARD RNAO ===================== */
  // ---- Indicadores RNAO / BPSO (enlazados desde el módulo Indicadores UBPC) ----
  const _TIPO_ORD = { Estructura: 0, Proceso: 1, Resultado: 2, Impacto: 3 };
  function indResultado(i) {
    if (i.numerador != null && i.numerador !== "" && Number(i.denominador) > 0) return Math.round(Number(i.numerador) / Number(i.denominador) * 100);
    if (i.valorActual != null && i.valorActual !== "" && !isNaN(i.valorActual)) return Math.round(Number(i.valorActual));
    return null;
  }
  function indSemaforo(i) {
    const cur = indResultado(i);
    if (cur == null || i.meta == null || i.meta === "") return { c: "var(--neutral)", l: "Sin datos", k: "neutral" };
    const meta = Number(i.meta), menor = i.sentido === "Menor es mejor";
    if (menor ? cur <= meta : cur >= meta) return { c: "var(--verde)", l: "En meta", k: "ok" };
    if (menor ? cur <= meta + 15 : cur >= meta - 15) return { c: "var(--naranjo)", l: "En seguimiento", k: "warn" };
    return { c: "var(--danger)", l: "Intervención", k: "danger" };
  }
  function rnaoIndPanel() {
    const u = ui();
    const inds = S().all("indicadores").filter(i => /rnao|bpso/i.test(i.programa || ""))
      .sort((a, b) => (_TIPO_ORD[a.tipo] != null ? _TIPO_ORD[a.tipo] : 9) - (_TIPO_ORD[b.tipo] != null ? _TIPO_ORD[b.tipo] : 9) || String(a.nombre || "").localeCompare(String(b.nombre || "")));
    if (!inds.length) return "";
    const rows = inds.map(i => {
      const cur = indResultado(i), s = indSemaforo(i);
      const est = (i.meta != null && i.meta !== "") ? ((i.sentido === "Menor es mejor" ? "≤ " : "≥ ") + i.meta + "%") : "—";
      return `<tr><td>${u.esc(i.nombre || "—")}${i.codigoNquire ? `<div class="kpi__sub mono">${u.esc(i.codigoNquire)}</div>` : ""}</td>
        <td><span class="tag">${u.esc(i.tipo || "—")}</span></td>
        <td class="num">${est}</td>
        <td class="num"><strong style="color:${s.c}">${cur == null ? "—" : cur + "%"}</strong></td>
        <td><span class="badge badge--${s.k}">${s.l}</span></td></tr>`;
    }).join("");
    return `<div class="card" style="margin-top:1rem;border-left:4px solid #0d6ea8">
      <div class="section__head" style="margin-bottom:.4rem"><div><h3 class="card__title">🦉 Indicadores RNAO / BPSO</h3>
        <p class="kpi__sub">Resultado actual de los indicadores del programa. Registra o edita sus mediciones en Indicadores UBPC.</p></div>
        <a class="btn btn--ghost btn--sm" href="#/coord/indicadores">Ir a Indicadores →</a></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Indicador</th><th>Tipo</th><th class="right">Estándar</th><th class="right">Resultado</th><th>Estado</th></tr></thead>
      <tbody>${rows}</tbody></table></div></div>`;
  }

  function dashboard(box) {
    const u = ui();
    const evals = S().all("evaluacionesRNAO");
    if (!evals.length) { box.innerHTML = u.empty("Sin evaluaciones aún.", "Registra evaluaciones RNAO para ver el análisis institucional.", "📊") + rnaoIndPanel(); return; }

    const globals = evals.map(e => ({ e, g: CS().globalCumplimiento(e) })).filter(x => x.g != null);
    const instituc = globals.length ? Math.round(globals.reduce((a, b) => a + b.g, 0) / globals.length) : null;
    const metaI = CS().metaInstitucional();

    const byKey = (keyFn) => {
      const m = {};
      globals.forEach(x => { const k = keyFn(x.e); if (!k) return; (m[k] = m[k] || []).push(x.g); });
      return Object.keys(m).map(k => ({ label: k, value: Math.round(m[k].reduce((a, b) => a + b, 0) / m[k].length) })).sort((a, b) => a.value - b.value);
    };
    const gColor = n => (U.data.guiaColor ? U.data.guiaColor(n) : "#12b5a5");
    const uColorFn = n => (U.data.unidadColor ? U.data.unidadColor(n) : "#1554b8");
    const porGuia = byKey(e => e.guia).map(it => Object.assign({}, it, { color: gColor(it.label) }));
    const porUnidad = byKey(e => e.unidad).map(it => Object.assign({}, it, { color: uColorFn(it.label) }));
    const guiaAtencion = porGuia[0], unidadApoyo = porUnidad.find(x => x.label !== "Todas las unidades") || porUnidad[0];

    // indicadores críticos globales
    let allInds = [];
    evals.forEach(e => indicadoresPct(e).forEach(i => allInds.push({ nombre: i.nombre, pct: i.pct, guia: e.guia, unidad: e.unidad, meta: metaDe(e) })));
    allInds.sort((a, b) => a.pct - b.pct);
    const criticos = allInds.slice(0, 5);
    const dosMenores = allInds.slice(0, 2);

    const seguimientos = evals.filter(e => e.tipo === "Seguimiento");
    // Unidades implementadoras = unidades con alguna evaluación (no solo seguimientos)
    const unidadesImpl = new Set(evals.map(e => e.unidad).filter(x => x && x !== "Todas las unidades"));
    const guiasEval = new Set(evals.map(e => e.guia).filter(Boolean));
    const acciones = S().all("accionesRNAO");
    const accPend = acciones.filter(a => a.estado !== "Completado");
    const accVenc = accPend.filter(a => a.fechaComprometida && new Date(a.fechaComprometida) < new Date());
    const prox = evals.filter(e => e.proximaMedicion && new Date(e.proximaMedicion) >= new Date()).sort((a, b) => new Date(a.proximaMedicion) - new Date(b.proximaMedicion))[0];
    const bajoMeta = allInds.filter(i => i.pct < i.meta);

    const sem = v => v == null ? "var(--neutral)" : (v >= metaI ? "var(--verde)" : v >= metaI - 15 ? "var(--naranjo)" : "var(--danger)");
    const R = "#/coord/m3?tab=evaluaciones";
    const kcard = (lab, val, sub, color) => `<div class="card kpi" style="border-left-color:${color}"><div class="kpi__label">${lab}</div><div class="kpi__value">${val}</div><div class="kpi__sub">${u.esc(sub)}</div></div>`;
    const focoItem = (ic, titulo, detalle, color, ref) => `<a class="foco-item" href="${ref}" style="--fc:${color}">
      <span class="foco-item__ic">${ic}</span>
      <div class="foco-item__body"><strong>${u.esc(titulo)}</strong><div class="kpi__sub">${detalle}</div></div>
      <span class="foco-item__go">Ir →</span></a>`;

    const focos = [];
    if (guiaAtencion) focos.push(focoItem("🎯", "Guía prioritaria", `${u.esc(guiaAtencion.label)} · <strong style="color:${sem(guiaAtencion.value)}">${guiaAtencion.value}%</strong>`, sem(guiaAtencion.value), R));
    if (unidadApoyo) focos.push(focoItem("🏥", "Unidad que necesita apoyo", `${u.esc(unidadApoyo.label)} · <strong style="color:${sem(unidadApoyo.value)}">${unidadApoyo.value}%</strong>`, sem(unidadApoyo.value), R));
    if (accVenc.length) focos.push(focoItem("⏰", accVenc.length + " acción(es) de mejora vencida(s)", "Revisa y actualiza los plazos", "var(--danger)", "#/coord/m3?tab=planes"));
    if (!focos.length) focos.push(`<div class="badge badge--ok" style="margin:.4rem">✅ Todo dentro de meta · sin focos críticos.</div>`);

    const ok = instituc != null && instituc >= metaI;
    const hstat = (lab, val, sub, danger) => `<div class="rnao-hero__stat"><span class="rnao-hero__lab">${lab}</span><b${danger ? ' style="color:#ffd0d6"' : ""}>${val}</b><span class="rnao-hero__sub">${u.esc(sub || "")}</span></div>`;

    box.innerHTML = `
      <div class="rnao-hero">
        <div class="rnao-hero__main">
          <div class="rnao-hero__eyebrow">Cumplimiento institucional · Programa RNAO</div>
          <div class="rnao-hero__row"><span class="rnao-hero__big">${instituc != null ? instituc + "%" : "—"}</span>
            <span class="rnao-hero__verdict ${ok ? "is-ok" : "is-warn"}">${ok ? "✅ Dentro de la meta" : "⚠️ Bajo la meta"} (${metaI}%)</span></div>
          <div class="rnao-hero__note">Promedio de ${globals.length} evaluación(es)</div>
        </div>
        <div class="rnao-hero__stats">
          ${hstat("Guías", guiasEval.size, "evaluadas")}
          ${hstat("Unidades", unidadesImpl.size, "implementadoras")}
          ${hstat("Seguimientos", seguimientos.length, seguimientos.length ? "posteriores" : "solo T0")}
          ${hstat("Acciones", accPend.length, accVenc.length ? accVenc.length + " vencidas" : "pendientes", accVenc.length)}
          ${hstat("Próx. medición", prox ? u.fechaCL(prox.proximaMedicion) : "—", prox ? (prox.guia || "") : "sin programar")}
        </div>
      </div>

      <div class="card" style="margin-top:1rem">
        <h3 class="card__title">🎯 Dónde enfocar ahora</h3>
        <p class="kpi__sub" style="margin:-.3rem 0 .6rem">Lo prioritario primero. Toca para ir a la evaluación o al plan.</p>
        <div class="foco-list" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:.55rem">${focos.join("")}</div>
      </div>

      <div class="card" style="margin-top:1rem">
        <h3 class="card__title">📊 Comparativa · meta ${metaI}%</h3>
        <p class="kpi__sub" style="margin:-.3rem 0 .6rem">De menor a mayor cumplimiento. La línea punteada marca la meta; el chip indica si está en meta.</p>
        <div class="grid grid--2" style="align-items:start;gap:1.4rem">
          <div><div class="kpi__label" style="margin:0 0 .3rem">Por guía</div>
            ${porGuia.length ? U.charts.bars(porGuia, { meta: metaI, colorBy: "item", metaMarker: true }) : u.empty("Sin datos por guía.")}</div>
          <div><div class="kpi__label" style="margin:0 0 .3rem">Por unidad <span class="kpi__sub" style="font-weight:600">· cada unidad con su color</span></div>
            ${porUnidad.length ? U.charts.bars(porUnidad, { meta: metaI, colorBy: "item", metaMarker: true }) : u.empty("Sin datos por unidad.")}</div>
        </div>
      </div>

      ${rnaoIndPanel()}`;
  }

  /* ===================== PLAN DE INTERVENCIÓN RNAO/BPSO ===================== */
  const EST_SEG = ["Pendiente", "En curso", "Completado", "Retrasado"];
  const FREC_ACC = ["—", "Diario", "Cada turno", "Semanal", "Quincenal", "Mensual", "Bimensual", "Trimestral", "Semestral", "Anual", "Según hallazgos"];
  // Medios de verificación sugeridos (se pueden elegir o escribir uno propio)
  const VERIF_OPTS = ["Auditoría clínica", "Registro en ficha clínica", "Hoja de enfermería", "Lista de verificación / checklist", "Registro de asistencia", "Supervisión en terreno", "Reporte de indicador", "Planilla de monitoreo", "Acta o documento", "Fotografía / registro visual", "Feedback al equipo"];
  const PIN_COLS = {
    seguimientos: [{ f: "fecha", label: "Fecha", type: "date" }, { f: "descripcion", label: "Descripción / avance" }, { f: "avance", label: "% avance", type: "number" }, { f: "estado", label: "Estado", type: "select", options: EST_SEG }],
    acciones: [{ f: "accion", label: "Acción / actividad de mejora" }, { f: "responsable", label: "Responsable" }, { f: "regularidad", label: "Regularidad", type: "select", options: FREC_ACC }, { f: "plazo", label: "Plazo", type: "date" }, { f: "estado", label: "Estado", type: "select", options: EST_SEG }, { f: "verificador", label: "Verificador", type: "datalist", options: VERIF_OPTS }]
  };
  const PIN_ADD = { seguimientos: "Agregar seguimiento", acciones: "Agregar acción / actividad" };
  const pinNum = v => (v === "" || v == null || isNaN(v)) ? null : Number(v);
  const pinPct = v => (v != null && String(v).trim() !== "" && !isNaN(v)) ? v + "%" : "—";

  function pinFld(name, label, help, opt) {
    opt = opt || {}; const u = ui(); const id = "pin-" + name;
    const req = opt.req ? ' <span class="pf-req">*</span>' : "";
    const val = opt.value == null ? "" : opt.value;
    let ctrl;
    if (opt.type === "textarea") ctrl = `<textarea class="input" id="${id}" data-pf="${name}" rows="${opt.rows || 2}" ${opt.req ? "data-req" : ""}>${u.esc(val)}</textarea>`;
    else if (opt.type === "select") ctrl = `<select class="input" id="${id}" data-pf="${name}">${(opt.options || []).map(o => `<option ${String(o) === String(val) ? "selected" : ""}>${u.esc(o)}</option>`).join("")}</select>`;
    else if (opt.list) {
      const listId = id + "-list";
      ctrl = `<input class="input" id="${id}" data-pf="${name}" type="text" list="${listId}" value="${u.esc(val)}" placeholder="${u.esc(opt.placeholder || "")}" ${opt.req ? "data-req" : ""}>`
        + `<datalist id="${listId}">${(opt.list || []).map(o => `<option value="${u.esc(o)}"></option>`).join("")}</datalist>`;
    }
    else ctrl = `<input class="input" id="${id}" data-pf="${name}" type="${opt.type || "text"}" value="${u.esc(val)}" ${opt.req ? "data-req" : ""}>`;
    return `<div class="pf-field ${opt.full ? "pf-field--full" : ""}"><label for="${id}">${u.esc(label)}${req}</label>${ctrl}${help ? `<span class="pf-help">${u.esc(help)}</span>` : ""}</div>`;
  }
  function pinSecH(n, t) { return `<div class="pf-sec-h"><span class="pf-sec-n">${n}</span><h3>${ui().esc(t)}</h3></div>`; }
  function pinRepRow(rep, values) {
    const u = ui(); const cols = PIN_COLS[rep]; values = values || {};
    return `<tr data-reprow>${cols.map(c => {
      const v = values[c.f] == null ? "" : values[c.f];
      let ctrl;
      if (c.type === "select") ctrl = `<select class="input input--sm" data-f="${c.f}">${c.options.map(o => `<option ${String(o) === String(v) ? "selected" : ""}>${u.esc(o)}</option>`).join("")}</select>`;
      else if (c.type === "datalist") { const dlId = "dl-" + rep + "-" + c.f; ctrl = `<input class="input input--sm" data-f="${c.f}" list="${dlId}" value="${u.esc(v)}" placeholder="Elige o escribe…"><datalist id="${dlId}">${(c.options || []).map(o => `<option value="${u.esc(o)}"></option>`).join("")}</datalist>`; }
      else ctrl = `<input class="input input--sm" data-f="${c.f}" type="${c.type || "text"}" value="${u.esc(v)}">`;
      return `<td>${ctrl}</td>`;
    }).join("")}<td class="pf-rep__x"><button type="button" class="btn-icon" data-reprm title="Quitar fila">🗑️</button></td></tr>`;
  }
  function pinRepTable(rep, rows) {
    const u = ui(); const cols = PIN_COLS[rep]; rows = (rows && rows.length) ? rows : [];
    return `<div class="pf-rep" data-rep="${rep}"><div class="table-wrap"><table class="tbl pf-rep__t"><thead><tr>${cols.map(c => `<th>${u.esc(c.label)}</th>`).join("")}<th></th></tr></thead>
      <tbody>${rows.map(r => pinRepRow(rep, r)).join("")}</tbody></table></div>
      <button type="button" class="btn btn--ghost btn--sm" data-repadd="${rep}">+ ${u.esc(PIN_ADD[rep])}</button></div>`;
  }

  // Plazo estimado (duración) a partir de las fechas inicio → término
  function duracionPlan(ini, fin) {
    if (!ini || !fin) return null;
    const a = new Date(String(ini).slice(0, 10) + "T12:00:00");
    const b = new Date(String(fin).slice(0, 10) + "T12:00:00");
    if (isNaN(a) || isNaN(b)) return null;
    const days = Math.round((b - a) / 86400000);
    if (days < 0) return { days, txt: "revisar fechas (el término es anterior al inicio)" };
    if (days === 0) return { days, txt: "mismo día" };
    const sem = Math.round(days / 7), mes = Math.floor(days / 30);
    let txt;
    if (days <= 21) txt = days + (days === 1 ? " día" : " días") + (days >= 7 ? " (~" + sem + " sem)" : "");
    else if (days < 75) txt = sem + " semanas (" + days + " días)";
    else txt = mes + " meses aprox. (" + days + " días)";
    return { days, txt };
  }
  function duracionLbl(ini, fin) {
    const d = duracionPlan(ini, fin);
    return d ? "⏱️ Plazo estimado: <strong>" + d.txt + "</strong>" : "⏱️ Plazo estimado: define inicio y término para calcularlo.";
  }
  // Sugerencias para el indicador de éxito: indicadores NQuIRE de la guía +
  // indicadores de práctica de esa guía (para elegir el que cierra la brecha).
  function nquireOpts(guia) {
    const nq = (U.data.nquireFor ? U.data.nquireFor(guia) : []).map(i => i.nombre);
    const prac = (U.data.INDICADORES && U.data.INDICADORES[guia]) ? U.data.INDICADORES[guia] : [];
    const seen = {}; const out = [];
    nq.concat(prac).forEach(n => { const k = (n || "").trim(); if (k && !seen[k.toLowerCase()]) { seen[k.toLowerCase()] = 1; out.push(k); } });
    return out;
  }
  // Opciones del desplegable del indicador de éxito según la guía elegida.
  // Incluye el valor actual (si fuera uno propio) y la opción "Otro (escribir)".
  function indicadorOptionsHTML(guia, current) {
    const u = ui(); const cur = (current || "").trim();
    const opts = nquireOpts(guia);
    const inList = cur && opts.some(o => o.toLowerCase() === cur.toLowerCase());
    let html = `<option value="">— Elige el indicador de éxito —</option>`;
    html += opts.map(o => `<option value="${u.esc(o)}"${(cur && o.toLowerCase() === cur.toLowerCase()) ? " selected" : ""}>${u.esc(o)}</option>`).join("");
    if (cur && !inList) html += `<option value="${u.esc(cur)}" selected>${u.esc(cur)} (actual)</option>`;
    html += `<option value="__otro__">✎ Otro (escribir)…</option>`;
    return html;
  }
  // Muestra bajo el campo la ficha NQuIRE (tipo, código y fórmula) como guía al
  // confeccionar el plan; se actualiza al escribir/elegir el indicador.
  function renderNquireHint(box) {
    const el = box.querySelector("#pin-nquire-hint");
    if (!el) return;
    const sel = box.querySelector("#pin-indicador");
    let val = sel ? sel.value : "";
    if (val === "__otro__") { const o = box.querySelector("#pin-indicador-otro"); val = o ? o.value : ""; }
    const u = ui();
    const nq = (U.data.nquireByName && val.trim()) ? U.data.nquireByName(val) : null;
    if (!nq) { el.style.display = "none"; el.innerHTML = ""; return; }
    const tc = { "Proceso": "#176ac0", "Resultado": "#2f9d57", "Estructura": "#7a5cd0" }[nq.tipo] || "#176ac0";
    el.style.display = "";
    el.innerHTML = `<div style="border:1px solid ${tc}44;background:${tc}0f;border-radius:12px;padding:.7rem .85rem">
        <div style="font-weight:800;color:${tc};font-size:.82rem;letter-spacing:.3px;text-transform:uppercase;margin-bottom:.25rem">📐 Indicador NQuIRE — guía</div>
        <div style="font-weight:700">${u.esc(nq.nombre)}
          <span class="tag" style="background:${tc}1f;color:${tc};border:1px solid ${tc}55">${u.esc(nq.tipo)}</span>
          ${nq.codigo ? `<span class="mono" style="font-size:11px">${u.esc(nq.codigo)}</span>` : `<span class="muted" style="font-size:11px">código por confirmar</span>`}</div>
        ${nq.formula ? `<div style="margin-top:.3rem;font-size:.9rem"><b>Fórmula:</b> ${u.esc(nq.formula)}</div>` : ""}
        ${nq.descripcion ? `<div style="margin-top:.2rem;font-size:.82rem;color:var(--text-2)">${u.esc(nq.descripcion)}</div>` : ""}
        ${nq.recomendaciones ? `<div style="margin-top:.2rem;font-size:.82rem;color:var(--text-2)"><b>Recomendaciones:</b> ${u.esc(nq.recomendaciones)}</div>` : ""}
      </div>`;
  }
  function planFormHTML(data) {
    return `<div class="plan-form">
      <p class="pf-help" style="margin:.1rem 0 .7rem">Estructura basada en las Orientaciones Técnicas del Programa BPSO (MINSAL) — ciclo <b>Conocimiento a la Acción</b> (RNAO).</p>
      <section class="pf-section">${pinSecH(1, "Identificación de la brecha")}
        <p class="pf-help" style="margin:.1rem 0 .6rem">Análisis de la situación local: dónde está la brecha entre la práctica y la recomendación.</p>
        <div class="pf-grid">
          ${pinFld("unidad", "Unidad", "Unidad con baja adherencia, brecha o incumplimiento.", { value: data.unidad, type: "select", options: ["—"].concat(CAT().unidades), req: true })}
          ${pinFld("guia", "Guía BPSO", "Guía de buenas prácticas de referencia.", { value: data.guia, type: "select", options: CAT().guiasArea, req: true })}
          ${pinFld("coordinador", "Responsable del plan (Coordinador/a)", "Quién lidera y responde por el plan ante la jefatura/MINSAL. Aparece en la portada y en los aspectos generales.", { value: data.coordinador, full: true })}
          ${pinFld("liderGuia", "Líder de guía", "Enfermero/a líder de la implementación de la guía BPSO.", { value: data.liderGuia })}
          ${pinFld("coliderGuia", "Colíder de guía (unidad)", "Colíder de la guía en la unidad implementadora.", { value: data.coliderGuia })}
          ${pinFld("responsableUnidad", "Responsable de la unidad", "Jefatura o responsable clínico de la unidad.", { value: data.responsableUnidad, full: true })}
          <div class="pf-field pf-field--full">
            <label for="pin-indicador">Indicador de éxito (NQuIRE)</label>
            <select class="input" id="pin-indicador" data-pf="indicador">${indicadorOptionsHTML(data.guia, data.indicador)}</select>
            <input class="input" id="pin-indicador-otro" data-pf="indicadorOtro" type="text" placeholder="Escribe el indicador…" style="display:none;margin-top:.45rem" value="">
            <span class="pf-help">Elige el indicador NQuIRE de la guía (su código y fórmula aparecen abajo). Las opciones cambian según la guía. Usa «Otro» para escribir uno propio.</span>
          </div>
          <div class="pf-field pf-field--full" id="pin-nquire-hint" style="display:none"></div>
          ${pinFld("lineaBase", "Línea base (%)", "Cumplimiento total de la guía (medición inicial).", { value: data.lineaBase, type: "number" })}
          ${pinFld("meta", "Meta (%)", "Meta de cumplimiento comprometida.", { value: data.meta, type: "number" })}
          ${pinFld("brecha", "Brecha a trabajar", "Nombre de la brecha o recomendación con menor cumplimiento.", { value: data.brecha, full: true })}
          ${pinFld("brechaPct", "% de la brecha", "Cumplimiento que tuvo esa brecha.", { value: data.brechaPct, type: "number" })}
        </div></section>
      <section class="pf-section">${pinSecH(2, "Recomendación a implementar")}
        <p class="pf-help" style="margin:.1rem 0 .6rem">Adaptación de la recomendación de la guía al contexto local y objetivo del plan.</p>
        <div class="pf-grid">
          ${pinFld("recomendacion", "Recomendación abordada", "Recomendación específica de la guía que se adapta al contexto local.", { value: data.recomendacion, type: "textarea", full: true })}
          ${pinFld("objetivo", "Objetivo del plan", "Qué se busca lograr con el plan.", { value: data.objetivo, type: "textarea", req: true, full: true })}
        </div></section>
      <section class="pf-section">${pinSecH(3, "Barreras y facilitadores")}
        <p class="pf-help" style="margin:.1rem 0 .6rem">Condiciones que dificultan o favorecen el uso de la recomendación, y recursos requeridos.</p>
        <div class="pf-grid">
          ${pinFld("barrerasFacilitadores", "Barreras y facilitadores", "Barreras y facilitadores para el uso del conocimiento.", { value: data.barrerasFacilitadores, type: "textarea", full: true })}
          ${pinFld("recursos", "Recursos (disponibles / necesarios)", "¿Hay recursos disponibles? ¿Se necesitan recursos?", { value: data.recursos, type: "textarea", full: true })}
        </div></section>
      <section class="pf-section">${pinSecH(4, "Plan de Implementación")}
        <p class="pf-help" style="margin:.1rem 0 .6rem">Selección de intervenciones: ¿Qué? · ¿Quién? · ¿Para cuándo?, más la cronología y el plan de comunicación.</p>
        <div class="pf-rep-lbl">Acciones a implementar <span class="pf-help">Cada tarea concreta para cerrar la brecha, con responsable, regularidad, plazo, estado y verificador.</span></div>
        ${pinRepTable("acciones", data.acciones)}
        <div class="pf-grid" style="margin-top:.6rem">
          ${pinFld("etapas", "Etapas generales de implementación", "Una etapa por línea (formato plan de trabajo MINSAL). Ej: Capturar el conocimiento local · Identificar y preparar líderes clínicos · Ejecutar y difundir · Formación de formadores.", { value: data.etapas, type: "textarea", rows: 3, full: true })}
        </div>
        <div class="pf-grid" style="margin-top:.6rem">
          ${pinFld("plazoInicio", "Cronología · inicio", "", { value: data.plazoInicio, type: "date" })}
          ${pinFld("plazoFin", "Cronología · término", "Fecha comprometida de término.", { value: data.plazoFin, type: "date" })}
        </div>
        <div class="pf-duracion" id="pf-duracion" style="grid-column:1/-1;margin:.2rem 0 .5rem;padding:.5rem .75rem;border-radius:10px;background:var(--surface-2);font-size:.9rem">${duracionLbl(data.plazoInicio, data.plazoFin)}</div>
        <div class="pf-grid">
          ${pinFld("comunicacionInvolucrados", "Plan de comunicación · ¿Quiénes?", "Personas o equipos involucrados en el cambio.", { value: data.comunicacionInvolucrados, type: "textarea", full: true })}
          ${pinFld("comunicacionForma", "Plan de comunicación · ¿Cómo y con qué frecuencia?", "Cómo se comunica el cambio y con qué frecuencia.", { value: data.comunicacionForma, type: "textarea", full: true })}
        </div></section>
      <section class="pf-section">${pinSecH(5, "Monitoreo del uso del conocimiento")}
        <p class="pf-help" style="margin:.1rem 0 .6rem">Seguimiento periódico de la adopción de la recomendación.</p>
        <div class="pf-grid">
          ${pinFld("frecuenciaSeg", "Frecuencia de seguimiento", "Cada cuánto se revisa el plan.", { value: data.frecuenciaSeg, type: "select", options: ["—", "Semanal", "Quincenal", "Mensual", "Bimensual", "Trimestral", "Semestral", "Anual"] })}
        </div>
        <div class="pf-help" style="margin:.1rem 0 .4rem;padding:.5rem .75rem;border-radius:10px;background:var(--surface-2)">📊 El <b>avance del plan</b> se calcula automáticamente según el estado de las acciones (Completado = 100%, En curso = 50%). No necesitas estimarlo a mano.</div>
        <div class="pf-rep-lbl">Seguimientos cronológicos <span class="pf-help">Registra cada revisión con fecha, avance y estado.</span></div>
        ${pinRepTable("seguimientos", data.seguimientos)}</section>
      <section class="pf-section">${pinSecH(6, "Resultados esperados y cierre")}
        <p class="pf-help" style="margin:.1rem 0 .6rem">Resultados esperados por año (matriz de trabajo RNAO) y motivo de cierre.</p>
        <div class="pf-grid">
          ${pinFld("resultadoA1", "Resultado esperado · Año 1", "Qué se espera lograr el primer año.", { value: data.resultadoA1, type: "textarea", full: true })}
          ${pinFld("resultadoA2", "Resultado esperado · Año 2", "Qué se espera lograr el segundo año.", { value: data.resultadoA2, type: "textarea", full: true })}
          ${pinFld("resultadoA3", "Resultado esperado · Año 3", "Qué se espera lograr el tercer año.", { value: data.resultadoA3, type: "textarea", full: true })}
          ${pinFld("anioInicio", "Año de inicio (para la matriz)", "Ej: 2025. Si lo dejas vacío se usa el año del plazo de inicio.", { value: data.anioInicio, type: "number" })}
        </div>
        ${pinFld("motivoCierre", "Motivo de cierre / reapertura", "Se conserva al cerrar o reabrir el plan.", { value: data.motivoCierre, full: true })}</section>
    </div>`;
  }

  function readPlanForm(box) {
    const d = {};
    box.querySelectorAll("[data-pf]").forEach(el => { d[el.dataset.pf] = (el.value || "").trim(); });
    Object.keys(PIN_COLS).forEach(rep => {
      const cols = PIN_COLS[rep];
      d[rep] = [...box.querySelectorAll(`[data-rep="${rep}"] [data-reprow]`)].map(tr => {
        const o = {}; cols.forEach(c => { const el = tr.querySelector(`[data-f="${c.f}"]`); o[c.f] = el ? (el.value || "").trim() : ""; }); return o;
      }).filter(o => Object.keys(o).some(k => o[k] !== ""));
    });
    return d;
  }
  function savePlan(box, current, opts) {
    opts = opts || {}; const u = ui();
    const d = readPlanForm(box);
    // Indicador de éxito: si se eligió "Otro", usar el texto escrito.
    if (d.indicador === "__otro__") d.indicador = (d.indicadorOtro || "").trim();
    delete d.indicadorOtro;
    // Vincula el indicador de éxito con el catálogo NQuIRE (código para trazabilidad).
    d.indicadorCodigo = (U.data.nquireByName && (U.data.nquireByName(d.indicador) || {}).codigo) || "";
    box.querySelectorAll(".pf-field--err").forEach(x => x.classList.remove("pf-field--err"));
    const faltan = [];
    if (!d.unidad || d.unidad === "—") faltan.push("unidad");
    if (!d.guia) faltan.push("guia");
    if (!d.objetivo) faltan.push("objetivo");
    faltan.forEach(n => { const el = box.querySelector(`[data-pf="${n}"]`); if (el) el.closest(".pf-field").classList.add("pf-field--err"); });
    if (faltan.length) { u.toast("Completa los campos obligatorios: Unidad, Guía y Objetivo", "danger"); return null; }
    const base = current || {};
    const rec = Object.assign({}, base, d, { estadoCierre: base.estadoCierre || "Abierto", fechaModificacion: new Date().toISOString() });
    let saved;
    if (current) { S().update("planesIntervencion", current.id, rec); saved = S().get("planesIntervencion", current.id); }
    else { saved = S().insert("planesIntervencion", Object.assign({ estadoCierre: "Abierto", fechaCreacion: new Date().toISOString() }, rec)); }
    const docId = U.docsEditor.syncLinkedPlanDoc(saved);
    if (saved.docId !== docId) { S().update("planesIntervencion", saved.id, { docId }); saved.docId = docId; }
    if (!opts.silent) u.toast("Plan guardado y documento sincronizado", "ok");
    return saved;
  }

  function openPlanEditor(box, plan) {
    const u = ui();
    // Migración: las "actividades" antiguas se fusionan en "acciones" (sección unificada).
    if (plan && Array.isArray(plan.actividades) && plan.actividades.length) {
      const mig = plan.actividades.filter(a => a && (a.actividad || "").trim())
        .map(a => ({ accion: a.actividad, responsable: a.responsable || "", regularidad: "—", plazo: "", estado: "Pendiente", verificador: a.verificador || "" }));
      if (mig.length) { S().update("planesIntervencion", plan.id, { acciones: (plan.acciones || []).concat(mig), actividades: [] }); plan = S().get("planesIntervencion", plan.id); }
    }
    const data = plan || { seguimientos: [], acciones: [], estadoCierre: "Abierto", coordinador: (U.auth.current() || {}).nombre };
    let current = plan;
    const cerrado = data.estadoCierre === "Cerrado";
    box.innerHTML = `
      <div class="doc-bar no-print" style="margin-bottom:.8rem">
        <button class="btn btn--ghost btn--sm" id="pin-back">← Volver a planes</button>
        <div class="doc-bar__title"><span class="tag" style="background:#12b5a522;color:#0f8f83">🧭 Plan de Intervención RNAO/BPSO</span> <span class="badge badge--${cerrado ? "ok" : "warn"}">${cerrado ? "Cerrado" : "Abierto"}</span></div>
        <div class="btn-row">
          <button class="btn btn--ghost btn--sm" id="pin-doc">📄 Documento vinculado</button>
          <button class="btn btn--ghost btn--sm" id="pin-pdf">⬇️ PDF</button>
          <button class="btn btn--ghost btn--sm" id="pin-cierre">${cerrado ? "🔓 Reabrir plan" : "🔒 Cerrar plan"}</button>
          <button class="btn btn--primary btn--sm" id="pin-save">💾 Guardar</button>
        </div>
      </div>
      <div class="doc-linked no-print" style="margin-bottom:1rem">📎 Al guardar, este plan genera y sincroniza su documento <strong>“Plan de Mejora”</strong> en Gestión Documental. La información se registra una sola vez y no se duplica.${cerrado && data.fechaCierre ? ` · <strong>Cerrado</strong> el ${u.fechaCL(data.fechaCierre)}.` : ""}</div>
      ${planFormHTML(data)}`;

    document.getElementById("pin-back").onclick = () => planList(box);
    // Indicador de éxito: desplegable por guía + opción "Otro (escribir)"
    const indSel = box.querySelector("#pin-indicador");
    const indOtro = box.querySelector("#pin-indicador-otro");
    const guiaSel = box.querySelector('[data-pf="guia"]');
    const syncOtro = () => {
      const on = indSel && indSel.value === "__otro__";
      if (indOtro) { indOtro.style.display = on ? "" : "none"; if (on) indOtro.focus(); }
    };
    if (indSel) indSel.addEventListener("change", () => { syncOtro(); renderNquireHint(box); });
    if (indOtro) indOtro.addEventListener("input", () => renderNquireHint(box));
    if (guiaSel) guiaSel.addEventListener("change", () => {
      // Al cambiar la guía se repueblan las opciones, conservando lo ya elegido.
      const curVal = (indSel && indSel.value === "__otro__") ? (indOtro ? indOtro.value : "") : (indSel ? indSel.value : "");
      if (indSel) indSel.innerHTML = indicadorOptionsHTML(guiaSel.value, curVal);
      syncOtro(); renderNquireHint(box);
    });
    // Sincroniza las opciones del indicador con la guía mostrada al abrir
    // (en un plan nuevo la guía parte en su primer valor por defecto).
    if (guiaSel && indSel) {
      const curVal = (indSel.value === "__otro__") ? (indOtro ? indOtro.value : "") : indSel.value;
      indSel.innerHTML = indicadorOptionsHTML(guiaSel.value, curVal);
    }
    syncOtro();
    renderNquireHint(box);
    const bindRm = () => box.querySelectorAll("[data-reprm]").forEach(b => b.onclick = () => b.closest("tr").remove());
    box.querySelectorAll("[data-repadd]").forEach(b => b.onclick = () => {
      const rep = b.dataset.repadd;
      box.querySelector(`[data-rep="${rep}"] tbody`).insertAdjacentHTML("beforeend", pinRepRow(rep, {}));
      bindRm();
    });
    bindRm();

    // Plazo estimado en vivo al cambiar las fechas
    const updDur = () => {
      const ini = (box.querySelector('[data-pf="plazoInicio"]') || {}).value;
      const fin = (box.querySelector('[data-pf="plazoFin"]') || {}).value;
      const el = box.querySelector("#pf-duracion");
      if (el) el.innerHTML = duracionLbl(ini, fin);
    };
    ["plazoInicio", "plazoFin"].forEach(n => { const el = box.querySelector(`[data-pf="${n}"]`); if (el) el.addEventListener("input", updDur); });

    document.getElementById("pin-save").onclick = () => { const s = savePlan(box, current); if (s) { current = s; openPlanEditor(box, s); } };
    document.getElementById("pin-doc").onclick = () => { const s = savePlan(box, current, { silent: true }); if (s && s.docId) U.router.go(docRoute(s.docId)); };
    document.getElementById("pin-pdf").onclick = () => { const s = savePlan(box, current, { silent: true }); if (s && s.docId) U.docsEditor.printDocById(s.docId); };
    document.getElementById("pin-cierre").onclick = () => {
      const s = savePlan(box, current, { silent: true }); if (!s) return;
      const cerrar = s.estadoCierre !== "Cerrado";
      S().update("planesIntervencion", s.id, cerrar
        ? { estadoCierre: "Cerrado", fechaCierre: new Date().toISOString() }
        : { estadoCierre: "Abierto", fechaReapertura: new Date().toISOString() });
      u.toast(cerrar ? "Plan cerrado" : "Plan reabierto", "ok");
      openPlanEditor(box, S().get("planesIntervencion", s.id));
    };
  }

  // Etiqueta de unidad con color propio (para reconocer planes por unidad)
  function uniTag(unidad) {
    return U.data.unidadChip ? U.data.unidadChip(unidad) : `<span class="tag">${ui().esc(unidad || "—")}</span>`;
  }
  function gTag(guia) {
    return U.data.guiaChip ? U.data.guiaChip(guia) : `<span class="tag">${ui().esc(guia || "Guía")}</span>`;
  }
  // Avance del plan = cuánto lleva completo, según el estado de sus acciones
  // (Completado = 1, En curso = 0,5). Un plan cerrado cuenta como 100%.
  function planAvance(pl) {
    const accs = pl.acciones || [];
    const done = accs.filter(a => /complet/i.test(a.estado || "")).length;
    const curso = accs.filter(a => /curso/i.test(a.estado || "")).length;
    const pct = accs.length ? Math.round((done + curso * 0.5) / accs.length * 100) : 0;
    return { pct: pl.estadoCierre === "Cerrado" ? 100 : pct, done, curso, total: accs.length };
  }
  function planCard(pl) {
    const u = ui();
    const cerrado = pl.estadoCierre === "Cerrado";
    const a = planAvance(pl);
    const color = cerrado || a.pct >= 70 ? "var(--verde)" : (a.pct >= 40 ? "var(--naranjo)" : "var(--danger)");
    const avDetalle = a.total ? `${a.done} de ${a.total} acción(es) completada(s)${a.curso ? " · " + a.curso + " en curso" : ""}` : "Sin acciones registradas aún";
    return `<div class="card" style="border-left:4px solid ${color}">
      <div class="card__head"><div>${gTag(pl.guia)} ${uniTag(pl.unidad)}</div>
        <span class="badge badge--${cerrado ? "ok" : "warn"}">${cerrado ? "Cerrado" : "Abierto"}</span></div>
      <h4 class="doc-card__title" style="margin:.4rem 0 .2rem">${u.esc(pl.indicador || pl.objetivo || "Plan de intervención")}</h4>
      ${pl.brecha ? `<div class="kpi__sub">Meta ${pinPct(pl.meta)} · Brecha: ${u.esc(pl.brecha)}${pl.brechaPct !== "" && pl.brechaPct != null ? " (" + pinPct(pl.brechaPct) + ")" : ""}</div>` : `<div class="kpi__sub">Meta ${pinPct(pl.meta)}</div>`}
      <div class="pin-avance">
        <div class="pin-avance__top"><span>Avance del plan</span><b style="color:${color}">${a.pct}%</b></div>
        <div class="pin-prog"><div class="pin-prog__bar" style="width:${a.pct}%;background:${color}"></div></div>
        <div class="kpi__sub">${avDetalle}</div>
      </div>
      ${(() => { const d = duracionPlan(pl.plazoInicio, pl.plazoFin); return d ? `<div class="kpi__sub">⏱️ ${pl.plazoInicio && pl.plazoFin ? u.fechaCL(pl.plazoInicio) + " → " + u.fechaCL(pl.plazoFin) : u.esc(d.txt)}</div>` : ""; })()}
      <div class="btn-row" style="margin-top:.6rem;flex-wrap:wrap">
        <button class="btn btn--primary btn--sm" data-plopen="${pl.id}">Abrir</button>
        <button class="btn btn--ghost btn--sm" data-pldoc="${pl.id}" title="Documento Plan de Mejora vinculado">📄 Documento</button>
        <button class="btn btn--ghost btn--sm" data-plpdf="${pl.id}">⬇️ PDF</button>
        <button class="btn-icon" data-pldel="${pl.id}" title="Eliminar">🗑️</button>
      </div></div>`;
  }

  function planList(box) {
    const u = ui();
    const planes = S().all("planesIntervencion").sort((a, b) => new Date(b.fechaModificacion || b.fechaCreacion || 0) - new Date(a.fechaModificacion || a.fechaCreacion || 0));
    box.innerHTML = `<div class="section__head">
        <p class="section__hint">Planes de intervención RNAO/BPSO para cerrar brechas en la <strong>implementación de guías de buenas prácticas</strong>. Cada plan genera su documento “Plan de Mejora” con la matriz de trabajo. <span class="muted">(Los planes de cumplimiento de la Norma Técnica 234 se gestionan aparte, en NT 234 → Plan de Mejora.)</span></p>
        <button class="btn btn--primary btn--sm" id="newPlan">+ Nuevo plan</button>
      </div>
      ${planes.length ? `<div class="grid grid--3">${planes.map(planCard).join("")}</div>`
        : u.empty("Aún no hay planes de intervención.", "Crea uno aquí, o genéralo desde un indicador bajo la meta en “Evaluación de la guía”.", "🧭")}`;
    document.getElementById("newPlan").onclick = () => openPlanEditor(box, null);
    box.querySelectorAll("[data-plopen]").forEach(b => b.onclick = () => openPlanEditor(box, S().get("planesIntervencion", b.dataset.plopen)));
    box.querySelectorAll("[data-pldoc]").forEach(b => b.onclick = () => {
      const pl = S().get("planesIntervencion", b.dataset.pldoc); const docId = U.docsEditor.syncLinkedPlanDoc(pl);
      S().update("planesIntervencion", pl.id, { docId }); U.router.go(docRoute(docId));
    });
    box.querySelectorAll("[data-plpdf]").forEach(b => b.onclick = () => {
      const pl = S().get("planesIntervencion", b.dataset.plpdf); const docId = U.docsEditor.syncLinkedPlanDoc(pl);
      S().update("planesIntervencion", pl.id, { docId }); U.docsEditor.printDocById(docId);
    });
    box.querySelectorAll("[data-pldel]").forEach(b => b.onclick = () =>
      u.confirmDelete("¿Eliminar este plan de intervención? El documento vinculado se conserva.", () => { S().remove("planesIntervencion", b.dataset.pldel); planList(box); }));
  }

  // Dos formatos: plan de intervención completo y plan operativo (solo cuadro, compartido con NT 234)
  let _planFmt = "completo";
  function planesTab(box, params) {
    if (params && params.plan) {
      const pl = S().get("planesIntervencion", params.plan);
      if (pl) { openPlanEditor(box, pl); return; }
    }
    if (params && params.fmt) _planFmt = params.fmt;
    box.innerHTML = `<div class="pop-sw no-print"><button class="pop-sw__b${_planFmt === "completo" ? " is-on" : ""}" data-pfmt="completo">📄 Plan de intervención completo</button><button class="pop-sw__b${_planFmt === "cuadro" ? " is-on" : ""}" data-pfmt="cuadro">📋 Plan operativo (cuadro)</button></div><div id="pl-body"></div>`;
    box.querySelectorAll("[data-pfmt]").forEach(b => b.onclick = () => { _planFmt = b.dataset.pfmt; planesTab(box, {}); });
    const inner = box.querySelector("#pl-body");
    if (_planFmt === "cuadro" && U.planOp) U.planOp.render(inner, { programa: "RNAO / BPSO" }); else planList(inner);
  }

  // Generar un plan desde un indicador bajo meta (deja la brecha precargada)
  function crearPlanDesde(e, ind, meta) {
    const plan = S().insert("planesIntervencion", {
      unidad: e.unidad || "—", guia: e.guia || "", indicador: ind.nombre, recomendacion: "",
      lineaBase: ind.pct, meta: meta, brecha: ind.nombre, brechaPct: ind.pct,
      objetivo: "", actividades: [], seguimientos: [], acciones: [],
      plazoInicio: "", plazoFin: "", avance: "", estadoCierre: "Abierto",
      coordinador: (U.auth.current() || {}).nombre, fechaCreacion: new Date().toISOString()
    });
    const docId = U.docsEditor.syncLinkedPlanDoc(plan);
    S().update("planesIntervencion", plan.id, { docId });
    ui().toast("Plan de intervención creado", "ok");
    U.router.go("#/coord/m3?tab=planes&plan=" + plan.id);
  }

  /* ===================== GUÍAS BPSO ===================== */
  // Unidades implementadoras (múltiples) con jefatura y líder de Buenas Prácticas
  function guiaUnidades(rec) {
    if (rec && Array.isArray(rec.unidades) && rec.unidades.length) return rec.unidades;
    // Puede venir como texto ("UTI, UCM") o como lista (semilla inicial: []).
    const ui0 = rec && rec.unidadesImplementadoras;
    const lista = Array.isArray(ui0) ? ui0 : (typeof ui0 === "string" ? ui0.split(",") : []);
    if (lista.length) return lista.map(s => (s && typeof s === "object") ? { unidad: String(s.unidad || "").trim(), jefatura: s.jefatura || "", lider: s.lider || "", colider: s.colider || "" } : { unidad: String(s || "").trim() }).filter(x => x.unidad);
    return [];
  }
  function guiaUnitRow(r) {
    const u = ui(); r = r || {};
    const opts = CAT().unidades.filter(x => !/todas las unidades/i.test(x));
    return `<tr data-urow>
      <td><select class="input input--sm" data-f="unidad"><option value="">Seleccionar…</option>${opts.map(o => `<option ${String(o) === String(r.unidad || "") ? "selected" : ""}>${u.esc(o)}</option>`).join("")}</select></td>
      <td><input class="input input--sm" data-f="jefatura" value="${u.esc(r.jefatura || "")}" placeholder="Jefatura de la unidad"></td>
      <td><input class="input input--sm" data-f="lider" value="${u.esc(r.lider || "")}" placeholder="Líder de Buenas Prácticas"></td>
      <td><input class="input input--sm" data-f="colider" value="${u.esc(r.colider || "")}" placeholder="Co-líder de guía"></td>
      <td class="pf-rep__x"><button type="button" class="btn-icon" data-urm title="Quitar unidad">🗑️</button></td></tr>`;
  }
  function guiaUnidadesHTML(rows) {
    rows = (rows && rows.length) ? rows : [{}];
    return `<div class="field" style="grid-column:1/-1">
      <label>Unidades implementadoras</label>
      <div class="kpi__sub" style="margin-bottom:.35rem">Agrega una o más unidades, cada una con su jefatura, su líder de Buenas Prácticas y su co-líder de guía.</div>
      <div class="pf-rep" id="guia-units"><div class="table-wrap"><table class="tbl pf-rep__t"><thead><tr>
        <th>Unidad</th><th>Jefatura</th><th>Líder de Buenas Prácticas</th><th>Co-líder de guía</th><th></th></tr></thead>
        <tbody>${rows.map(guiaUnitRow).join("")}</tbody></table></div>
        <button type="button" class="btn btn--ghost btn--sm" id="guia-addunit">+ Agregar unidad</button></div></div>`;
  }
  /* ---- Comité implementador: tabla separada (nombre, cargo, unidad, funciones) ---- */
  function guiaComite(rec) {
    return (rec && Array.isArray(rec.comite) && rec.comite.length) ? rec.comite : [];
  }
  function guiaComiteRow(r) {
    const u = ui(); r = r || {};
    const opts = CAT().unidades;
    return `<tr data-crow>
      <td><input class="input input--sm" data-cf="nombre" value="${u.esc(r.nombre || "")}" placeholder="Nombre"></td>
      <td><input class="input input--sm" data-cf="cargo" value="${u.esc(r.cargo || "")}" placeholder="Cargo"></td>
      <td><select class="input input--sm" data-cf="unidad"><option value="">—</option>${opts.map(o => `<option ${String(o) === String(r.unidad || "") ? "selected" : ""}>${u.esc(o)}</option>`).join("")}</select></td>
      <td class="pf-rep__x"><button type="button" class="btn-icon" data-crm title="Quitar integrante">🗑️</button></td></tr>`;
  }
  function guiaComiteHTML(rows) {
    rows = (rows && rows.length) ? rows : [{}];
    return `<div class="field" style="grid-column:1/-1">
      <label>Comité implementador</label>
      <div class="kpi__sub" style="margin-bottom:.35rem">Comité por el que pasa la elección de las guías de buenas prácticas. Integrantes: nombre, cargo y unidad.</div>
      <div class="pf-rep" id="guia-comite"><div class="table-wrap"><table class="tbl pf-rep__t"><thead><tr>
        <th>Nombre</th><th>Cargo</th><th>Unidad</th><th></th></tr></thead>
        <tbody>${rows.map(guiaComiteRow).join("")}</tbody></table></div>
        <button type="button" class="btn btn--ghost btn--sm" id="guia-addcom">+ Agregar integrante</button></div></div>`;
  }
  function guiaDetalle(rec) {
    const u = ui();
    const arr = guiaUnidades(rec);
    const com = guiaComite(rec);
    const liderUni = rec.liderUnidad && rec.liderUnidad !== "—" ? u.esc(rec.liderUnidad) : "";
    // Co-líderes de guía: se toman de cada unidad implementadora que tenga uno.
    const coliders = arr.filter(x => x.colider && String(x.colider).trim() && x.colider !== "—")
      .map(x => ({ name: x.colider, unit: x.unidad || "" }));
    const uColor = un => (U.data.unidadColor ? U.data.unidadColor(un || "") : "#12b5a5");
    const unitCards = arr.length ? arr.map(x => `
      <div class="gd-card gd-card--unit" style="border-top:3px solid ${uColor(x.unidad)}">
        <div class="gd-card__title">🏥 ${u.esc(x.unidad || "—")}</div>
        <div class="gd-row"><span>Jefatura</span><b>${u.esc(x.jefatura || "—")}</b></div>
        <div class="gd-row"><span>Líder de Buenas Prácticas</span><b>${u.esc(x.lider || "—")}</b></div>
      </div>`).join("") : `<div class="gd-empty">Sin unidades registradas.</div>`;
    const comiteBlock = com.length ? `
      <h4 class="gd-h">Comité implementador <span class="gd-h__hint">· por el comité pasa la elección de las guías de buenas prácticas</span></h4>
      <div class="gd-grid">${com.map(x => `
        <div class="gd-card gd-card--com">
          <div class="gd-card__title">👤 ${u.esc(x.nombre || "—")}</div>
          <div class="gd-row"><span>Cargo</span><b>${u.esc(x.cargo || "—")}</b></div>
          <div class="gd-row"><span>Unidad</span><b>${u.esc(x.unidad || "—")}</b></div>
        </div>`).join("")}</div>`
      : (rec.comiteImplementador ? `<h4 class="gd-h">Comité implementador</h4><p class="narrativo">${u.esc(rec.comiteImplementador).replace(/\r?\n/g, "<br>")}</p>` : "");
    const partBlock = rec.participantes ? `<h4 class="gd-h">Participantes</h4><p class="narrativo">${u.esc(rec.participantes).replace(/\r?\n/g, "<br>")}</p>` : "";
    const css = `<style>${(window.UBPC.ui && window.UBPC.ui.JUST_CSS) || ""}
      .gd{font-size:13.5px}
      .gd-head{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin-bottom:.9rem}
      .gd-chip{display:inline-flex;align-items:center;gap:.3rem;padding:.22rem .65rem;border-radius:999px;background:var(--surface-2);font-size:12.5px;font-weight:600;color:var(--text)}
      .gd-lead{padding:.85rem 1rem;border-radius:12px;background:linear-gradient(135deg,rgba(18,181,165,.12),rgba(30,159,224,.10));border:1px solid var(--border);margin-bottom:1rem}
      .gd-lead__lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.03em;color:var(--text-muted);font-weight:700}
      .gd-lead__val{font-size:16px;font-weight:700;color:var(--text);margin-top:.1rem}
      .gd-lead__sub{font-size:12.5px;color:var(--text-muted);margin-top:.05rem}
      .gd-lead__colbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.03em;color:var(--text-muted);font-weight:700;margin-top:.7rem;padding-top:.6rem;border-top:1px dashed var(--border)}
      .gd-lead__co{display:flex;justify-content:space-between;gap:.7rem;font-size:13px;padding:.2rem 0}
      .gd-lead__co b{color:var(--text)}
      .gd-lead__co span{color:var(--text-muted)}
      .gd-h{margin:1.1rem 0 .55rem;font-size:14px;color:var(--text)}
      .gd-h__hint{font-weight:400;font-size:11.5px;color:var(--text-muted)}
      .gd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.7rem}
      .gd-card{border:1px solid var(--border);border-radius:11px;padding:.7rem .85rem;background:var(--surface)}
      .gd-card--unit{border-top:3px solid var(--verde,#12b5a5)}
      .gd-card--com{border-top:3px solid var(--morado,#7a5cd0)}
      .gd-card__title{font-weight:700;font-size:13.5px;margin-bottom:.5rem;color:var(--text)}
      .gd-row{display:flex;justify-content:space-between;gap:.7rem;padding:.28rem 0;border-top:1px dashed var(--border);font-size:12.5px}
      .gd-row:first-of-type{border-top:none}
      .gd-row span{color:var(--text-muted);white-space:nowrap}
      .gd-row b{text-align:right;color:var(--text)}
      .gd-empty{color:var(--text-muted);padding:.5rem}
    </style>`;
    u.modal({
      title: "Guía · " + (rec.nombre || ""), wide: true,
      body: `${css}<div class="gd">
        <div class="gd-head">
          ${rec.area ? `<span class="gd-chip">📚 ${u.esc(rec.area)}</span>` : ""}
          ${u.estadoBadge(rec.estado)}
          <span class="gd-chip">🏥 ${arr.length} unidad${arr.length === 1 ? "" : "es"}</span>
          ${rec.resolucion ? `<span class="gd-chip">📄 ${u.esc(rec.resolucion)}</span>` : ""}
        </div>
        <div class="gd-lead">
          <div class="gd-lead__lbl">⭐ Líder de guía</div>
          <div class="gd-lead__val">${u.esc(rec.liderGuia || "—")}</div>
          ${liderUni ? `<div class="gd-lead__sub">Unidad: ${liderUni}</div>` : ""}
          ${coliders.length ? `<div class="gd-lead__colbl">Co-líderes de guía</div>
            ${coliders.map(c => `<div class="gd-lead__co"><b>${u.esc(c.name)}</b>${c.unit ? `<span>${u.esc(c.unit)}</span>` : ""}</div>`).join("")}` : ""}
        </div>
        <h4 class="gd-h">Unidades implementadoras</h4>
        <div class="gd-grid">${unitCards}</div>
        ${comiteBlock}
        ${partBlock}
      </div>`,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button>`
    });
  }
  function guiasTab(box) {
    U.components.resource.mount(box, {
      collection: "guiasBPSO", title: "Guía BPSO", icon: "🧭", wideForm: true,
      hint: "Gestión de las Guías de Buenas Prácticas (BPSO) en implementación.",
      newLabel: "Nueva guía",
      emptyMsg: "Aún no hay guías registradas.",
      columns: [
        { key: "nombre", label: "Guía" },
        { key: "area", label: "Área", render: (r, u) => `<span class="tag">${u.esc(r.area || "—")}</span>` },
        { key: "estado", label: "Estado", badge: true },
        { key: "unidades", label: "Unidades implementadoras", exportVal: r => guiaUnidades(r).map(x => x.unidad + (x.jefatura ? " (jef: " + x.jefatura + ")" : "") + (x.lider ? " (líder: " + x.lider + ")" : "") + (x.colider ? " (co-líder: " + x.colider + ")" : "")).join(" · "),
          render: (r, u) => {
            const a = guiaUnidades(r);
            if (!a.length) return `<span class="muted">—</span>`;
            return `<div class="guia-units-cell">${a.map(x => {
              const tip = [x.jefatura ? "Jefatura: " + x.jefatura : "", x.lider ? "Líder BP: " + x.lider : "", x.colider ? "Co-líder: " + x.colider : ""].filter(Boolean).join(" · ");
              return `<span class="tag" ${tip ? `title="${u.esc(tip)}"` : ""}>${u.esc(x.unidad || "—")}</span>`;
            }).join("")}</div>`;
          } }
      ],
      fields: [
        { name: "nombre", label: "Nombre de la guía", required: true, full: true },
        { name: "area", label: "Área", type: "select", options: CAT().guiasArea },
        { name: "estado", label: "Estado", type: "select", options: ["Activa", "En preparación", "Inactiva"] },
        { name: "liderGuia", label: "Líder de guía" },
        { name: "liderUnidad", label: "Unidad del líder de guía", type: "select", options: ["—"].concat(CAT().unidades) },
        { name: "participantes", label: "Participantes", type: "textarea", full: true, hint: "Profesionales que participan en la implementación." },
        { name: "resolucion", label: "Resolución asignada (si hay)", full: true, hint: "N.º o referencia de la resolución, si existe." }
      ],
      defaults: () => ({ estado: "Activa" }),
      detail: guiaDetalle,
      onFormMount(m, rec) {
        const grid = m.querySelector(".form-grid");
        grid.insertAdjacentHTML("afterend", guiaUnidadesHTML(guiaUnidades(rec)) + guiaComiteHTML(guiaComite(rec)));
        const wrap = m.querySelector("#guia-units");
        const bindRm = () => wrap.querySelectorAll("[data-urm]").forEach(b => b.onclick = () => {
          if (wrap.querySelectorAll("[data-urow]").length > 1) b.closest("tr").remove();
          else ui().toast("Debe quedar al menos una unidad", "warn");
        });
        m.querySelector("#guia-addunit").onclick = () => { wrap.querySelector("tbody").insertAdjacentHTML("beforeend", guiaUnitRow({})); bindRm(); };
        bindRm();
        const cwrap = m.querySelector("#guia-comite");
        const bindCrm = () => cwrap.querySelectorAll("[data-crm]").forEach(b => b.onclick = () => b.closest("tr").remove());
        m.querySelector("#guia-addcom").onclick = () => { cwrap.querySelector("tbody").insertAdjacentHTML("beforeend", guiaComiteRow({})); bindCrm(); };
        bindCrm();
      },
      onBeforeSave(data, rec, m) {
        const rows = [...m.querySelectorAll("#guia-units [data-urow]")].map(tr => ({
          unidad: (tr.querySelector('[data-f="unidad"]').value || "").trim(),
          jefatura: (tr.querySelector('[data-f="jefatura"]').value || "").trim(),
          lider: (tr.querySelector('[data-f="lider"]').value || "").trim(),
          colider: (tr.querySelector('[data-f="colider"]').value || "").trim()
        })).filter(r => r.unidad || r.jefatura || r.lider || r.colider);
        data.unidades = rows;
        data.unidadesImplementadoras = rows.map(r => r.unidad).filter(Boolean).join(", ");
        const com = [...m.querySelectorAll("#guia-comite [data-crow]")].map(tr => ({
          nombre: (tr.querySelector('[data-cf="nombre"]').value || "").trim(),
          cargo: (tr.querySelector('[data-cf="cargo"]').value || "").trim(),
          unidad: (tr.querySelector('[data-cf="unidad"]').value || "").trim()
        })).filter(r => r.nombre || r.cargo || r.unidad);
        data.comite = com;
        return data;
      }
    });
  }

  /* ===================== RED CHAMPION ===================== */
  /* ===================== RED CHAMPION + PARTICIPACIÓN (híbrido) =====================
     1) Registro del champion (quién es).
     2) Bitácora de participación individual (qué hace).
     3) Convocatorias (reuniones/capacitaciones) con lista de asistencia → tasa real.
     Los indicadores (nivel de actividad, % activos, tasa de asistencia) se calculan
     a partir de (2) y (3). */
  const CH_TIPOS = ["Reunión de la red", "Capacitación dictada", "Capacitación recibida", "Intervención clínica / mejora", "Acompañamiento en terreno", "Auditoría / ronda", "Difusión / sensibilización", "Intervención en entrega de turno", "Conversación", "Microcapacitación", "Otra"];
  const CH_ROLES = ["Asistió", "Lideró"];
  const CH_CONV_TIPOS = ["Reunión de la red", "Capacitación", "Auditoría / ronda", "Difusión / sensibilización", "Intervención en entrega de turno", "Conversación", "Microcapacitación", "Otra"];

  // Eventos de participación de un champion (bitácora + convocatorias a las que asistió)
  // Una entrada de bitácora se considera YA contada si el champion asistió a una
  // convocatoria el mismo día y con el mismo tema (o, sin tema, del mismo tipo).
  const normTxt = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  const tipoBase = t => normTxt(t).split(" ")[0];
  function esDuplicadaConv(p, convAsistidas) {
    const f = String(p.fecha || "").slice(0, 10);
    return convAsistidas.some(c => String(c.fecha || "").slice(0, 10) === f &&
      ((normTxt(p.tema) && normTxt(p.tema) === normTxt(c.tema)) || (!normTxt(p.tema) && tipoBase(p.tipo) && tipoBase(p.tipo) === tipoBase(c.tipo))));
  }
  function champEventos(champId, incluirDuplicadas) {
    const convA = S().all("convocatoriaChampion").filter(c => (c.asistentes || []).includes(champId));
    const bit = S().all("participacionChampion").filter(p => p.championId === champId)
      .map(p => ({ fecha: p.fecha, horas: Number(p.horas) || 0, tipo: p.tipo, rol: p.rol, tema: p.tema, origen: "bitacora", id: p.id, evidencia: p.evidencia, dup: esDuplicadaConv(p, convA) }))
      .filter(e => incluirDuplicadas || !e.dup);
    const conv = convA.map(c => ({ fecha: c.fecha, horas: Number(c.horas) || 0, tipo: c.tipo, rol: "Asistió", tema: c.tema, origen: "convocatoria", id: c.id }));
    return bit.concat(conv).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  }
  const NIVEL = {
    activo: { label: "Activo", color: "var(--verde)", ic: "🟢" },
    riesgo: { label: "En riesgo", color: "var(--naranjo)", ic: "🟡" },
    inactivo: { label: "Inactivo", color: "var(--danger)", ic: "🔴" },
    sindatos: { label: "Sin actividad aún", color: "var(--neutral)", ic: "⚪" }
  };
  // Duración: se guarda internamente en horas (decimal) pero se ingresa en
  // minutos u horas, para permitir micro-capacitaciones (ej. 5 minutos).
  function durToHoras(val, unidad) {
    const n = Number(val);
    if (isNaN(n) || n <= 0) return 0;
    return unidad === "horas" ? n : n / 60;
  }
  function fmtDur(h) {
    const mins = Math.round((Number(h) || 0) * 60);
    if (mins <= 0) return "0 min";
    if (mins < 60) return mins + " min";
    const hh = Math.floor(mins / 60), mm = mins % 60;
    return hh + " h" + (mm ? " " + mm + " min" : "");
  }
  function champStats(champId) {
    const evs = champEventos(champId);
    const horas = evs.reduce((a, e) => a + (e.horas || 0), 0);
    const ultima = evs.length ? new Date(evs[0].fecha) : null;
    const dias = ultima ? Math.floor((Date.now() - ultima.getTime()) / 86400000) : null;
    const lidera = evs.filter(e => /lider/i.test(e.rol || "")).length;
    // Recién agregado (sin participaciones) = "sin actividad aún"; luego se calcula
    // según los días desde su última participación registrada.
    const nivel = evs.length === 0 ? "sindatos" : (dias <= 60 ? "activo" : (dias <= 120 ? "riesgo" : "inactivo"));
    return { total: evs.length, horas, ultima, dias, lidera, nivel };
  }
  // Asistencia a convocatorias donde el champion fue convocado
  function champAsistencia(champId) {
    const conv = S().all("convocatoriaChampion").filter(c => (c.convocados || []).includes(champId));
    const asis = conv.filter(c => (c.asistentes || []).includes(champId)).length;
    return { convocado: conv.length, asistio: asis, tasa: conv.length ? Math.round(asis / conv.length * 100) : null };
  }

  function championTab(box) {
    renderChampion(box);
    // Acceso directo al reporte institucional de la Red Champion (Reportes)
    if (!box.querySelector(".ch-rep-link")) box.insertAdjacentHTML("afterbegin", `<div class="ch-rep-link no-print" style="display:flex;justify-content:flex-end;margin:-.2rem 0 .5rem"><a class="btn btn--ghost btn--sm" href="#/coord/reportes?rep=champion">📑 Reporte Estado Red Champion</a></div>`);
  }

  function renderChampion(box) {
    const u = ui();
    const SH = U.components.resource.secHead;
    box.innerHTML = `
      ${SH("📌", "Resumen de la red", "Champions activos, actividad reciente y composición")}
      <div id="ch-kpis"></div>
      ${SH("📈", "Evolución de las participaciones", "Por mes · bitácora y asistencia a convocatorias, sin contar dos veces")}
      <div id="ch-evo"></div>
      <div class="mod-sec ch-sec"><h3>⭐ Red de Champions</h3><p>➕ registra la participación de un Champion · 👁️ ver su ficha</p>
        <button class="btn btn--primary btn--sm" id="ch-part-grupal" style="margin-left:auto">👥 Registrar participación grupal</button></div>
      <div id="ch-registry"></div>
      ${SH("📅", "Convocatorias · reuniones y capacitaciones", "Crea la instancia y marca la asistencia; el portal calcula la tasa de participación")}
      <div id="ch-convoc"></div>`;
    document.getElementById("ch-part-grupal").onclick = () => bitacoraForm(null, () => renderChampion(box), "grupal");
    renderChampKpis(document.getElementById("ch-kpis"));
    renderChampEvo(document.getElementById("ch-evo"));
    mountRegistry(document.getElementById("ch-registry"), box);
    mountConvoc(document.getElementById("ch-convoc"), box);
  }

  // Color propio por jornada / turno (para distinguirlas de un vistazo)
  const JORNADA_COLOR = {
    "Diurno": "#e0912f", "Noche": "#5b34b0", "A": "#0f8f83", "B": "#176ac0",
    "C": "#37a04a", "D": "#e0526f", "Cuarto turno": "#7a5cd0", "Larga": "#0d6ea8"
  };
  const jornadaColor = t => JORNADA_COLOR[(t || "").trim()] || "#8a97a8";

  function renderChampKpis(el) {
    const u = ui();
    const all = S().all("redChampion");
    const activos = all.filter(c => c.estado === "Activo");
    const totalReg = all.filter(c => c.estado !== "Inactivo").length;
    const conActividad = activos.filter(c => champStats(c.id).nivel === "activo").length;
    // Participaciones del mes en curso
    const conv = S().all("convocatoriaChampion");
    const now = new Date(), mes = now.getMonth(), anio = now.getFullYear();
    const enMes = d => { const x = new Date(d); return x.getMonth() === mes && x.getFullYear() === anio; };
    const partMes = all.reduce((a, c) => a + champEventos(c.id).filter(e => enMes(e.fecha)).length, 0);
    const card = (lab, val, sub, color, ico) => `<div class="ch-kpi" style="--kc:${color}">
      <div class="ch-kpi__ico">${ico}</div>
      <div class="ch-kpi__main"><div class="ch-kpi__value">${val}</div>
        <div class="ch-kpi__label">${lab}</div>
        <div class="ch-kpi__sub">${sub}</div></div></div>`;
    // Desglose por estamento y por jornada (solo Champions activos)
    const countBy = key => { const m = {}; activos.forEach(c => { const k = (c[key] || "").trim() || "Sin especificar"; m[k] = (m[k] || 0) + 1; }); return m; };
    const chips = (m, color) => {
      const keys = Object.keys(m).sort((a, b) => m[b] - m[a]);
      const tot = keys.reduce((a, k) => a + m[k], 0) || 1;
      return keys.length ? keys.map(k => { const cc = typeof color === "function" ? color(k) : color; const pc = Math.round(m[k] / tot * 100);
        return `<span class="ch-chip" style="--cc:${cc}" title="${m[k]} · ${pc}%"><b class="ch-chip__n">${m[k]}</b><span class="ch-chip__lab">${u.esc(k)}</span></span>`; }).join("")
        : `<span class="muted">Sin datos</span>`;
    };
    el.innerHTML = `
      <div class="ch-kpis">
        ${card("Champions activos", activos.length, "de " + totalReg + " registrados en la red", "#12b5a5", "⭐")}
        ${card("Con actividad reciente", conActividad, "participaron en los últimos 60 días", conActividad ? "#37a04a" : "#e0912f", "⚡")}
        ${card("Participaciones del mes", partMes, "Bitácora + convocatorias, sin duplicar", "#7a5cd0", "📅")}
      </div>
      <div class="ch-breakdown">
        <div class="ch-bd"><div class="ch-bd__t"><span class="ch-bd__ic" style="--bc:#176ac0">👥</span> Champions por estamento</div><div class="ch-bd__chips">${chips(countBy("estamento"), "#176ac0")}</div></div>
        <div class="ch-bd"><div class="ch-bd__t"><span class="ch-bd__ic" style="--bc:#0f8f83">🕑</span> Champions por jornada</div><div class="ch-bd__chips">${chips(countBy("turno"), k => jornadaColor(k))}</div></div>
      </div>
      ${transferenciaHTML(all, activos, enMes, u)}`;
  }

  // Transferencia: tiempo que los Champions dedican a llevar la buena práctica
  // a los equipos (no cuenta reuniones de la red ni capacitaciones recibidas).
  const CH_TRANSF = ["Capacitación dictada", "Intervención clínica / mejora", "Acompañamiento en terreno", "Difusión / sensibilización", "Intervención en entrega de turno", "Conversación", "Microcapacitación"];
  const TRANSF_COL = { "Capacitación dictada": "#176ac0", "Intervención clínica / mejora": "#0f8f83", "Acompañamiento en terreno": "#37a04a", "Difusión / sensibilización": "#e0912f", "Intervención en entrega de turno": "#7a5cd0", "Conversación": "#e0526f", "Microcapacitación": "#12b5a5" };
  const esTransf = e => CH_TRANSF.indexOf(e.tipo) >= 0;
  function transferenciaHTML(all, activos, enMes, u) {
    let minTot = 0, minPart = 0, minMes = 0; const porTipo = {}; const transfieren = new Set();
    const activosIds = new Set(activos.map(c => c.id));
    all.forEach(c => champEventos(c.id).forEach(e => {
      const m = Math.round((e.horas || 0) * 60);
      minPart += m;
      if (!esTransf(e)) return;
      minTot += m; if (enMes(e.fecha)) minMes += m;
      porTipo[e.tipo] = (porTipo[e.tipo] || 0) + m;
      if (activosIds.has(c.id)) transfieren.add(c.id);
    }));
    const fmtMin = m => fmtDur(m / 60);
    const pcCh = activos.length ? Math.round(transfieren.size / activos.length * 100) : 0;
    const pcTiempo = minPart ? Math.round(minTot / minPart * 100) : 0;
    const prom = transfieren.size ? Math.round(minTot / transfieren.size) : 0;
    const tipos = Object.keys(porTipo).sort((a, b) => porTipo[b] - porTipo[a]);
    const max = tipos.length ? porTipo[tipos[0]] || 1 : 1;
    const kpi = (val, lab, sub, color, bar) => `<div class="trf-kpi" style="--kc:${color}"><div class="trf-kpi__v">${val}</div><div class="trf-kpi__l">${lab}</div>${bar != null ? `<div class="trf-bar"><span style="width:${Math.min(100, bar)}%"></span></div>` : ""}<div class="trf-kpi__s">${sub}</div></div>`;
    return `<div class="trf">
      <div class="trf__head"><span class="ch-bd__ic" style="--bc:#7a5cd0">⏱️</span> <strong>Transferencia a los equipos</strong>
        <span class="trf__hint" title="Tipos que cuentan: ${u.esc(CH_TRANSF.join(", "))}">Tiempo que los Champions dedican a enseñar y acompañar · no incluye reuniones de la red ni capacitaciones recibidas ⓘ</span></div>
      <div class="trf__kpis">
        ${kpi(minTot.toLocaleString("es-CL") + " min", "Minutos de transferencia", (minTot >= 60 ? "= " + fmtMin(minTot) + " · " : "acumulado · ") + minMes.toLocaleString("es-CL") + " min este mes", "#7a5cd0")}
        ${kpi(pcCh + "%", "Champions que transfieren", transfieren.size + " de " + activos.length + " activos", pcCh >= 70 ? "#37a04a" : pcCh >= 40 ? "#e0912f" : "#e0526f", pcCh)}
        ${kpi(pcTiempo + "%", "Del tiempo es transferencia", "de " + fmtMin(minPart) + " de participación total", "#176ac0", pcTiempo)}
        ${kpi(fmtMin(prom), "Promedio por Champion", "entre los que transfieren", "#0f8f83")}
      </div>
      ${tipos.length ? `<div class="trf__tipos">${tipos.map(t => { const pc = minTot ? Math.round(porTipo[t] / minTot * 100) : 0; return `<div class="trf-row"><span class="trf-row__l">${u.esc(t)}</span><span class="trf-row__b"><span style="width:${Math.max(3, porTipo[t] / max * 100)}%;background:${TRANSF_COL[t] || "#8a97a8"}"></span></span><span class="trf-row__v">${fmtMin(porTipo[t])} · <b>${pc}%</b></span></div>`; }).join("")}</div>`
        : `<div class="muted" style="padding:.4rem .2rem;font-size:.85rem">Aún no hay actividades de transferencia registradas (entrega de turno, microcapacitación, conversación, capacitación dictada…).</div>`}
    </div>`;
  }

  // Evolución mensual de participaciones (12 meses) · bitácora vs convocatorias
  function renderChampEvo(el) {
    const u = ui();
    const champs = S().all("redChampion");
    const evs = []; champs.forEach(c => champEventos(c.id).forEach(e => evs.push(e)));
    const ym = d => { const m = String(d || "").match(/^(\d{4})-(\d{2})/); return m ? m[1] + "-" + m[2] : null; };
    const yms = evs.map(e => ym(e.fecha)).filter(Boolean);
    if (!yms.length) { el.innerHTML = `<div class="dash-card"><p class="dash-empty">Aún no hay participaciones registradas.</p></div>`; return; }
    const now = new Date(); const last = [now.getFullYear(), now.getMonth() + 1];
    const MS = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
    const months = []; for (let i = 11; i >= 0; i--) { const d = new Date(last[0], last[1] - 1 - i, 1); months.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0")); }
    const data = months.map(m => { const l = evs.filter(e => ym(e.fecha) === m);
      return { m, b: l.filter(e => e.origen === "bitacora").length, c: l.filter(e => e.origen === "convocatoria").length,
        h: l.reduce((a, e) => a + (e.horas || 0), 0), champs: new Set(champs.filter(ch => champEventos(ch.id).some(e => ym(e.fecha) === m)).map(ch => ch.id)).size }; });
    const max = Math.max.apply(null, data.map(d => d.b + d.c).concat([1]));
    const W = 1200, H = 150, pl = 8, pb = 20, bw = (W - pl) / 12;
    const svg = data.map((d, i) => { const x = pl + i * bw + bw * .2, w = bw * .6, hb = d.b / max * (H - pb - 16), hc = d.c / max * (H - pb - 16);
      const yb = H - pb - hb, yc = yb - hc, t = d.b + d.c;
      return `<rect x="${x}" y="${yb}" width="${w}" height="${hb}" fill="#7a5cd0" rx="2"><title>${d.m}: ${d.b} por bitácora</title></rect>
        <rect x="${x}" y="${yc}" width="${w}" height="${hc}" fill="#12b5a5" rx="2"><title>${d.m}: ${d.c} por convocatoria</title></rect>
        ${t ? `<text x="${x + w / 2}" y="${yc - 3}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--text-2,#40536f)">${t}</text>` : ""}
        <text x="${x + w / 2}" y="${H - 6}" text-anchor="middle" font-size="9.5" fill="var(--text-muted,#6b7a90)">${MS[Number(d.m.slice(5)) - 1]} ${d.m.slice(2, 4)}</text>`; }).join("");
    const cur = data[11], prev = data[10], dif = (cur.b + cur.c) - (prev.b + prev.c);
    el.innerHTML = `<div class="dash-card ch-evo">
      <svg viewBox="0 0 ${W} ${H}" class="dash-svg" role="img" aria-label="Participaciones por mes">${svg}</svg>
      <div class="dash-leg"><span><i style="background:#7a5cd0"></i>Bitácora (individual o grupal)</span><span><i style="background:#12b5a5"></i>Asistencia a convocatorias</span>
        <span class="dash-cmp">Este mes: <b>${cur.b + cur.c}</b> participaciones · ${cur.champs} Champion(s) · ${fmtDur(cur.h)} · ${dif === 0 ? "igual que" : dif > 0 ? "▲ " + dif + " más que" : "▼ " + Math.abs(dif) + " menos que"} el mes anterior</span></div></div>`;
  }

  function mountRegistry(el, box) {
    const u = ui();
    U.components.resource.mount(el, {
      collection: "redChampion", title: "Champion", icon: "⭐", compact: true,
      hint: "", newLabel: "Nuevo champion",
      filters: [{ key: "unidad", label: "Unidad" }, { key: "estamento", label: "Estamento" }, { key: "turno", label: "Jornada" }, { key: "guia", label: "Guía" }],
      emptyMsg: "Aún no hay Champions registrados.",
      afterChange: () => renderChampion(box),
      columns: [
        { key: "nombre", label: "Champion", render: (r, uu) => {
          const meta = [r.estamento, r.unidad, r.guia].filter(Boolean).map(x => uu.esc(x)).join(" · ");
          const jc = r.turno ? jornadaColor(r.turno) : null;
          return `<div class="ch-name">${uu.esc(r.nombre || "—")}${jc ? ` <span class="tag ch-jor" style="background:${jc}1f;color:${jc};border:1px solid ${jc}66">${uu.esc(r.turno)}</span>` : ""}</div>${meta ? `<div class="kpi__sub">${meta}</div>` : ""}`;
        }, exportVal: r => r.nombre || "" },
        { key: "turno", label: "Jornada", hidden: true, center: true, render: (r, uu) => { if (!r.turno) return `<span class="muted">—</span>`; const c = jornadaColor(r.turno); return `<span class="tag" style="background:${c}1f;color:${c};border:1px solid ${c}66;font-weight:800">${uu.esc(r.turno)}</span>`; }, exportVal: r => r.turno || "" },
        { key: "part", label: "Participación", center: true, width: "150px", render: r => { const s = champStats(r.id); return `<strong>${s.total}</strong> · ${fmtDur(s.horas)}<br><span class="kpi__sub">${s.ultima ? "hace " + s.dias + " d" : "sin actividad aún"}</span>`; }, exportVal: r => champStats(r.id).total },
        { key: "estado", label: "Estado", center: true, width: "150px", render: r => {
          if (r.estado === "Inactivo") return `<span class="doc-estado" style="--ec:#9aa5b1">💤 Inactivo</span>`;
          const n = NIVEL[champStats(r.id).nivel]; return `<span class="doc-estado" style="--ec:${n.color}">${n.ic} ${n.label}</span>`;
        }, exportVal: r => r.estado === "Inactivo" ? "Inactivo" : NIVEL[champStats(r.id).nivel].label }
      ],
      fields: [
        { name: "nombre", label: "Nombre", required: true, full: true },
        { name: "estamento", label: "Estamento", type: "select", options: CAT().estamentos },
        { name: "unidad", label: "Unidad", type: "select", options: CAT().unidades, placeholder: "Seleccionar…" },
        { name: "turno", label: "Jornada / Turno", type: "select", options: ["Diurno", "Noche", "A", "B", "C", "D", "Cuarto turno", "Larga"], placeholder: "Seleccionar…" },
        { name: "calidadContractual", label: "Calidad contractual", type: "select", options: ["Titular", "Contrata", "Reemplazo", "Honorarios"], placeholder: "Seleccionar…" },
        { name: "guia", label: "Guía", type: "select", options: CAT().guiasArea },
        { name: "fechaNombramiento", label: "Fecha de nombramiento", type: "date" },
        { name: "correo", label: "Correo electrónico", type: "email", attrs: 'placeholder="nombre@correo.cl"' },
        { name: "contacto", label: "Contacto (teléfono u otro)" },
        { name: "compromiso", label: "¿Aceptó el compromiso?", type: "select", options: ["Sí", "No"], placeholder: "Seleccionar…" },
        { name: "estado", label: "Estado", type: "select", options: ["Activo", "Inactivo"] }
      ],
      defaults: () => ({ estado: "Activo" }),
      detail: (rec) => championDetalle(rec, box),
      rowActions: [
        { ico: "➕", label: "Participación", title: "Registrar participación del champion", fn: (rec) => bitacoraForm(rec, () => renderChampion(box), "individual") }
      ]
    });
  }

  // Ficha del Champion: muestra todos sus datos sin necesidad de editar.
  function championDetalle(rec, box) {
    const u = ui();
    const s = champStats(rec.id), a = champAsistencia(rec.id), n = NIVEL[s.nivel];
    const g = rec.guia ? U.data.guiaColor(rec.guia) : "#5f7d76";
    const val = v => (v && String(v).trim()) ? u.esc(v) : "—";
    const compromiso = rec.compromiso === "Sí" ? "✅ Sí" : (rec.compromiso === "No" ? "⛔ No" : "—");
    const kv = (label, v) => `<div class="cd-row"><span>${label}</span><b>${v}</b></div>`;
    const css = `<style>${(window.UBPC.ui && window.UBPC.ui.JUST_CSS) || ""}
      .cd{font-size:13.5px}
      .cd-head{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center;margin-bottom:.9rem}
      .cd-chip{display:inline-flex;align-items:center;gap:.3rem;padding:.22rem .65rem;border-radius:999px;background:var(--surface-2);font-size:12.5px;font-weight:600;color:var(--text)}
      .cd-name{font-size:17px;font-weight:800;color:var(--text);margin-bottom:.5rem}
      .cd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:.7rem}
      .cd-card{border:1px solid var(--border);border-radius:11px;padding:.7rem .85rem;background:var(--surface)}
      .cd-card--act{border-top:3px solid ${n.color === "var(--neutral)" ? "#9aa5b1" : n.color}}
      .cd-card__t{font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.03em;color:var(--text-muted);margin-bottom:.5rem}
      .cd-row{display:flex;justify-content:space-between;gap:.7rem;padding:.28rem 0;border-top:1px dashed var(--border);font-size:12.5px}
      .cd-row:first-of-type{border-top:none}
      .cd-row span{color:var(--text-muted);white-space:nowrap}
      .cd-row b{text-align:right;color:var(--text)}
    </style>`;
    u.modal({
      title: "Champion", wide: true,
      body: `${css}<div class="cd">
        <div class="cd-name">⭐ ${u.esc(rec.nombre || "—")}</div>
        <div class="cd-head">
          ${rec.unidad ? U.data.unidadChip(rec.unidad) : ""}
          ${rec.guia ? U.data.guiaChip(rec.guia) : ""}
          ${u.estadoBadge(rec.estado)}
          <span class="cd-chip" style="color:${n.color}">${n.ic} ${n.label}</span>
        </div>
        <div class="cd-grid">
          <div class="cd-card">
            <div class="cd-card__t">Datos del Champion</div>
            ${kv("Estamento", val(rec.estamento))}
            ${kv("Jornada / Turno", val(rec.turno))}
            ${kv("Calidad contractual", val(rec.calidadContractual))}
            ${kv("Fecha de nombramiento", rec.fechaNombramiento ? u.fechaCL(rec.fechaNombramiento) : "—")}
            ${kv("¿Aceptó el compromiso?", compromiso)}
          </div>
          <div class="cd-card">
            <div class="cd-card__t">Contacto</div>
            ${kv("Correo electrónico", val(rec.correo))}
            ${kv("Teléfono u otro", val(rec.contacto))}
          </div>
          <div class="cd-card cd-card--act">
            <div class="cd-card__t">Actividad</div>
            ${kv("Participaciones", s.total + " · " + fmtDur(s.horas))}
            ${kv("Última", s.ultima ? u.fechaCL(s.ultima) + " (hace " + s.dias + " d)" : "—")}
            ${kv("Nivel", n.ic + " " + n.label)}
            ${kv("Asistencia a convocatorias", a.tasa == null ? "—" : a.asistio + "/" + a.convocado + " (" + a.tasa + "%)")}
          </div>
        </div>
      </div>`,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button><button class="btn btn--primary" data-bit>📋 Ver / registrar participación</button>`,
      onMount(m) { const bt = m.querySelector("[data-bit]"); if (bt) bt.onclick = () => { u.closeModal(); bitacoraModal(rec, box); }; }
    });
  }

  // Modal de bitácora individual del champion
  function bitacoraModal(champ, box) {
    const u = ui();
    const render = () => {
      const evs = champEventos(champ.id, true);
      const s = champStats(champ.id), a = champAsistencia(champ.id);
      const n = NIVEL[s.nivel];
      const filas = evs.length ? evs.map(e => `<tr>
          <td>${u.fechaCL(e.fecha)}</td><td>${u.esc(e.tipo || "—")}</td>
          <td>${u.esc(e.tema || "—")}</td><td class="num">${fmtDur(e.horas)}</td>
          <td>${/lider/i.test(e.rol || "") ? "⭐ Lideró" : "Asistió"}${e.dup ? ` <span class="tag" style="background:#fbf1de;color:#9a5f12" title="Ya contada por la asistencia a una convocatoria del mismo día">no se suma · ya en convocatoria</span>` : ""}</td>
          <td class="right">${e.origen === "bitacora" ? `<button class="btn-icon" data-delp="${e.id}" title="Quitar">🗑️</button>` : `<span class="tag" title="Desde convocatoria">📅</span>`}</td>
        </tr>`).join("") : `<tr><td colspan="6" class="muted">Sin participaciones registradas todavía.</td></tr>`;
      return `<div class="dl" style="margin-bottom:.6rem">
          <div><span>Participaciones</span><strong>${s.total} · ${fmtDur(s.horas)}</strong></div>
          <div><span>Última</span><strong>${s.ultima ? u.fechaCL(s.ultima) + " (hace " + s.dias + " d)" : "—"}</strong></div>
          <div><span>Actividad</span><strong style="color:${n.color}">${n.ic} ${n.label}</strong></div>
          <div><span>Asistencia a convocatorias</span><strong>${a.tasa == null ? "—" : a.asistio + "/" + a.convocado + " (" + a.tasa + "%)"}</strong></div>
        </div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Tipo</th><th>Tema</th><th class="right">Duración</th><th>Rol</th><th></th></tr></thead>
          <tbody>${filas}</tbody></table></div>
        <p class="kpi__sub" style="margin:.5rem 0 .2rem">Las entradas con 📅 provienen de convocatorias (se editan en esa sección).</p>`;
    };
    const refreshBehind = () => { if (box) renderChampion(box); };
    const openForm = () => bitacoraForm(champ, () => { refreshBehind(); bitacoraModal(champ, box); }, "individual");
    u.modal({
      title: "Participación · " + (champ.nombre || "Champion"), wide: true,
      body: render(),
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button><button class="btn btn--primary" data-add>+ Registrar participación</button>`,
      onMount(m) {
        m.querySelector("[data-add]").onclick = openForm;
        m.querySelectorAll("[data-delp]").forEach(b => b.onclick = () =>
          u.confirmDelete("¿Quitar esta participación?", () => { S().remove("participacionChampion", b.dataset.delp); u.closeModal(); refreshBehind(); bitacoraModal(champ, box); }));
      }
    });
  }
  /* Formulario ÚNICO de participación · modalidad Individual o Grupal.
     Misma lógica de guardado: una entrada por Champion en "participacionChampion"
     (las grupales comparten grupoId). Duración en un solo campo, en minutos
     (internamente se guarda en horas, como los registros históricos). */
  function bitacoraForm(champ, onDone, modo) {
    const u = ui();
    modo = modo || (champ ? "individual" : "grupal");
    const champs = S().all("redChampion").filter(c => c.estado !== "Inactivo").sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
    const opts = k => [...new Set(champs.map(c => (c[k] || "").trim()).filter(Boolean))].sort();
    const sel = (id, lab, k) => `<select class="select input--sm" data-pf="${k}" aria-label="${lab}"><option value="">${lab}: todas</option>${opts(k).map(o => `<option>${u.esc(o)}</option>`).join("")}</select>`;
    const lista = champs.map(c => `<label class="pg-row" data-cid="${c.id}" data-unidad="${u.esc(c.unidad || "")}" data-estamento="${u.esc(c.estamento || "")}" data-turno="${u.esc(c.turno || "")}" data-guia="${u.esc(c.guia || "")}">
        <input type="checkbox" value="${c.id}" ${champ && champ.id === c.id ? "checked" : ""}>
        <span class="pg-n">${u.esc(c.nombre || "—")}</span><span class="pg-m">${u.esc([c.estamento, c.unidad, c.turno].filter(Boolean).join(" · "))}</span></label>`).join("");
    u.modal({
      title: "Registrar participación", wide: true,
      body: `<div class="pf-modo" role="tablist">
          <button type="button" class="pf-modo__b" data-modo="individual">👤 Individual</button>
          <button type="button" class="pf-modo__b" data-modo="grupal">👥 Grupal</button>
          <span class="pf-modo__h" id="pf-modo-h"></span></div>`
        + u.formHTML([
          { name: "fecha", label: "Fecha", type: "date", value: u.hoyISO(), required: true },
          { name: "tipo", label: "Tipo de actividad", type: "select", options: CH_TIPOS, required: true },
          { name: "tema", label: "Tema o actividad", full: true },
          { name: "rol", label: "Rol del participante", type: "select", options: CH_ROLES },
          { name: "minutos", label: "Duración (minutos)", type: "number", attrs: 'min="0" step="5" placeholder="Ej: 30"' },
          { name: "evidencia", label: "Evidencia o enlace (opcional)", full: true }
        ], { rol: "Asistió" })
        + `<div class="pf-ind" id="pf-ind"><label>Champion</label><select class="select" id="pf-champ"><option value="">Seleccionar…</option>${champs.map(c => `<option value="${c.id}" ${champ && champ.id === c.id ? "selected" : ""}>${u.esc(c.nombre || "—")}${c.unidad ? " · " + u.esc(c.unidad) : ""}</option>`).join("")}</select></div>
        <div class="pf-grp" id="pf-grp">
          <div class="pf-grp__f">${sel("u", "Unidad", "unidad")}${sel("e", "Estamento", "estamento")}${sel("t", "Jornada", "turno")}${sel("g", "Guía", "guia")}
            <label class="pf-all"><input type="checkbox" id="pf-all"> Seleccionar todos</label><span class="pf-cnt" id="pf-cnt"></span></div>
          <div class="pg-list">${lista || `<p class="muted">No hay Champions activos.</p>`}</div></div>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar participación</button>`,
      onMount(m) {
        const setModo = md => {
          modo = md;
          m.querySelectorAll("[data-modo]").forEach(b => b.classList.toggle("is-on", b.dataset.modo === md));
          m.querySelector("#pf-ind").style.display = md === "individual" ? "" : "none";
          m.querySelector("#pf-grp").style.display = md === "grupal" ? "" : "none";
          m.querySelector("[data-save]").textContent = md === "grupal" ? "Guardar participaciones" : "Guardar participación";
          m.querySelector("#pf-modo-h").textContent = md === "grupal" ? "Una misma actividad para varios Champions" : "Participación de un Champion";
          cnt();
        };
        const rows = () => [...m.querySelectorAll(".pg-row")];
        const visibles = () => rows().filter(r => r.style.display !== "none");
        const cnt = () => { const n = rows().filter(r => r.querySelector("input").checked).length; const c = m.querySelector("#pf-cnt"); if (c) c.textContent = n + " seleccionado(s) · " + visibles().length + " visibles"; };
        const filtrar = () => {
          const f = {}; m.querySelectorAll("[data-pf]").forEach(x => f[x.dataset.pf] = x.value);
          rows().forEach(r => { r.style.display = Object.keys(f).every(k => !f[k] || r.dataset[k] === f[k]) ? "" : "none"; });
          const all = m.querySelector("#pf-all"); if (all) all.checked = visibles().length > 0 && visibles().every(r => r.querySelector("input").checked);
          cnt();
        };
        m.querySelectorAll("[data-modo]").forEach(b => b.onclick = () => setModo(b.dataset.modo));
        m.querySelectorAll("[data-pf]").forEach(x => x.onchange = filtrar);
        const all = m.querySelector("#pf-all"); if (all) all.onchange = () => { visibles().forEach(r => r.querySelector("input").checked = all.checked); cnt(); };
        m.querySelectorAll(".pg-row input").forEach(i => i.onchange = cnt);
        setModo(modo);
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          if (!d.fecha || !d.tipo) { u.toast("Fecha y tipo de actividad son obligatorios", "danger"); return; }
          const ids = modo === "grupal" ? rows().filter(r => r.querySelector("input").checked).map(r => r.dataset.cid)
            : [m.querySelector("#pf-champ").value].filter(Boolean);
          if (!ids.length) { u.toast(modo === "grupal" ? "Selecciona al menos un Champion" : "Selecciona el Champion", "danger"); return; }
          const min = Number(d.minutos);
          const base = { fecha: d.fecha, tipo: d.tipo, tema: d.tema || "", rol: d.rol || "Asistió", horas: min > 0 ? min / 60 : 0, evidencia: d.evidencia || "", modalidad: modo };
          if (modo === "grupal") base.grupoId = "g" + Date.now().toString(36);
          // No duplicar: si ese Champion ya asistió a una convocatoria igual ese día, no se registra de nuevo.
          let ok = 0, omit = 0;
          ids.forEach(id => {
            const convA = S().all("convocatoriaChampion").filter(c => (c.asistentes || []).includes(id));
            if (esDuplicadaConv(base, convA)) { omit++; return; }
            S().insert("participacionChampion", Object.assign({ championId: id }, base)); ok++;
          });
          u.closeModal();
          u.toast(ok + " participación(es) registrada(s)" + (omit ? " · " + omit + " omitida(s): ya contadas por convocatoria" : ""), ok ? "ok" : "warn");
          if (onDone) onDone();
        };
      }
    });
  }

  // Convocatorias con lista de asistencia
  function mountConvoc(el, box) {
    const u = ui();
    U.components.resource.mount(el, {
      dash: { date: "fecha", dateLabel: "fecha de la convocatoria", tipo: "tipo", tipoLabel: "tipo de actividad", unidad: "unidad", charts: ["mes", "tipo", "unidad"] },
      collection: "convocatoriaChampion", title: "Convocatoria", icon: "📅",
      hint: "", newLabel: "Nueva convocatoria", wideForm: true,
      emptyMsg: "Aún no hay convocatorias registradas.",
      emptySub: "Crea una reunión o capacitación y marca la asistencia de los Champions.",
      afterChange: () => renderChampion(box),
      columns: [
        { key: "fecha", label: "Fecha", date: true },
        { key: "tipo", label: "Tipo" },
        { key: "tema", label: "Tema" },
        { key: "guia", label: "Guía", render: r => r.guia ? U.data.guiaChip(r.guia) : "—" },
        { key: "asist", label: "Asistencia", center: true, render: r => { const co = (r.convocados || []).length, as = (r.asistentes || []).length; const t = co ? Math.round(as / co * 100) : null; const col = t == null ? "var(--neutral)" : (t >= 70 ? "var(--verde)" : "var(--naranjo)"); return `<strong style="color:${col}">${as}/${co}</strong>${t == null ? "" : " · " + t + "%"}`; }, exportVal: r => (r.asistentes || []).length + "/" + (r.convocados || []).length }
      ],
      fields: [
        { name: "fecha", label: "Fecha", type: "date", value: u.hoyISO(), required: true },
        { name: "tipo", label: "Tipo", type: "select", options: CH_CONV_TIPOS, required: true },
        { name: "tema", label: "Tema / motivo", full: true },
        { name: "unidad", label: "Unidad(es)", type: "multi", options: CAT().unidades, placeholder: "+ Agregar unidad…" },
        { name: "guia", label: "Guía", type: "select", options: ["—"].concat(CAT().guiasArea) },
        { name: "minutos", label: "Duración (minutos)", type: "number", attrs: 'min="0" step="5" placeholder="Ej: 30"' }
      ],
      defaults: () => ({ fecha: u.hoyISO() }),
      onFormMount: (m, rec) => {
        // Al editar, muestra la duración guardada (en horas) convertida a minutos.
        const mi = m.querySelector('[name="minutos"]');
        if (mi && rec && rec.horas != null && rec.horas !== "") mi.value = Math.round(Number(rec.horas) * 60);
        injectAsistencia(m, rec);
      },
      onBeforeSave: (data, rec, m) => {
        const conv = [], asis = [];
        m.querySelectorAll("[data-champ]").forEach(row => {
          const id = row.dataset.champ;
          if (row.querySelector("[data-conv]").checked) conv.push(id);
          if (row.querySelector("[data-asis]").checked) asis.push(id);
        });
        data.convocados = conv; data.asistentes = asis;
        if (data.unidad === "—") data.unidad = "";
        if (data.guia === "—") data.guia = "";
        const mn = Number(data.minutos);
        data.horas = data.minutos === "" || data.minutos == null ? (rec && rec.horas != null ? rec.horas : 0) : (mn > 0 ? mn / 60 : 0);
        delete data.minutos; delete data.duracion; delete data.duracionUnidad;
        return data;
      }
    });
  }
  // Inyecta la lista de asistencia (Convocado / Asistió) en el formulario de convocatoria
  function injectAsistencia(m, rec) {
    const u = ui();
    const champs = S().all("redChampion").filter(c => c.estado !== "Inactivo").sort((a, b) => (a.nombre || "").localeCompare(b.nombre || ""));
    rec = rec || {};
    const conv = rec.convocados || [], asis = rec.asistentes || [];
    const rows = champs.length ? champs.map(c => {
      const g = U.data.guiaColor(c.guia);
      const isConv = rec.id ? conv.includes(c.id) : true; // por defecto, todos convocados en una nueva
      const isAsis = asis.includes(c.id);
      return `<tr data-champ="${c.id}">
        <td>${u.esc(c.nombre)}<br><span class="kpi__sub">${u.esc(c.unidad || "")}${c.guia ? ` · <span style="color:${g}">${u.esc(c.guia)}</span>` : ""}</span></td>
        <td class="res-center"><input type="checkbox" data-conv ${isConv ? "checked" : ""}></td>
        <td class="res-center"><input type="checkbox" data-asis ${isAsis ? "checked" : ""}></td></tr>`;
    }).join("") : `<tr><td colspan="3" class="muted">No hay Champions activos. Registra Champions primero.</td></tr>`;
    const html = `<div class="pf-rep" style="margin-top:.4rem">
      <div class="pf-rep-lbl">Lista de asistencia <span class="pf-help">Marca a quién se convocó y quién asistió. La tasa se calcula automáticamente.</span></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Champion</th><th class="res-center">Convocado</th><th class="res-center">Asistió</th></tr></thead>
        <tbody>${rows}</tbody></table></div></div>`;
    const grid = m.querySelector(".form-grid");
    if (grid) grid.insertAdjacentHTML("afterend", html); else m.querySelector(".modal__body").insertAdjacentHTML("beforeend", html);
  }

  /* ===================== ÍNDICE DE IMPLEMENTACIÓN ===================== */
  // Mismo cálculo de siempre (no cambia resultados):
  //   Índice = cumplimiento prom. × 0,60 + cobertura (unidades evaluadas, máx. 5) × 25 + Red Champion activa × 15.
  // Se presenta como una tarjeta por guía, todas con el mismo diseño, con lectura e indicadores.
  function indiceDatos() {
    const evals = S().all("evaluacionesRNAO");
    const champions = S().all("redChampion").filter(c => c.estado === "Activo");
    const meta = CS().metaInstitucional ? CS().metaInstitucional() : 90;
    return CAT().guiasArea.map(g => {
      const eg = evals.filter(e => e.guia === g);
      const seg = eg.filter(e => e.tipo === "Seguimiento");
      const unidades = new Set(eg.map(e => e.unidad).filter(x => x && x !== "Todas las unidades"));
      const globals = eg.map(e => CS().globalCumplimiento(e)).filter(x => x != null);
      const prom = globals.length ? Math.round(globals.reduce((a, b) => a + b, 0) / globals.length) : null;
      const champG = champions.filter(c => c.guia === g);
      const champ = champG.length;
      const activos = champG.filter(c => champStats(c.id).nivel === "activo").length;
      const champScore = champ ? (activos / champ) * Math.min(champ, 3) / 3 : 0;
      const pC = prom == null ? 0 : prom * 0.6, pU = Math.min(unidades.size, 5) / 5 * 25, pR = champScore * 15;
      const idx = prom == null ? null : Math.round(pC + pU + pR);
      // Indicadores de la guía: última evaluación de cada unidad, promedio por indicador.
      const ult = {};
      eg.forEach(e => { const k = e.unidad || "—"; const f = e.fecha || e.periodo || e.fechaCreacion || "";
        if (!ult[k] || String(f) > String(ult[k]._f)) ult[k] = Object.assign({ _f: f }, e); });
      const acc = {};
      Object.values(ult).forEach(e => (e.indicadores || []).forEach(i => {
        const v = CS().pctIndicador(i); if (v == null || !i.nombre) return;
        (acc[i.nombre] = acc[i.nombre] || []).push(v);
      }));
      const inds = Object.keys(acc).map(n => ({ n, v: Math.round(acc[n].reduce((a, b) => a + b, 0) / acc[n].length), u: acc[n].length }))
        .sort((a, b) => a.v - b.v);
      return { g, unidades: unidades.size, seg: seg.length, nEval: eg.length, prom, champ, activos, idx, pC, pU, pR, inds, meta };
    });
  }
  function indiceNivel(idx) {
    if (idx == null) return { k: "nd", l: "Sin evaluaciones", c: "#8a94a6" };
    if (idx >= 75) return { k: "ok", l: "Implementación consolidada", c: "#1f9d57" };
    if (idx >= 50) return { k: "warn", l: "Implementación en desarrollo", c: "#d98514" };
    return { k: "bad", l: "Implementación inicial · requiere apoyo", c: "#c62f3b" };
  }
  function indiceLectura(f) {
    if (f.idx == null) return { txt: "Aún no hay evaluaciones registradas para esta guía, por lo que no se puede calcular el índice.",
      acc: "Registrar la evaluación de línea base en las unidades implementadoras." };
    const bajo = f.inds.filter(i => i.v < f.meta);
    // Componente que más limita el índice (lo que le falta respecto de su máximo).
    const falta = [
      { k: "cump", d: 60 - f.pC }, { k: "cob", d: 25 - f.pU }, { k: "champ", d: 15 - f.pR }
    ].sort((a, b) => b.d - a.d)[0];
    const nom = { cump: "el cumplimiento de los indicadores", cob: "la cobertura de unidades evaluadas", champ: "la participación de la Red Champion" }[falta.k];
    let txt = `Índice ${f.idx}/100. El resultado está limitado principalmente por ${nom}`;
    txt += falta.k === "cump" ? ` (promedio ${f.prom}% vs meta ${f.meta}%).`
      : falta.k === "cob" ? ` (${f.unidades} de 5 unidades para puntaje completo).`
      : ` (${f.activos} de ${f.champ} Champion(s) con actividad en los últimos 60 días).`;
    if (!f.seg) txt += " Solo hay evaluaciones de línea base: falta seguimiento para ver la evolución.";
    let acc;
    if (falta.k === "cump" && bajo.length) acc = `Reforzar los indicadores bajo la meta: ${bajo.slice(0, 2).map(i => i.n).join("; ")}${bajo.length > 2 ? "…" : ""}.`;
    else if (falta.k === "cump") acc = "Fortalecer el cumplimiento de las recomendaciones en las unidades evaluadas.";
    else if (falta.k === "cob") acc = "Ampliar la evaluación a más unidades implementadoras de la guía.";
    else acc = f.champ ? "Reactivar la Red Champion: registrar y promover su participación en actividades." : "Conformar la Red Champion de la guía.";
    if (!f.seg && f.idx != null) acc += " Programar la evaluación de seguimiento.";
    return { txt, acc };
  }
  function indiceTab(box) {
    const u = ui();
    const evals = S().all("evaluacionesRNAO");
    if (!evals.length) { box.innerHTML = u.empty("Sin datos para el índice de implementación.", "Registra evaluaciones y unidades implementadoras.", "📈"); return; }
    const filas = indiceDatos();
    const con = filas.filter(f => f.idx != null);
    const prom = con.length ? Math.round(con.reduce((a, f) => a + f.idx, 0) / con.length) : null;
    const comp = (lab, det, pts, max, color) => `<div class="ii-comp">
        <div class="ii-comp__h"><span>${lab}</span><b>${Math.round(pts)}<small>/${max} pts</small></b></div>
        <div class="ii-bar"><i style="width:${Math.max(0, Math.min(100, pts / max * 100))}%;background:${color}"></i></div>
        <div class="ii-comp__d">${det}</div></div>`;
    const cards = filas.map(f => {
      const c = U.data.guiaColor(f.g), nv = indiceNivel(f.idx), L = indiceLectura(f);
      const inds = f.inds.length ? `<div class="ii-inds"><div class="ii-sub">Indicadores de la guía <small>(última evaluación por unidad · meta ${f.meta}%)</small></div>
          ${f.inds.map(i => `<div class="ii-ind ${i.v < f.meta ? "is-low" : ""}"><span class="ii-ind__n">${u.esc(i.n)}</span>
            <span class="ii-ind__bar"><i style="width:${Math.min(100, i.v)}%"></i><em style="left:${Math.min(100, f.meta)}%"></em></span>
            <b>${i.v}%</b></div>`).join("")}</div>`
        : `<div class="ii-inds ii-inds--empty">Sin indicadores registrados en las evaluaciones de esta guía.</div>`;
      return `<section class="ii-card" style="--gc:${c};--nc:${nv.c}">
        <header class="ii-head">
          <div><div class="ii-eb">Guía BPSO</div><h3 class="ii-title">${u.esc(f.g)}</h3>
            <div class="ii-meta">${f.nEval} evaluación(es) · ${f.seg} de seguimiento · ${f.unidades} unidad(es)</div></div>
          <div class="ii-score"><b>${f.idx == null ? "—" : f.idx}</b><span>${u.esc(nv.l)}</span></div>
        </header>
        ${f.idx == null ? "" : `<div class="ii-body">
          <div class="ii-comps">
            ${comp("Cumplimiento", f.prom == null ? "Sin evaluaciones" : `Promedio ${f.prom}% · aporta el 60%`, f.pC, 60, "#0f8f83")}
            ${comp("Cobertura", `${f.unidades} unidad(es) evaluada(s) · 5 = máximo`, f.pU, 25, "#1554b8")}
            ${comp("Red Champion", `${f.activos} activo(s) de ${f.champ} · aporta el 15%`, f.pR, 15, "#7a5cd0")}
          </div>
          ${inds}
        </div>`}
        <footer class="ii-read"><div><b>Lectura:</b> ${u.esc(L.txt)}</div><div class="ii-acc">➜ ${u.esc(L.acc)}</div></footer>
      </section>`;
    }).join("");
    box.innerHTML = `<div class="ii-top">
        <div><div class="ii-eb">Índice de implementación RNAO/BPSO</div>
          <p class="ii-how">Mide de 0 a 100 qué tan instalada está cada guía. Suma 3 partes: <span style="color:#0f8f83">● Cumplimiento</span> de indicadores (60 pts), <span style="color:#1554b8">● Cobertura</span> de unidades evaluadas (25 pts) y <span style="color:#7a5cd0">● Red Champion</span> activa (15 pts).
          <span class="ii-legend"><i style="background:#1f9d57"></i>≥75 consolidada <i style="background:#d98514"></i>50–74 en desarrollo <i style="background:#c62f3b"></i>&lt;50 inicial</span></p></div>
        <div class="ii-score ii-score--sum" style="--nc:${indiceNivel(prom).c}"><b>${prom == null ? "—" : prom}</b><span>Promedio de guías evaluadas (${con.length}/${filas.length})</span></div>
      </div>
      <div class="ii-list">${cards}</div>`;
  }

  /* ---------- Registro ---------- */
  Object.assign(U.coord.views, { m3 });
  Object.assign(U.coord.binders, { m3: m3Bind });
  // Módulo de Plan de Intervención reutilizable (Coordinador y Referente).
  U.rnaoPlanes = { mount: planesTab };
  // Actividades de transferencia (todas las de los Champions, sin duplicar con convocatorias)
  function transferEventos() {
    const out = [];
    S().all("redChampion").forEach(c => champEventos(c.id).forEach(e => { if (esTransf(e)) out.push({ fecha: e.fecha, tipo: e.tipo, minutos: Math.round((e.horas || 0) * 60) }); }));
    return out;
  }
  U.rnaoChamp = { stats: (id) => champStats(id), transferEventos, tiposTransferencia: CH_TRANSF, eventos: (id) => champEventos(id), asistencia: (id) => champAsistencia(id), fmtDur, NIVEL };
})();
