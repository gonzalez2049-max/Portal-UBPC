/* ============================================================
   MÓDULO 6 (NT 234) y MÓDULO 7 (Red de Colaboración) — Fase 5
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui, CAT = () => U.data.CAT, R = () => U.components.resource;

  /* ===================== MÓDULO 6 — NORMA TÉCNICA 234 ===================== */
  const M6_TABS = [
    { key: "alertas", label: "Dashboard NT 234 · Alertas" },
    { key: "operativos", label: "Planes operativos" },
    { key: "seguimiento", label: "Seguimiento NT 234" },
    { key: "epi", label: "Epidemiología LPP" },
    { key: "rondas", label: "Rondas Clínicas UBPC" }
  ];
  const ntPrintTitle = k => ({ alertas: "Dashboard NT 234 · Alertas", seguimiento: "Seguimiento NT 234", epi: "Epidemiología de LPP", rondas: "Rondas Clínicas UBPC", operativos: "Planes operativos NT 234" }[k] || "Norma Técnica 234");
  // Indicadores de la NT 234. SON INDEPENDIENTES: cada uno tiene su propio
  // numerador y denominador y NO se suman ni promedian entre sí.
  //  1) Valoración de riesgo de LPP.
  //  2) 2 medidas de prevención INDICADAS → indicador LOCAL de proceso.
  //  3) 2 medidas de prevención EJECUTADAS → INDICADOR GLOBAL NT 234.
  const NT_IND = [
    { k: "valoracionRiesgo", l: "Valoración de riesgo de LPP", s: "Valoración de riesgo", rol: "" },
    { k: "indicacionMedidas", l: "2 medidas de prevención INDICADAS", s: "2 medidas indicadas", rol: "local" },
    { k: "ejecucionMedidas", l: "2 medidas de prevención EJECUTADAS", s: "2 medidas ejecutadas", rol: "global" }
  ];
  const NT_K_GLOBAL = "ejecucionMedidas";   // Indicador Global NT 234
  const NT_K_LOCAL = "indicacionMedidas";   // Indicador local (2 medidas indicadas)
  const MESES6 = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  // Color propio por mes (para diferenciar los períodos evaluados de un vistazo)
  const MES_COLOR6 = ["#1e9fe0", "#e0526f", "#37a04a", "#7a5cd0", "#12b5a5", "#e0912f", "#0891b2", "#be185d", "#0f8f83", "#ca8a04", "#5b34b0", "#1554b8"];
  function colorMes(pr) { const m = String(pr || "").match(/^\d{4}-(\d{2})/); return MES_COLOR6[(m ? Number(m[1]) - 1 : 0) % 12]; }
  function meta234() { return Number(S().getConfig("nt234.meta", 85)); }

  // Redondeo a 1 decimal (evita el desfase de redondear a entero: 78,9 no se vuelve 79)
  function round1(n) { return Math.round(n * 10) / 10; }
  // % de UN indicador (su propio numerador/denominador, N/A ya excluidos en el N°).
  function indPct(r, k) {
    const v = r[k];
    return (v !== "" && v != null && !isNaN(Number(v))) ? round1(Number(v)) : null;
  }
  // Indicador Global NT 234 = SOLO las 2 medidas de prevención EJECUTADAS.
  // NO suma ni promedia los otros indicadores.
  function globalNT(r) {
    const ej = indPct(r, NT_K_GLOBAL);
    if (ej != null) return ej;
    // Compatibilidad: registros antiguos sin el dato de ejecutadas.
    if (r.porcentaje !== "" && r.porcentaje != null && !isNaN(r.porcentaje)) return round1(Number(r.porcentaje));
    return null;
  }
  // Cumplimiento de la auditoría local ampliada de 8 medidas (dato aparte, cuando exista).
  function auditoria8NT(r) { return indPct(r, "auditoria8"); }
  // Agrega UN indicador (su k) entre las unidades de un período, ponderado por el
  // N° aplicables cuando existe. NUNCA mezcla indicadores distintos.
  function institInd(k, periodo, meds) {
    const l = (meds || S().all("nt234")).filter(m => m.periodo === periodo);
    let sumC = 0, sumN = 0, anyN = false; const vals = [];
    l.forEach(m => {
      const pv = indPct(m, k);
      const nraw = m[k + "_n"]; const nv = (nraw !== "" && nraw != null && !isNaN(Number(nraw))) ? Number(nraw) : null;
      if (pv != null) { vals.push(pv); if (nv != null && nv > 0) { sumC += pv / 100 * nv; sumN += nv; anyN = true; } }
    });
    if (anyN && sumN > 0) return round1(sumC / sumN * 100);
    if (vals.length) return round1(vals.reduce((a, b) => a + b, 0) / vals.length);
    return null;
  }
  function estadoNT(pct) {
    // Estándar oficial de la NT 234 = 85%.
    if (pct == null) return { k: "sd", label: "Sin datos", inter: "Sin datos", color: "var(--neutral)", badge: "neutral" };
    if (pct >= 85) return { k: "verde", label: "En cumplimiento", inter: "Sin intervención", color: "var(--verde)", badge: "ok" };
    if (pct >= 75) return { k: "amarillo", label: "En seguimiento", inter: "Seguimiento", color: "var(--naranjo)", badge: "warn" };
    return { k: "rojo", label: "Intervención", inter: "Prioridad alta", color: "var(--danger)", badge: "danger" };
  }
  function periodoNT(p) {
    const m = String(p || "").match(/^(\d{4})-(\d{2})/);
    return m ? MESES6[Number(m[2]) - 1] + " de " + m[1] : (p || "—");
  }
  function periodoNTshort(p) {
    const m = String(p || "").match(/^(\d{4})-(\d{2})/);
    return m ? m[2] + "/" + m[1].slice(2) : (p || "—");
  }
  function periodosNT(meds) { return [...new Set(meds.map(m => m.periodo).filter(Boolean))].sort(); }
  function medsUltimoPeriodo() {
    const meds = S().all("nt234"); const p = periodosNT(meds);
    const per = p[p.length - 1];
    return { per, list: meds.filter(m => m.periodo === per) };
  }

  function m6(params) {
    const tab = (params && params.tab) || "alertas";
    return `<div class="page-head"><h1>Norma Técnica 234</h1>
      <p>Seguimiento mensual del cumplimiento por unidad, mapa de alertas, planes de mejora e informe.</p></div>
      ${R().tabsBar("coord", "m6", M6_TABS, tab)}${tab === "rondas" ? "" : ui().printBar("#m6-body", ntPrintTitle(tab === "planes" ? "alertas" : tab))}<div id="m6-body"></div>`;
  }
  function m6Bind(main, params) {
    const tab = (params && params.tab) || "alertas";
    const box = document.getElementById("m6-body");
    ({ seguimiento: seguimiento234, epi: b => (U.lppEpi ? U.lppEpi.render(b) : epidemiologia234(b)), rondas: b => (U.rondas ? U.rondas.render(b, Object.assign({}, params, { prog: "NT 234" })) : null), operativos: b => (U.planOp ? U.planOp.render(b, { programa: "NT 234" }) : null), alertas: alertasPlanes234, planes: alertasPlanes234, informe: b => { location.hash = "#/coord/reportes?rep=nt234a4"; } }[tab] || alertasPlanes234)(box);
  }

  // Versión embebida dentro de «Apoyo y Mejora Continua» (m1?tab=nt234). Usa
  // sub-pestañas ruteadas con &sub= para conservar navegación y enlaces directos.
  const NT_SUB_COLORS = ["#0f8f83", "#e0912f", "#d64550", "#1e9fe0", "#7a5cd0"];
  function nt234Embed(box, params) {
    const u = ui();
    const sub = (params && params.sub) || "alertas";
    box.innerHTML = `<div class="tabs no-print" style="margin-bottom:1rem">${M6_TABS.map((t, i) =>
      `<a class="tab ${t.key === (sub === "planes" ? "alertas" : sub) ? "active" : ""}" style="--tab-c:${NT_SUB_COLORS[i % NT_SUB_COLORS.length]}" href="#/coord/m1?tab=nt234&sub=${t.key}"><span class="tab__dot"></span>${u.esc(t.label)}</a>`).join("")}</div>${sub === "rondas" ? "" : u.printBar("#m6-body", ntPrintTitle(sub === "planes" ? "alertas" : sub))}<div id="m6-body"></div>`;
    const inner = box.querySelector("#m6-body");
    ({ seguimiento: seguimiento234, epi: b => (U.lppEpi ? U.lppEpi.render(b) : epidemiologia234(b)), rondas: b => (U.rondas ? U.rondas.render(b, Object.assign({}, params, { prog: "NT 234" })) : null), operativos: b => (U.planOp ? U.planOp.render(b, { programa: "NT 234" }) : null), alertas: alertasPlanes234, planes: alertasPlanes234, informe: b => { location.hash = "#/coord/reportes?rep=nt234a4"; } }[sub] || alertasPlanes234)(inner);
  }

  /* ---------- Tab: Epidemiología LPP (incidencia / prevalencia / % libres) ---------- */
  // Cuenta PACIENTES (no lesiones) y diferencia LPP al ingreso de LPP intrahospitalaria.
  function epiNum(v) { return (v !== "" && v != null && !isNaN(v)) ? Number(v) : null; }
  function epiCalc(r) {
    const evaluados = epiNum(r.evaluados), lppIng = epiNum(r.lppIngreso), lppIntra = epiNum(r.lppIntra);
    const sinLPP = (evaluados != null && lppIng != null) ? Math.max(0, evaluados - lppIng) : null;      // ingresaron sin LPP
    const incidencia = (sinLPP != null && sinLPP > 0 && lppIntra != null) ? (lppIntra / sinLPP * 100) : null;
    const conLPP = (lppIng != null && lppIntra != null) ? (lppIng + lppIntra) : null;                   // al menos una LPP
    const prevalencia = (evaluados != null && evaluados > 0 && conLPP != null) ? (conLPP / evaluados * 100) : null;
    const libres = incidencia != null ? (100 - incidencia) : null;
    return { evaluados, lppIng, lppIntra, sinLPP, incidencia, conLPP, prevalencia, libres };
  }
  const pct1 = v => v == null ? "—" : (Math.round(v * 10) / 10) + "%";

  /* ============================================================
     ANÁLISIS DE RESULTADOS Y ACCIONES DE MEJORA · Epidemiología LPP
     - Usa SOLO los registros existentes (epiLPP), por mes y con el filtro de unidad.
     - Cada mes se calcula con la suma de conteos de ese mes (no acumula pacientes
       entre meses: un mismo paciente puede repetirse en meses distintos).
     - Variaciones con valores SIN redondear; se redondea solo al mostrar.
     - Denominador 0 o dato faltante → indicador sin dato (no se inventa).
     - Metas: solo las que defina la UBPC (configurables). Sin meta → «Sin meta establecida».
     ============================================================ */
  const EPI_IND = [
    { k: "inc", lab: "Incidencia intrahospitalaria", menor: true, cfg: "epi.meta.incidencia" },
    { k: "prev", lab: "Prevalencia", menor: true, cfg: "epi.meta.prevalencia" },
    { k: "lib", lab: "Pacientes libres de LPP intrahospitalaria", menor: false, cfg: "epi.meta.libres" }
  ];
  const EPI_UMBRAL_ESTABLE = 0.5;   // pp: variación menor se considera «estable»
  const EPI_UMBRAL_EVAL = 20;       // %: variación de evaluados que obliga a revisar registros
  function epiMeta(ind) {
    const v = S().getConfig(ind.cfg, "");
    // Incidencia: si no hay meta propia, usa la del semáforo de vigilancia LPP (ficha técnica o 5% inicial)
    if ((v === "" || v == null) && ind.k === "inc" && U.lppEpi) return U.lppEpi.semCfg().meta;
    return (v === "" || v == null || isNaN(Number(v))) ? null : Number(v);
  }
  // Agregado de UN mes (con filtro). Solo suma registros con datos válidos para cada indicador.
  function epiMes(recs, per, inFilter) {
    const l = recs.filter(r => r.periodo === per && inFilter(r));
    const a = { n: l.filter(r => Number(r.evaluados) > 0).length, ev: 0, sin: 0, intra: 0, con: 0, nInc: 0, nPrev: 0 };
    l.forEach(r => {
      const c = epiCalc(r);
      if (c.evaluados != null) a.ev += c.evaluados;
      if (c.sinLPP != null && c.sinLPP > 0 && c.lppIntra != null) { a.sin += c.sinLPP; a.intra += c.lppIntra; a.nInc++; }
      if (c.evaluados != null && c.evaluados > 0 && c.conLPP != null) { a.con += c.conLPP; a.evPrev = (a.evPrev || 0) + c.evaluados; a.nPrev++; }
    });
    const inc = a.sin > 0 ? a.intra / a.sin * 100 : null;
    const prev = a.evPrev > 0 ? a.con / a.evPrev * 100 : null;
    return { per, n: a.n, ev: l.length ? a.ev : null, inc, prev, lib: inc != null ? 100 - inc : null };
  }
  const ppFmt = v => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Math.round(v * 10) / 10).toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " pp";
  const pcFmt = v => v == null ? "—" : (Math.round(v * 10) / 10).toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";
  // Dirección de un cambio: "fav" | "desf" | "est" (según si menor es mejor)
  function epiDir(delta, menor) {
    if (delta == null) return null;
    if (Math.abs(delta) < EPI_UMBRAL_ESTABLE) return "est";
    return (menor ? delta < 0 : delta > 0) ? "fav" : "desf";
  }
  function epiAnalisis(recs, per, inFilter) {
    const pers = [...new Set(recs.filter(inFilter).map(r => r.periodo).filter(Boolean))].sort().filter(p => p <= per);
    const meses = pers.map(p => epiMes(recs, p, inFilter));
    const cur = meses[meses.length - 1] || null, ant = meses[meses.length - 2] || null, ant2 = meses[meses.length - 3] || null;
    const filas = EPI_IND.map(ind => {
      const v = cur ? cur[ind.k] : null, v1 = ant ? ant[ind.k] : null, v2 = ant2 ? ant2[ind.k] : null;
      const delta = (v != null && v1 != null) ? v - v1 : null;
      const dir = epiDir(delta, ind.menor);
      let tend = "ins", tendTxt = "Información insuficiente";
      if (v != null && v1 != null && v2 != null) {
        const d1 = epiDir(v1 - v2, ind.menor), d2 = dir, net = epiDir(v - v2, ind.menor);
        if (d1 === "fav" && d2 === "fav") { tend = "fav+"; tendTxt = "Favorable sostenida"; }
        else if (d1 === "desf" && d2 === "desf") { tend = "desf+"; tendTxt = "Desfavorable sostenida"; }
        else if (net === "fav") { tend = "fav"; tendTxt = "Favorable"; }
        else if (net === "desf") { tend = "desf"; tendTxt = "Desfavorable"; }
        else { tend = "est"; tendTxt = "Estable"; }
      }
      const sem = v == null || dir == null ? "gris" : dir === "fav" ? "verde" : dir === "est" ? "amarillo" : "rojo";
      const meta = epiMeta(ind);
      const enMeta = (v == null || meta == null) ? null : (ind.menor ? v <= meta : v >= meta);
      const metaTxt = meta == null ? "Sin meta establecida" : (enMeta == null ? "Sin dato" : (enMeta ? "Dentro de la meta" : "Fuera de la meta"));
      const metaRef = meta == null ? "" : (ind.menor ? "≤ " : "≥ ") + pcFmt(meta);
      // Interpretación (una línea, sin inventar causas)
      let interp;
      if (v == null) interp = "Sin denominador válido en el mes: no se puede calcular.";
      else if (delta == null) interp = `Primer mes con dato${meta != null ? "; " + metaTxt.toLowerCase() : ""}.`;
      else {
        const verbo = dir === "est" ? "se mantiene estable" : (delta > 0 ? "aumenta" : "disminuye") + " " + ppFmt(Math.abs(delta)).replace("+", "");
        interp = `${verbo.charAt(0).toUpperCase() + verbo.slice(1)} respecto del mes anterior (${dir === "fav" ? "favorable" : dir === "desf" ? "desfavorable" : "sin cambio relevante"})${meta != null ? "; " + metaTxt.toLowerCase() : ""}.`;
      }
      // Acción sugerida (reglas definidas por la UBPC; máx. una línea)
      let accion;
      if (v == null || delta == null) accion = "Completar los registros mensuales para evaluar la evolución.";
      else if (tend === "desf+") accion = "Resultado desfavorable sostenido: priorizar auditorías y planes de mejora.";
      else if (tend === "fav+") accion = "Resultado favorable sostenido: mantener y compartir buenas prácticas.";
      else if (ind.k === "prev" && delta > 0 && dir === "desf") accion = "Revisar el origen de las LPP (ingreso o intrahospitalaria) y las necesidades de cuidados.";
      else if ((ind.k === "inc" && dir === "desf") || (ind.k === "lib" && dir === "desf")) accion = "Revisar nuevos casos y el cumplimiento de las medidas preventivas.";
      else if ((ind.k === "inc" || ind.k === "lib") && dir === "fav") accion = "Mantener y monitorear las estrategias preventivas.";
      else if (ind.k === "prev" && dir === "fav") accion = "Mantener el seguimiento de los pacientes con LPP.";
      else accion = enMeta === false ? "Resultado estable fuera de la meta: reforzar las medidas preventivas." : "Mantener el monitoreo mensual.";
      return { ind, v, v1, delta, dir, tend, tendTxt, sem, meta, enMeta, metaTxt, metaRef, interp, accion };
    });
    // Variación de pacientes evaluados (cobertura / calidad del registro)
    let evalAlerta = null;
    if (cur && ant && cur.ev != null && ant.ev != null && ant.ev > 0) {
      const dEv = (cur.ev - ant.ev) / ant.ev * 100;
      if (Math.abs(dEv) >= EPI_UMBRAL_EVAL)
        evalAlerta = { dEv, cur: cur.ev, ant: ant.ev, nCur: cur.n, nAnt: ant.n };
    }
    return { cur, ant, filas, evalAlerta, nMeses: meses.length };
  }
  function epiConclusion(A, filtroTxt) {
    const u = ui();
    if (!A.cur) return null;
    const f = k => A.filas.find(x => x.ind.k === k);
    const inc = f("inc"), prev = f("prev"), lib = f("lib");
    const mes = periodoNT(A.cur.per), mesAnt = A.ant ? periodoNTshort(A.ant.per) : null;
    const metaInc = inc.meta != null ? ` (${inc.metaTxt.toLowerCase()} ${inc.metaRef})` : "";
    const l1 = `En ${mes} (${filtroTxt}), la incidencia intrahospitalaria fue ${pcFmt(inc.v)}${metaInc}, la prevalencia ${pcFmt(prev.v)} y ${pcFmt(lib.v)} de los pacientes se mantuvo libre de LPP intrahospitalaria.`;
    let l2;
    if (!A.ant || inc.delta == null) l2 = "Aún no hay un mes anterior comparable para evaluar la evolución.";
    else l2 = `Respecto de ${mesAnt}, la incidencia ${inc.dir === "est" ? "se mantuvo estable" : (inc.delta > 0 ? "aumentó" : "disminuyó") + " " + ppFmt(Math.abs(inc.delta)).replace("+", "")} y la prevalencia ${prev.delta == null ? "no es comparable" : prev.dir === "est" ? "se mantuvo estable" : (prev.delta > 0 ? "aumentó" : "disminuyó") + " " + ppFmt(Math.abs(prev.delta)).replace("+", "")}; tendencia de 3 meses de la incidencia: ${inc.tendTxt.toLowerCase()}.`;
    // Acción prioritaria: la de mayor gravedad
    const sostDesf = A.filas.find(x => x.tend === "desf+");
    const l3 = sostDesf ? "Priorizar auditorías y planes de mejora en las unidades con resultados desfavorables sostenidos."
      : inc.dir === "desf" ? "Revisar los nuevos casos y el cumplimiento de las medidas preventivas."
      : prev.dir === "desf" ? "Revisar el origen de las LPP y las necesidades de cuidados."
      : A.evalAlerta ? "Revisar la cobertura y la calidad de los registros antes de concluir."
      : A.filas.every(x => x.tend === "fav+") || inc.tend === "fav+" ? "Mantener y compartir las buenas prácticas preventivas."
      : inc.delta == null ? "Completar los registros mensuales para evaluar la evolución."
      : inc.enMeta === false ? "Reforzar las medidas preventivas hasta alcanzar la meta."
      : "Mantener y monitorear las estrategias preventivas.";
    return [l1, l2, l3];
  }
  function epiAnalisisHTML(recs, per, inFilter, filtroTxt, periodos) {
    const u = ui();
    if (!per) return "";
    const A = epiAnalisis(recs, per, inFilter);
    const SEM = { verde: ["#1f9d57", "Favorable"], amarillo: ["#d98514", "Estable"], rojo: ["#c62f3b", "Desfavorable"], gris: ["#8a94a6", "Insuficiente"] };
    const TCOL = { "fav+": "#1f9d57", fav: "#1f9d57", est: "#d98514", desf: "#c62f3b", "desf+": "#c62f3b", ins: "#8a94a6" };
    const filas = A.filas.map(x => {
      const [sc, sl] = SEM[x.sem];
      const metaCls = x.meta == null ? "nd" : x.enMeta == null ? "nd" : x.enMeta ? "ok" : "bad";
      return `<tr>
        <td><span class="epa-sem" style="background:${sc}" title="${sl}"></span><strong>${u.esc(x.ind.lab)}</strong></td>
        <td class="num"><strong>${pcFmt(x.v)}</strong></td>
        <td class="num" style="color:${x.dir ? SEM[x.sem][0] : "inherit"}">${x.delta == null ? "—" : ppFmt(x.delta)}</td>
        <td><span class="epa-tag" style="--tc:${TCOL[x.tend]}">${u.esc(x.tendTxt)}</span></td>
        <td><span class="epa-meta epa-meta--${metaCls}">${u.esc(x.metaTxt)}${x.metaRef ? ` <small>${u.esc(x.metaRef)}</small>` : ""}</span></td>
        <td class="epa-int"><div>${u.esc(x.interp)}</div><div class="epa-acc">➜ ${u.esc(x.accion)}</div></td></tr>`;
    }).join("");
    const conc = epiConclusion(A, filtroTxt);
    const ev = A.evalAlerta;
    const evTxt = ev ? `<div class="epa-alert">⚠️ Pacientes evaluados ${ev.dEv > 0 ? "aumentan" : "disminuyen"} ${Math.abs(Math.round(ev.dEv))}% (${ev.ant} → ${ev.cur}; unidades que reportan: ${ev.nAnt} → ${ev.nCur}). <strong>Revisar la cobertura y la calidad de los registros.</strong></div>` : "";
    return `<div class="card epa" style="margin-top:1rem">
      <div class="section__head" style="margin-bottom:.45rem"><div><h3 class="card__title" style="margin:0">Análisis de resultados y acciones de mejora</h3>
        <p class="card__hint" style="margin:0">${u.esc(filtroTxt)} · comparado con ${A.ant ? u.esc(periodoNT(A.ant.per)) : "—"} · semáforo según variación mensual (±${String(EPI_UMBRAL_ESTABLE).replace(".", ",")} pp = estable) · meta evaluada por separado</p></div>
        <div class="flex" style="gap:.5rem;align-items:center;flex-wrap:wrap">
          <select class="select" id="epa-per" style="max-width:190px" aria-label="Mes analizado">${periodos.slice().reverse().map(p => `<option value="${u.esc(p)}"${p === per ? " selected" : ""}>${u.esc(periodoNT(p))}</option>`).join("")}</select>
          <button class="btn btn--ghost btn--sm" id="epa-metas">⚙️ Metas</button></div></div>
      <div style="overflow-x:auto"><table class="tbl epa-tbl"><thead><tr>
        <th>Indicador</th><th class="num">${A.cur ? u.esc(periodoNTshort(A.cur.per)) : "Mes"}</th><th class="num">Variación</th><th>Tendencia 3 meses</th><th>Meta</th><th>Interpretación y acción sugerida</th>
      </tr></thead><tbody>${filas}</tbody></table></div>
      ${evTxt}
      ${conc ? `<div class="epa-conc">
        <div><b>¿Cómo estamos?</b> ${u.esc(conc[0])}</div>
        <div><b>¿Cómo hemos evolucionado?</b> ${u.esc(conc[1])}</div>
        <div><b>¿Qué debemos hacer?</b> ${u.esc(conc[2])}</div></div>` : ""}
    </div>`;
  }
  function epiMetasForm(done) {
    const u = ui();
    u.modal({
      title: "Metas institucionales · Epidemiología LPP",
      body: `<p class="card__hint">Define solo metas aprobadas por la institución. Deja en blanco si no existe meta: el análisis mostrará «Sin meta establecida».</p>`
        + u.formHTML(EPI_IND.map(ind => ({ name: ind.k, label: `${ind.lab} (%) · ${ind.menor ? "meta máxima (≤)" : "meta mínima (≥)"}`, type: "number", attrs: 'step="0.1" min="0" max="100"', value: epiMeta(ind) != null ? epiMeta(ind) : "" })), {}),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar metas</button>`,
      onMount(m) {
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          for (const ind of EPI_IND) {
            const v = d[ind.k];
            if (v !== "" && v != null && (isNaN(Number(v)) || Number(v) < 0 || Number(v) > 100)) { u.toast("Las metas deben estar entre 0 y 100%", "danger"); return; }
          }
          EPI_IND.forEach(ind => S().setConfig(ind.cfg, d[ind.k] === "" || d[ind.k] == null ? "" : Number(d[ind.k])));
          u.closeModal(); u.toast("Metas guardadas", "ok"); done();
        };
      }
    });
  }

  function epidemiologia234(box) {
    const u = ui();
    let filtro = "Todas", perSel = null;
    const render = () => {
      const recs = S().all("epiLPP");
      const periodos = [...new Set(recs.map(r => r.periodo).filter(Boolean))].sort();
      const unidades = [...new Set(recs.map(r => r.unidad).filter(Boolean))];
      const inFilter = r => filtro === "Todas" || r.unidad === filtro;

      // Serie de tendencia (a partir de conteos sumados del período → indicador correcto)
      const serieInc = [], seriePrev = [];
      periodos.forEach(pr => {
        const l = recs.filter(r => r.periodo === pr && inFilter(r));
        const t = l.reduce((a, r) => { const c = epiCalc(r); a.ev += c.evaluados || 0; a.sin += c.sinLPP || 0; a.intra += c.lppIntra || 0; a.con += c.conLPP || 0; return a; }, { ev: 0, sin: 0, intra: 0, con: 0 });
        serieInc.push(t.sin > 0 ? Math.round(t.intra / t.sin * 1000) / 10 : 0);
        seriePrev.push(t.ev > 0 ? Math.round(t.con / t.ev * 1000) / 10 : 0);
      });
      const labels = periodos.map(periodoNTshort);
      const trend = periodos.length
        ? U.charts.lineChart({ labels, series: [
            { name: "Incidencia intrahospitalaria", color: "var(--danger)", values: serieInc },
            { name: "Prevalencia", color: "#7a5cd0", values: seriePrev }
          ] })
        : `<p class="muted">Registra datos para ver la tendencia.</p>`;

      // Acumulado (institucional o de la unidad filtrada) con todos los períodos
      const acc = recs.filter(inFilter).reduce((a, r) => { const c = epiCalc(r); a.ev += c.evaluados || 0; a.ing += c.lppIng || 0; a.sin += c.sinLPP || 0; a.intra += c.lppIntra || 0; a.con += c.conLPP || 0; return a; }, { ev: 0, ing: 0, sin: 0, intra: 0, con: 0 });
      const accInc = acc.sin > 0 ? acc.intra / acc.sin * 100 : null;
      const accPrev = acc.ev > 0 ? acc.con / acc.ev * 100 : null;
      const accLibres = accInc != null ? 100 - accInc : null;

      // Historial por período y unidad
      let rows = "";
      periodos.slice().reverse().forEach(pr => {
        const l = recs.filter(r => r.periodo === pr && inFilter(r));
        if (!l.length) return;
        rows += `<tr class="nt-h-group"><td colspan="9"><span class="nt-h-plabel">Periodo evaluado</span> ${u.esc(periodoNT(pr))}</td></tr>`;
        l.forEach(r => {
          const c = epiCalc(r);
          const eInc = estadoNT(c.incidencia == null ? null : 100 - c.incidencia); // menos incidencia = mejor
          rows += `<tr>
            <td><strong>${u.esc(r.unidad || "—")}</strong></td>
            <td class="num">${c.evaluados != null ? c.evaluados : "—"}</td>
            <td class="num">${c.lppIng != null ? c.lppIng : "—"}</td>
            <td class="num">${c.sinLPP != null ? c.sinLPP : "—"}</td>
            <td class="num">${c.lppIntra != null ? c.lppIntra : "—"}</td>
            <td class="num"><span class="badge badge--${eInc.badge}">${pct1(c.incidencia)}</span></td>
            <td class="num">${pct1(c.prevalencia)}</td>
            <td class="num">${pct1(c.libres)}</td>
            <td class="nowrap"><button class="btn btn--ghost btn--sm" data-eedit="${r.id}">Editar</button> <button class="btn btn--ghost btn--sm" data-edel="${r.id}">Eliminar</button></td></tr>`;
        });
      });
      const hist = recs.length
        ? `<div style="overflow-x:auto"><table class="tbl nt-hist"><thead><tr>
            <th>Unidad</th><th class="num">Evaluados</th><th class="num">LPP ingreso</th><th class="num">Ingresan sin LPP</th>
            <th class="num">LPP intrahosp.</th><th class="num">Incidencia</th><th class="num">Prevalencia</th><th class="num">% libres</th><th>Acciones</th></tr></thead>
            <tbody>${rows}</tbody></table></div>`
        : u.empty("Sin datos epidemiológicos.", "Agrega el primer registro de pacientes por unidad y mes.", "🩹");

      box.innerHTML = `
        <div class="card" style="border-left:4px solid var(--danger)">
          <p class="card__hint" style="margin:0 0 .5rem">Cuenta <strong>pacientes</strong> (no lesiones). Se diferencia la LPP presente <strong>al ingreso</strong> de la <strong>intrahospitalaria</strong>. Los indicadores se calculan solos.</p>
          <div class="grid grid--kpi">
            ${kpiA("Incidencia intrahosp. (acumulada)", pct1(accInc), accInc != null && accInc <= 5 ? "ok" : accInc != null && accInc <= 10 ? "warn" : "danger", "LPP intra / ingresan sin LPP")}
            ${kpiA("Prevalencia (acumulada)", pct1(accPrev), "info", "con ≥1 LPP / evaluados")}
            ${kpiA("Pacientes libres de LPP intra", pct1(accLibres), "ok", "100 − incidencia")}
            ${kpiA("Evaluaciones registradas (suma mensual)", acc.ev || 0, "info", (filtro === "Todas" ? "Institucional" : filtro) + " · no son pacientes únicos")}
          </div>
        </div>
        <div class="card" style="margin-top:1rem">
          <div class="section__head" style="margin-bottom:.4rem"><div><h3 class="card__title" style="margin:0">Tendencia mensual</h3>
            <p class="card__hint" style="margin:0">Incidencia intrahospitalaria y prevalencia por mes</p></div>
            <select class="select" id="epi-filtro" style="max-width:230px"><option>Todas</option>${unidades.map(x => `<option ${x === filtro ? "selected" : ""}>${u.esc(x)}</option>`).join("")}</select></div>
          ${trend}
        </div>
        ${(() => { const pf = [...new Set(recs.filter(inFilter).map(r => r.periodo).filter(Boolean))].sort();
          const per = (perSel && pf.indexOf(perSel) >= 0) ? perSel : pf[pf.length - 1];
          return epiAnalisisHTML(recs, per, inFilter, filtro === "Todas" ? "Institucional" : filtro, pf); })()}
        <div class="section__head" style="margin-top:1.1rem"><div><h3 class="section__title" style="margin:0">Resultado mensual por unidad</h3><p class="section__hint">Cálculo automático de incidencia, prevalencia y % libres</p></div>
          <button class="btn btn--primary btn--sm" id="epi-new">+ Agregar registro</button></div>
        ${hist}`;

      document.getElementById("epi-filtro").onchange = e => { filtro = e.target.value; render(); };
      const eps = document.getElementById("epa-per"); if (eps) eps.onchange = e => { perSel = e.target.value; render(); };
      const emb = document.getElementById("epa-metas"); if (emb) emb.onclick = () => epiMetasForm(render);
      document.getElementById("epi-new").onclick = () => formEpi(null, render);
      box.querySelectorAll("[data-eedit]").forEach(b => b.onclick = () => formEpi(S().get("epiLPP", b.dataset.eedit), render));
      box.querySelectorAll("[data-edel]").forEach(b => b.onclick = () => u.confirmDelete("¿Eliminar este registro epidemiológico?", () => { S().remove("epiLPP", b.dataset.edel); render(); }));
    };
    render();
  }

  function formEpi(rec, done) {
    const u = ui();
    const fields = [
      { name: "periodo", label: "Periodo (mes)", type: "month", required: true, value: rec ? rec.periodo : "" },
      { name: "unidad", label: "Unidad", type: "select", options: CAT().unidades, required: true, placeholder: "Seleccionar…", value: rec ? rec.unidad : "" },
      { name: "evaluados", label: "Pacientes evaluados (total)", type: "number", value: rec ? rec.evaluados : "" },
      { name: "lppIngreso", label: "Pacientes con LPP al ingreso", type: "number", value: rec ? rec.lppIngreso : "" },
      { name: "lppIntra", label: "Pacientes que desarrollaron LPP intrahospitalaria", type: "number", value: rec ? rec.lppIntra : "" },
      { name: "observaciones", label: "Observaciones", type: "textarea", full: true, value: rec ? rec.observaciones : "" }
    ];
    u.modal({
      title: rec ? "Editar registro epidemiológico LPP" : "Nuevo registro epidemiológico LPP", wide: true,
      body: `<p class="card__hint" style="margin:0 0 .6rem">Ingresa <strong>número de pacientes</strong>. La incidencia usa como base a quienes ingresaron sin LPP (evaluados − LPP al ingreso); la prevalencia usa a quienes tienen al menos una LPP.</p>`
        + u.formHTML(fields, {})
        + `<div class="card" style="margin-top:.5rem;background:var(--surface-2)"><div id="epi-preview" class="kpi__sub" style="font-size:13px">Completa los campos para ver el cálculo.</div></div>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar</button>`,
      onMount(m) {
        const upd = () => {
          const d = u.readForm(m); const c = epiCalc(d);
          const pv = m.querySelector("#epi-preview");
          if (pv) pv.innerHTML = `Ingresan sin LPP: <strong>${c.sinLPP != null ? c.sinLPP : "—"}</strong> · Incidencia intrahosp.: <strong>${pct1(c.incidencia)}</strong> · Prevalencia: <strong>${pct1(c.prevalencia)}</strong> · Libres: <strong>${pct1(c.libres)}</strong>`;
        };
        m.addEventListener("input", upd); upd();
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          if (!d.periodo || !d.unidad) { u.toast("Completa periodo y unidad", "danger"); return; }
          if (rec) S().update("epiLPP", rec.id, d); else S().insert("epiLPP", d);
          u.closeModal(); u.toast("Registro guardado", "ok"); done();
        };
      }
    });
  }

  /* ---------- Tab 1: Seguimiento (tendencia + historial editable) ---------- */
  function seguimiento234(box) {
    const u = ui();
    let filtro = "Todas";
    const render = () => {
      const meds = S().all("nt234");
      const periodos = periodosNT(meds);
      const unidades = [...new Set(meds.map(m => m.unidad).filter(Boolean))];
      const serie = periodos.map(pr => {
        let l = meds.filter(m => m.periodo === pr);
        if (filtro !== "Todas") l = l.filter(m => m.unidad === filtro);
        const vals = l.map(globalNT).filter(v => v != null);
        return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
      });
      const labels = periodos.map(periodoNTshort);
      const trend = periodos.length
        ? U.charts.lineChart({ labels, series: [{ name: filtro === "Todas" ? "Cumplimiento institucional" : filtro, color: "var(--danger)", values: serie }], meta: meta234() })
        : `<p class="muted">Registra mediciones para ver la tendencia.</p>`;

      // Decisión: comparación por unidad (último dato de cada una) vs estándar,
      // ordenada de menor a mayor para priorizar dónde intervenir.
      const porUnidad = unidades.map(un => {
        const l = meds.filter(m => m.unidad === un).slice().sort((a, b) => String(a.periodo || "").localeCompare(String(b.periodo || "")));
        const vals = l.map(globalNT).filter(v => v != null);
        return { label: un, value: vals.length ? Math.round(vals[vals.length - 1]) : null, color: U.data.unidadColor(un) };
      }).filter(x => x.value != null).sort((a, b) => a.value - b.value);
      const barsUnidad = porUnidad.length
        ? `<div class="card" style="margin-top:1rem">
            <div class="section__head" style="margin-bottom:.4rem"><div><h3 class="card__title" style="margin:0">Cumplimiento por unidad · dónde intervenir primero</h3>
              <p class="card__hint" style="margin:0">Cada unidad con su color. Ordenadas de menor a mayor; la línea punteada marca el estándar (${meta234()}%) y el chip indica si está en meta.</p></div></div>
            ${U.charts.bars(porUnidad, { meta: meta234(), metaMarker: true, colorBy: "item" })}</div>`
        : "";

      // La columna de "2 medidas ejecutadas" ES el Indicador Global NT 234
      // (lleva el badge de estado). No hay columna de "global sumado".
      const hasAud8 = meds.some(m => auditoria8NT(m) != null);
      const colCount = 7 + (hasAud8 ? 1 : 0);
      const pOr = v => (v != null ? v + "%" : "—");
      let rows = "";
      periodos.slice().reverse().forEach(pr => {
        const pc = colorMes(pr);
        rows += `<tr class="nt-h-group" style="--pc:${pc}"><td colspan="${colCount}"><span class="nt-h-dot"></span><span class="nt-h-plabel">Periodo evaluado</span> <span class="nt-h-mes">${u.esc(periodoNT(pr))}</span></td></tr>`;
        meds.filter(m => m.periodo === pr).forEach(m => {
          const g = globalNT(m), e = estadoNT(g);
          rows += `<tr class="nt-p-row" style="--pc:${pc}">
            <td><strong>${u.esc(m.unidad || "—")}</strong>${m.jefatura ? `<div class="kpi__sub">${u.esc(m.jefatura)}</div>` : ""}</td>
            <td class="num">${pOr(indPct(m, "valoracionRiesgo"))}</td>
            <td class="num">${pOr(indPct(m, NT_K_LOCAL))}</td>
            <td class="num nt-col-glo"><span class="badge badge--${e.badge}">${g != null ? g + "%" : "—"}</span></td>
            ${hasAud8 ? `<td class="num nt-col-a8"><span class="nt-a8-val">${pOr(auditoria8NT(m))}</span></td>` : ""}
            <td>${m.enviadoUnidad === "Sí" ? `<span class="badge badge--ok">Sí</span>` : "—"}</td>
            <td class="nowrap">${m.fechaEnvio ? u.fechaCL(m.fechaEnvio) : "—"}</td>
            <td class="nowrap"><button class="btn btn--ghost btn--sm" data-edit="${m.id}">Editar</button> <button class="btn btn--ghost btn--sm" data-del="${m.id}">Eliminar</button></td></tr>`;
        });
      });
      const hist = meds.length
        ? `<div style="overflow-x:auto"><table class="tbl nt-hist"><thead><tr><th>Unidad</th>
            <th class="num">Valoración de riesgo</th>
            <th class="num">2 medidas indicadas <span style="font-weight:400">(local)</span></th>
            <th class="num nt-col-glo">Indicador Global NT 234 <span style="font-weight:400">· 2 ejecutadas</span></th>
            ${hasAud8 ? `<th class="num nt-col-a8">Auditoría 8 medidas</th>` : ""}
            <th>Enviado</th><th>Fecha envío</th><th>Acciones</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : u.empty("Sin mediciones registradas.", "Agrega la primera evaluación de la unidad.", "📊");

      // Resumen del período más reciente: los indicadores por separado + auditoría 8.
      const ultP = periodos[periodos.length - 1];
      const medsP = ultP ? meds.filter(m => filtro === "Todas" || m.unidad === filtro) : [];
      const vVal = ultP ? institInd("valoracionRiesgo", ultP, medsP) : null;
      const vLoc = ultP ? institInd(NT_K_LOCAL, ultP, medsP) : null;
      const vGlo = ultP ? institInd(NT_K_GLOBAL, ultP, medsP) : null;
      const a8vals = ultP ? medsP.filter(m => m.periodo === ultP).map(auditoria8NT).filter(v => v != null) : [];
      const vA8 = a8vals.length ? round1(a8vals.reduce((a, b) => a + b, 0) / a8vals.length) : null;
      const sumCard = (lab, val, tag, tagColor) => {
        const e = estadoNT(val);
        return `<div class="card" style="border-left:4px solid ${tagColor || e.color}">
          <div class="kpi__label" style="font-size:12.5px">${lab}${tag ? ` <span class="tag" style="background:${tagColor}22;color:${tagColor};font-weight:700">${tag}</span>` : ""}</div>
          <div class="kpi__value" style="color:${e.color}">${val != null ? val + "%" : "—"}</div>
          <div class="kpi__sub">${val != null ? e.label : "Sin dato"}</div></div>`;
      };
      const resumen = ultP ? `<div class="card" style="margin-bottom:1rem">
        <div class="section__head" style="margin-bottom:.5rem"><div><h3 class="card__title" style="margin:0">Resultados NT 234 · ${u.esc(periodoNT(ultP))} ${filtro === "Todas" ? "(institucional)" : "· " + u.esc(filtro)}</h3>
          <p class="card__hint" style="margin:0">Cada indicador es independiente: <strong>no se suman ni promedian entre sí</strong>.</p></div></div>
        <div class="grid grid--kpi">
          ${sumCard("Valoración de riesgo", vVal)}
          ${sumCard("2 medidas INDICADAS", vLoc, "Indicador local", "#7a5cd0")}
          ${sumCard("2 medidas EJECUTADAS", vGlo, "Indicador Global NT 234", "#0f8f83")}
          ${vA8 != null ? sumCard("Auditoría local · 8 medidas", vA8, "Auditoría local", "#e0912f") : ""}
        </div></div>` : "";

      box.innerHTML = `
        ${resumen}
        <div class="card">
          <div class="section__head" style="margin-bottom:.4rem"><div><h3 class="card__title" style="margin:0">Tendencia · Indicador Global NT 234</h3>
            <p class="card__hint" style="margin:0">2 medidas de prevención ejecutadas · evolución mensual por unidad</p></div>
            <div class="flex" style="gap:.7rem;align-items:center;flex-wrap:wrap">
              <label class="kpi__sub" style="display:flex;align-items:center;gap:.35rem;font-weight:700;white-space:nowrap">⚙️ Estándar de cumplimiento
                <input class="input" type="number" id="nt-estandar" min="1" max="100" step="1" value="${meta234()}" style="width:64px;padding:.25rem .4rem;text-align:center" title="Estándar/meta de cumplimiento NT 234 (oficial 85%)"> %</label>
              <select class="select" id="nt-filtro" style="max-width:230px"><option>Todas</option>${unidades.map(x => `<option ${x === filtro ? "selected" : ""}>${u.esc(x)}</option>`).join("")}</select>
            </div></div>
          ${trend}
        </div>
        ${barsUnidad}
        <div class="section__head" style="margin-top:1.1rem"><div><h3 class="section__title" style="margin:0">${meds.length} registro(s)</h3><p class="section__hint">Historial editable del módulo</p></div>
          <button class="btn btn--primary btn--sm" id="nt-new">+ Agregar registro</button></div>
        ${hist}`;

      document.getElementById("nt-filtro").onchange = e => { filtro = e.target.value; render(); };
      const estInp = document.getElementById("nt-estandar");
      if (estInp) estInp.onchange = () => {
        let v = Math.round(Number(estInp.value) || 0);
        if (v < 1 || v > 100) { v = 85; }
        S().setConfig("nt234.meta", v); u.toast("Estándar de cumplimiento actualizado a " + v + "%", "ok"); render();
      };
      document.getElementById("nt-new").onclick = () => formNT(null, render);
      box.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => formNT(S().get("nt234", b.dataset.edit), render));
      box.querySelectorAll("[data-del]").forEach(b => b.onclick = () => u.confirmDelete("¿Eliminar esta medición?", () => { S().remove("nt234", b.dataset.del); render(); }));
    };
    render();
  }

  function formNT(rec, done) {
    const u = ui();
    rec = rec || {};
    const top = [
      { name: "periodo", label: "Periodo (mes)", type: "month", required: true, value: rec.periodo || "" },
      { name: "unidad", label: "Unidad", type: "select", options: CAT().unidades, required: true, placeholder: "Seleccionar…", value: rec.unidad || "" },
      { name: "jefatura", label: "Jefatura / EU responsable", value: rec.jefatura || "" }
    ];
    const bottom = [
      { name: "enviadoUnidad", label: "Enviado a la unidad", type: "select", options: ["No", "Sí"], value: rec.enviadoUnidad || "No" },
      { name: "fechaEnvio", label: "Fecha de envío", type: "date", value: rec.fechaEnvio ? u.isoDay(rec.fechaEnvio) : "" },
      { name: "observaciones", label: "Observaciones", type: "textarea", full: true, value: rec.observaciones || "" }
    ];
    // Indicadores NT 234: INDEPENDIENTES. Cada uno con su propio numerador
    // (via % de cumplimiento) y denominador (N° aplicables, sin N/A). No se suman.
    const rolTag = i => i.rol === "global"
      ? ' <span class="tag" style="background:#0f8f8322;color:#0f8f83;font-weight:700">Indicador Global NT 234</span>'
      : i.rol === "local" ? ' <span class="tag" style="background:#7a5cd022;color:#7a5cd0;font-weight:700">Indicador local</span>' : "";
    const indTable = `<div style="margin:.3rem 0 .2rem">
      <label style="font-weight:700;font-size:13px">Indicadores NT 234</label>
      <p class="card__hint" style="margin:.15rem 0 .45rem">Cada indicador se mide <strong>por separado</strong>, con su propio numerador (% de cumplimiento) y denominador (<strong>N° aplicables</strong> = Cumple + No cumple, <strong>excluyendo los N/A</strong>). <strong>No se suman ni promedian.</strong> El <strong>Indicador Global NT 234</strong> corresponde a las <strong>2 medidas EJECUTADAS</strong>.</p>
      <div class="table-wrap"><table class="tbl mc-tbl"><thead><tr><th>Indicador</th><th class="num">% cumplimiento</th><th class="num">N° aplicables</th></tr></thead>
        <tbody>${NT_IND.map(i => `<tr>
          <td>${u.esc(i.l)}${rolTag(i)}</td>
          <td class="num"><input class="input" type="number" min="0" max="100" step="0.1" name="${i.k}" value="${rec[i.k] != null ? rec[i.k] : ""}" style="max-width:95px;padding:.3rem .45rem"></td>
          <td class="num"><input class="input" type="number" min="0" step="1" name="${i.k}_n" value="${rec[i.k + "_n"] != null ? rec[i.k + "_n"] : ""}" style="max-width:95px;padding:.3rem .45rem"></td></tr>`).join("")}
          <tr><td>Cumplimiento auditoría local · 8 medidas <span class="kpi__sub">(opcional, informes internos)</span></td>
            <td class="num"><input class="input" type="number" min="0" max="100" step="0.1" name="auditoria8" value="${rec.auditoria8 != null ? rec.auditoria8 : ""}" style="max-width:95px;padding:.3rem .45rem"></td>
            <td class="num">—</td></tr>
        </tbody></table></div>
      <div class="card" style="margin-top:.5rem;border-left:4px solid #0f8f83;padding:.5rem .7rem">
        <strong>Indicador Global NT 234</strong> (2 medidas ejecutadas): <b data-gpct style="font-size:1.1rem">—</b>
        <div class="kpi__sub">Es el único resultado "global"; no mezcla la valoración de riesgo ni las medidas indicadas.</div>
      </div></div>`;
    u.modal({
      title: rec.id ? "Editar registro NT 234" : "Nuevo registro NT 234", wide: true,
      body: u.formHTML(top, {}) + indTable + u.formHTML(bottom, {}),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar</button>`,
      onMount(m) {
        const recompute = () => {
          const g = indPct(u.readForm(m), NT_K_GLOBAL);
          const gp = m.querySelector("[data-gpct]");
          if (gp) { gp.textContent = g != null ? g + "%" : "—"; gp.style.color = g == null ? "" : (g >= meta234() ? "var(--verde)" : g >= 75 ? "var(--naranjo)" : "var(--danger)"); }
        };
        m.addEventListener("input", recompute); recompute();
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          if (!d.periodo || !d.unidad) { u.toast("Completa periodo y unidad", "danger"); return; }
          d.porcentaje = globalNT(d); // Indicador Global NT 234 = 2 medidas ejecutadas
          if (rec.id) S().update("nt234", rec.id, d); else S().insert("nt234", d);
          u.closeModal(); u.toast("Registro guardado", "ok"); done();
        };
      }
    });
  }

  /* ---------- Tab 2: Mapa Inteligente de Alertas ---------- */
  function kpiA(label, value, kind, sub) {
    const u = ui();
    return `<div class="card kpi kpi--${kind}"><div class="kpi__label">${u.esc(label)}</div><div class="kpi__value">${value}</div>${sub ? `<div class="nt-kpichip">${u.esc(sub)}</div>` : ""}</div>`;
  }
  // KPI enriquecido para el Mapa Inteligente (color por significado, ícono,
  // acento y, opcionalmente, barra de progreso). No cambia los KPI de otros módulos.
  function kpiMon(label, value, kind, sub, icon, bar) {
    const u = ui();
    const barHTML = (bar != null && !isNaN(bar))
      ? `<div class="nt-mkpi__bar"><span style="width:${Math.max(0, Math.min(100, Number(bar)))}%"></span></div>` : "";
    const subHTML = sub ? `<div class="nt-mkpi__sub" title="${u.esc(sub)}">${u.esc(sub)}</div>` : "";
    return `<div class="card nt-mkpi nt-mkpi--${kind}">
      <div class="nt-mkpi__top"><span class="nt-mkpi__label">${u.esc(label)}</span><span class="nt-mkpi__ic">${icon || ""}</span></div>
      <div class="nt-mkpi__value">${value}</div>${barHTML}${subHTML}</div>`;
  }
  function alertas234(box) {
    const u = ui();
    const meds = S().all("nt234");
    const periodos = periodosNT(meds);
    const ultimo = periodos[periodos.length - 1];
    const unidades = [...new Set(meds.map(m => m.unidad).filter(Boolean))];
    const cards = unidades.map(un => {
      const recs = meds.filter(m => m.unidad === un).sort((a, b) => (a.periodo || "").localeCompare(b.periodo || ""));
      const last = recs[recs.length - 1], prev = recs[recs.length - 2];
      const g = globalNT(last), gp = prev ? globalNT(prev) : null, e = estadoNT(g);
      let vari;
      if (gp == null) vari = `<span class="nt-var">Sin comparación</span>`;
      else { const d = round1(g - gp); vari = d > 0 ? `<span class="nt-var up">↗ Mejoró +${d}%</span>` : d < 0 ? `<span class="nt-var down">↘ Disminuyó ${d}%</span>` : `<span class="nt-var eq">→ Se mantiene</span>`; }
      return { un, g, e, vari, jef: last.jefatura, last };
    }).filter(c => c.g != null).sort((a, b) => a.g - b.g);
    const evaluadas = cards.length;
    const enCumpl = cards.filter(c => c.e.k === "verde").length;
    const seg = cards.filter(c => c.e.k === "amarillo"), inter = cards.filter(c => c.e.k === "rojo");
    const instit = cards.length ? (cards.reduce((a, c) => a + c.g, 0) / cards.length).toFixed(1) : "—";
    box.innerHTML = `
      <div class="nt-monitor">
        <div class="nt-monitor__eyebrow">Centro de Monitoreo Institucional</div>
        <h2 class="nt-monitor__title">Mapa Inteligente de Alertas NT 234</h2>
        <p class="nt-monitor__sub">Actualización automática desde las evaluaciones registradas · ${u.esc(periodoNT(ultimo))}</p>
      </div>
      <div class="grid grid--kpi nt-mkpis" style="margin:1rem 0">
        ${kpiMon("Cumplimiento institucional", instit + (instit === "—" ? "" : "%"), "info", "Meta " + meta234() + "%", "🏥", instit === "—" ? null : instit)}
        ${kpiMon("Unidades evaluadas", evaluadas, "eval", "Total con datos", "📋")}
        ${kpiMon("En cumplimiento", enCumpl, "ok", "≥ " + meta234() + "%", "✅")}
        ${kpiMon("Unidades en seguimiento", seg.length, "warn", seg.map(c => c.un).join(", ") || "Ninguna", "⚠️")}
        ${kpiMon("Unidades con intervención", inter.length, "danger", inter.map(c => c.un).join(", ") || "Ninguna", "🚨")}
      </div>
      ${cards.length ? `<div class="grid nt-alerts" style="--cols:${(() => { const rows = Math.ceil(cards.length / 5); return Math.ceil(cards.length / rows); })()}">${cards.map(c => `
        <div class="nt-alert nt-alert--${c.e.k}">
          <div class="nt-alert__status">${c.e.inter}</div>
          <div class="nt-alert__unit">${u.esc(c.un)}</div>
          <div class="nt-alert__pct">${c.g}%</div>
          <div class="nt-alert__var">${c.vari}</div>
          ${c.jef ? `<div class="nt-alert__jef">${u.esc(c.jef)}</div>` : ""}
          ${planChip(c)}
        </div>`).join("")}</div>` : u.empty("Sin evaluaciones registradas.", "Agrega mediciones en Seguimiento NT 234.", "🗺️")}`;
  }
  // Plan de mejora vigente de la unidad (el más reciente no cerrado; si no, el último).
  const planCerrado = p => /entreg|complet|cerr/i.test(p.estado || "");
  function planDeUnidad(un) {
    const l = S().all("planesNT234").filter(p => p.unidad === un)
      .sort((a, b) => new Date(b.fechaSolicitud || b.fechaCreacion || 0) - new Date(a.fechaSolicitud || a.fechaCreacion || 0));
    return l.find(p => !planCerrado(p)) || l[0] || null;
  }
  // Chip del plan en la tarjeta de alerta (vínculo alerta ↔ plan)
  function planChip(c) {
    const u = ui();
    const p = planDeUnidad(c.un);
    const necesita = c.e.k === "rojo" || c.e.k === "amarillo";
    if (!p) return necesita
      ? `<div class="nt-alert__plan nt-alert__plan--none">Sin plan de mejora <button class="btn btn--primary btn--sm" data-plannew="${u.esc(c.un)}">+ Crear plan</button></div>`
      : `<div class="nt-alert__plan nt-alert__plan--ok">Sin plan requerido</div>`;
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const vencido = !planCerrado(p) && p.plazo && new Date(p.plazo) < hoy;
    const cls = planCerrado(p) ? "ok" : vencido ? "late" : "on";
    return `<div class="nt-alert__plan nt-alert__plan--${cls}">📋 Plan: <strong>${u.esc(p.estado || "—")}</strong>${p.subestado ? " · " + u.esc(p.subestado) : ""}
      ${p.plazo ? `<span>· plazo ${u.fechaCL(p.plazo)}${vencido ? " ⚠️ vencido" : ""}</span>` : ""}
      <button class="btn btn--ghost btn--sm" data-planedit="${p.id}">Ver / editar</button>
      ${planCerrado(p) && necesita ? `<button class="btn btn--primary btn--sm" data-plannew="${u.esc(c.un)}">+ Nuevo plan</button>` : ""}</div>`;
  }
  // Indicadores de la última medición bajo la meta → precargan el plan nuevo.
  function indicadoresBajoMeta(un) {
    const meds = S().all("nt234").filter(m => m.unidad === un).sort((a, b) => (a.periodo || "").localeCompare(b.periodo || ""));
    const last = meds[meds.length - 1]; if (!last) return [];
    const meta = meta234();
    return [["valoracionRiesgo", 0], [NT_K_LOCAL, 1], [NT_K_GLOBAL, 2]].map(([k, i]) => {
      const v = k === NT_K_GLOBAL ? globalNT(last) : indPct(last, k);
      return v != null && v < meta ? { indicador: NT_INDICADORES[i], valor: String(v) } : null;
    }).filter(Boolean);
  }

  /* ---------- Vista unida: Mapa de Alertas + Plan de Mejora NT 234 ----------
     Misma información y mismos registros de antes (nt234 y planesNT234):
     arriba el mapa de alertas por unidad con el estado de su plan; abajo el
     control de plazos y el listado completo de planes. */
  function alertasPlanes234(box) {
    box.innerHTML = `<div id="nt-ap-alertas"></div>
      <div class="nt-ap-sep"><span>🛠️ Planes de mejora NT 234</span></div>
      <div id="nt-ap-planes"></div>`;
    const aBox = box.querySelector("#nt-ap-alertas"), pBox = box.querySelector("#nt-ap-planes");
    let ctl = null;
    const refresh = () => { alertas234(aBox); bindCards(); };
    function bindCards() {
      aBox.querySelectorAll("[data-plannew]").forEach(b => b.onclick = () => {
        const un = b.dataset.plannew;
        const meds = S().all("nt234").filter(m => m.unidad === un).sort((a, c) => (a.periodo || "").localeCompare(c.periodo || ""));
        const last = meds[meds.length - 1];
        const g = last ? globalNT(last) : null;
        ctl && ctl.form(null, { unidad: un, responsable: last && last.jefatura ? last.jefatura : "",
          indicadoresLista: indicadoresBajoMeta(un),
          observaciones: last ? `Indicador Global NT 234 de ${un}: ${g != null ? g + "%" : "—"} en ${periodoNT(last.periodo)} (meta ${meta234()}%).` : "" });
      });
      aBox.querySelectorAll("[data-planedit]").forEach(b => b.onclick = () => { const r = S().get("planesNT234", b.dataset.planedit); if (r && ctl) ctl.form(r); });
    }
    ctl = planes234(pBox, refresh);
    refresh();
  }

  /* ---------- Tab 3: Planes de mejora (control de plazos) ---------- */
  function plazoCol(label, arr, kind) {
    const u = ui();
    return `<div class="nt-plazo nt-plazo--${kind}"><div class="nt-plazo__v">${arr.length}</div><div class="nt-plazo__l">${label}</div>
      <div class="kpi__sub">${arr.length ? [...new Set(arr.map(p => p.unidad || "—"))].join(" · ") : "Sin unidades"}</div></div>`;
  }
  const NT_SUBESTADOS = ["En elaboración", "En ejecución", "En revisión", "Aprobado", "Cerrado", "Reabierto", "Suspendido"];
  // Color propio por subestado para diferenciarlos de un vistazo
  const NT_SUB_COLOR = {
    "En elaboración": "#8a94a6", "En ejecución": "#176ac0", "En revisión": "#7a5cd0",
    "Aprobado": "#1f9d57", "Cerrado": "#0e6b62", "Reabierto": "#e0912f", "Suspendido": "#e0526f"
  };
  const ntSubChip = s => { const c = NT_SUB_COLOR[s] || "var(--neutral)"; return `<span class="doc-estado" style="--ec:${c};font-size:.68rem;margin-top:.2rem">${U.ui.esc(s)}</span>`; };
  const NT_INDICADORES = [
    "Aplicación de escala de valoración de riesgo de LPP",
    "Indicación de las 2 medidas de prevención (riesgo moderado/alto)",
    "Ejecución de las 2 medidas de prevención (riesgo moderado/alto)"
  ];
  function ntIndRow(r) {
    const u = ui(); r = r || {};
    return `<tr data-nirow>
      <td><select class="input input--sm" data-f="indicador"><option value="">Seleccionar…</option>${NT_INDICADORES.map(o => `<option ${o === (r.indicador || "") ? "selected" : ""}>${u.esc(o)}</option>`).join("")}</select></td>
      <td><input class="input input--sm" data-f="valor" type="number" value="${u.esc(r.valor != null ? r.valor : "")}" placeholder="%" style="max-width:90px"></td>
      <td class="pf-rep__x"><button type="button" class="btn-icon" data-nirm title="Quitar">🗑️</button></td></tr>`;
  }
  function ntIndHTML(rows) {
    rows = (rows && rows.length) ? rows : [{}];
    return `<div class="field" style="grid-column:1/-1">
      <label>Indicadores a trabajar</label>
      <div class="kpi__sub" style="margin-bottom:.35rem">Elige uno o más indicadores de la Norma Técnica 234 y, si quieres, su resultado (%).</div>
      <div class="pf-rep" id="nt-inds"><div class="table-wrap"><table class="tbl pf-rep__t"><thead><tr>
        <th>Indicador</th><th>Resultado %</th><th></th></tr></thead>
        <tbody>${rows.map(ntIndRow).join("")}</tbody></table></div>
        <button type="button" class="btn btn--ghost btn--sm" id="nt-addind">+ Agregar indicador</button></div></div>`;
  }
  // Separa el texto de indicadores en partes, aceptando separadores por coma,
  // punto y coma, guion " - "/"–" o punto medio " · " (formatos antiguos).
  function splitIndicadores(str) {
    return String(str || "").split(/\s*·\s*|\s+[–-]\s+|[,;]\s*/).map(s => s.trim()).filter(Boolean);
  }
  function ntIndParse(rec) {
    if (rec && Array.isArray(rec.indicadoresLista) && rec.indicadoresLista.length) return rec.indicadoresLista;
    if (rec && rec.indicadores) return splitIndicadores(rec.indicadores).map(s => {
      // Valor entre paréntesis "(52%)" o al final "52%".
      const m = s.match(/^(.*?)\s*\((\d+)\s*%?\)\s*$/) || s.match(/^(.*?)\s*(\d+)\s*%?$/);
      return m ? { indicador: m[1].trim(), valor: m[2] } : { indicador: s };
    }).filter(x => x.indicador);
    return [];
  }

  function planes234(box, onChange) {
    const u = ui();
    function plazosHTML() {
      const planes = S().all("planesNT234");
      const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
      const entregado = p => /entreg|complet|cerr/i.test(p.estado || "");
      const enPlazo = planes.filter(p => !entregado(p) && p.plazo && new Date(p.plazo) >= hoy);
      const entregados = planes.filter(entregado);
      const alerta = planes.filter(p => !entregado(p) && p.plazo && new Date(p.plazo) < hoy);
      return `<div class="card nt-plazos">
        <div class="nt-plazos__eyebrow">Control de plazos · NT 234</div>
        <h3 class="card__title" style="margin:.1rem 0 .8rem">Estado de los planes de mejora NT 234</h3>
        <div class="grid grid--3">
          ${plazoCol("En plazo", enPlazo, "info")}
          ${plazoCol("Entregados", entregados, "ok")}
          ${plazoCol("Alerta", alerta, "danger")}
        </div></div>`;
    }
    box.innerHTML = `<div class="doc-linked no-print" style="margin-bottom:.9rem">ℹ️ Estos son los <strong>planes de mejora de la Norma Técnica 234</strong> (cumplimiento de la norma de LPP). Son distintos de los <strong>Planes de Intervención RNAO/BPSO</strong> (implementación de guías), que se gestionan en <a href="#/coord/m3?tab=planes">Programa RNAO → Plan de Intervención</a>.</div>
      ${plazosHTML()}
      <div id="nt-planes-body"></div>`;
    const planesBody = box.querySelector("#nt-planes-body");
    const repaint = () => { const kp = box.querySelector(".nt-plazos"); if (kp) kp.outerHTML = plazosHTML(); if (onChange) onChange(); };
    return R().mount(planesBody, {
      collection: "planesNT234", title: "Plan de mejora NT 234", icon: "🛠️",
      afterChange: repaint,
      hint: "Planes de cumplimiento de la Norma Técnica 234 (LPP). No confundir con los Planes de Intervención RNAO.",
      newLabel: "Nuevo plan",
      emptyMsg: "Aún no hay planes de mejora.",
      sort: (a, b) => new Date(b.fechaSolicitud || b.fechaCreacion) - new Date(a.fechaSolicitud || a.fechaCreacion),
      columns: [
        { key: "estado", label: "Estado", render: (r, u2) => `<span class="badge badge--${/entreg|complet|cerr/i.test(r.estado || "") ? "ok" : new Date(r.plazo) < new Date() ? "danger" : "warn"}">${u2.esc(r.estado || "—")}</span>${r.subestado ? `<div>${ntSubChip(r.subestado)}</div>` : ""}` },
        { key: "fechaSolicitud", label: "Fecha solicitud", date: true },
        { key: "plazo", label: "Plazo", date: true },
        { key: "unidad", label: "Unidad" },
        { key: "indicadores", label: "Indicadores a trabajar", render: (r, u2) => {
            // Cada indicador como su propia etiqueta (separados), tanto en registros
            // nuevos (lista estructurada) como antiguos (texto con guiones o comas).
            let partes;
            if (Array.isArray(r.indicadoresLista) && r.indicadoresLista.length) {
              partes = r.indicadoresLista.map(x => x.indicador + (x.valor !== "" && x.valor != null ? " (" + x.valor + "%)" : ""));
            } else {
              partes = splitIndicadores(r.indicadores);
            }
            return partes.length ? partes.map(s => `<span class="tag nt-chip">${u2.esc(s)}</span>`).join(" ") : "—";
          } },
        { key: "observaciones", label: "Observaciones", render: (r, u2) => `<div class="nt-obs">${u2.esc(r.observaciones || "—")}</div>` }
      ],
      wideForm: true,
      fields: [
        { name: "estado", label: "Estado", type: "select", options: ["Pendiente", "En curso", "Entregado", "Completado", "Vencido"] },
        { name: "subestado", label: "Subestado", type: "select", options: NT_SUBESTADOS, placeholder: "Sin subestado" },
        { name: "fechaSolicitud", label: "Fecha de solicitud", type: "date", required: true },
        { name: "plazo", label: "Plazo", type: "date" },
        { name: "unidad", label: "Unidad", type: "select", options: CAT().unidades, placeholder: "Seleccionar…" },
        { name: "responsable", label: "Responsable" },
        { name: "requiereReferente", label: "Necesidad de intervención técnica", type: "select", options: ["No", "Sí"] },
        { name: "observaciones", label: "Observaciones", type: "textarea", full: true }
      ],
      defaults: () => ({ estado: "Pendiente", fechaSolicitud: ui().hoyISO(), requiereReferente: "No" }),
      onFormMount(m, rec, prefill) {
        const grid = m.querySelector(".form-grid");
        grid.insertAdjacentHTML("afterend", ntIndHTML(ntIndParse(rec || prefill)));
        const wrap = m.querySelector("#nt-inds");
        const bindRm = () => wrap.querySelectorAll("[data-nirm]").forEach(b => b.onclick = () => {
          if (wrap.querySelectorAll("[data-nirow]").length > 1) b.closest("tr").remove();
          else ui().toast("Debe quedar al menos una fila", "warn");
        });
        m.querySelector("#nt-addind").onclick = () => { wrap.querySelector("tbody").insertAdjacentHTML("beforeend", ntIndRow({})); bindRm(); };
        bindRm();
      },
      onBeforeSave(data, rec, m) {
        const rows = [...m.querySelectorAll("#nt-inds [data-nirow]")].map(tr => ({
          indicador: (tr.querySelector('[data-f="indicador"]').value || "").trim(),
          valor: (tr.querySelector('[data-f="valor"]').value || "").trim()
        })).filter(r => r.indicador);
        data.indicadoresLista = rows;
        data.indicadores = rows.map(r => r.indicador + (r.valor !== "" ? " " + r.valor + "%" : "")).join(", ");
        return data;
      },
      rowActions: [{ ico: "📨", title: "Solicitar intervención técnica", show: r => r.requiereReferente === "Sí",
        fn: r => U.solicitudes.crearDesde("Norma Técnica 234", { titulo: "Plan de mejora NT 234 · " + (r.unidad || ""), unidad: r.unidad, prioridad: "alta", descripcion: r.observaciones || r.indicadores || "" }, () => {}) }]
    });
  }

  /* ---------- Tab 4: Informe A4 ---------- */
  function editDatos234(done, opt) {
    const u = ui();
    u.modal({
      title: "Datos institucionales NT 234",
      body: u.formHTML([
        { name: "responsable", label: "Coordinador/a UBPC (responsable de la estrategia NT 234)", full: true, value: S().getConfig("nt234.responsable", "") || (U.auth.current() ? U.auth.current().nombre : ""), hint: "Aparece en la primera firma del informe." },
        { name: "resolucion", label: "Resolución (opcional)", value: S().getConfig("nt234.resolucion", "") },
        { name: "meta", label: "Meta de cumplimiento (%)", type: "number", value: meta234() },
      ].concat(opt && opt.sinObs ? [] : [{ name: "observaciones", label: "Observaciones del informe", type: "textarea", full: true, value: S().getConfig("nt234.observaciones", ""), hint: "Se muestran en el recuadro de Observaciones. Déjalo vacío para escribir a mano." }]), {}),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar</button>`,
      onMount(m) { m.querySelector("[data-save]").onclick = () => {
        const d = u.readForm(m);
        S().setConfig("nt234.responsable", d.responsable); S().setConfig("nt234.resolucion", d.resolucion);
        S().setConfig("nt234.meta", Number(d.meta) || 85); if (!(opt && opt.sinObs)) S().setConfig("nt234.observaciones", d.observaciones || "");
        u.closeModal(); done();
      }; }
    });
  }
  // Estilos del informe NT 234 (compartidos por pantalla e impresión)
  const NT_INF_CSS = `
    .nt-inf p:not([class]),.nt-inf li{ text-align:justify; hyphens:auto; }
    .nt-inf td p,.nt-inf th p{ text-align:inherit; }
    .nt-inf{ text-align:center; max-width:720px; margin:0 auto; }
    .nt-inf__franja{ height:6px;border-radius:4px;margin-bottom:9px;
      background:linear-gradient(90deg,#1554b8,#1e9fe0,#0fb5ad,#37a04a,#f2c53d,#f07f2e,#7d4bcf,#e0538a); }
    .nt-inf__logo{ width:40px;height:40px;object-fit:contain;margin-bottom:2px; }
    .nt-inf__ttl{ font-family:'Fraunces',Georgia,serif;font-weight:700;font-size:1.2rem;color:#0d5044;line-height:1.12; }
    .nt-inf__sub{ color:#5a6b84;font-size:.78rem;margin-top:1px; }
    .nt-inf__meta{ color:#40536f;font-size:.78rem;margin-top:4px; }
    .nt-inf__kpis{ display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px auto 6px;max-width:640px; }
    .nt-inf__kpi{ border:1px solid #e2e9f0;border-radius:10px;padding:7px 6px;display:flex;flex-direction:column;align-items:center;gap:1px; }
    .nt-inf__kpi.is-ok{ background:#e4f6ec;border-color:#bfe6cd } .nt-inf__kpi.is-warn{ background:#fbf1de;border-color:#f0dcb4 } .nt-inf__kpi.is-danger{ background:#fbe6ea;border-color:#f2c9d1 }
    .nt-inf__k-lab{ font-size:.68rem;font-weight:700;color:#40536f;text-transform:uppercase;letter-spacing:.03em;line-height:1.1 }
    .nt-inf__k-val{ font-family:'Fraunces',Georgia,serif;font-weight:800;font-size:1.3rem;color:#17263d;line-height:1 }
    .nt-inf__k-sub{ font-size:.66rem;color:#5a6b84;line-height:1.1 }
    .nt-inf__varline{ margin:5px auto 9px;font-size:.84rem;color:#40536f }
    .nt-inf__var{ font-weight:800 } .nt-inf__var--up{ color:#1f9d57 } .nt-inf__var--down{ color:#c62f3b } .nt-inf__var--eq{ color:#8a94a6 }
    .nt-inf__tbl{ border-collapse:collapse;width:100%;max-width:640px;margin:5px auto;font-size:.78rem;table-layout:fixed;break-inside:avoid;page-break-inside:avoid }
    .nt-inf__tbl th{ background:#0f8f83;color:#fff;padding:6px 6px;border:1px solid #cdd8e2;text-align:center;font-size:.72rem;line-height:1.2;vertical-align:middle }
    .nt-inf__tbl th small{ display:block;font-weight:400;font-size:.66rem;opacity:.92;white-space:nowrap }
    .nt-inf__tbl td{ padding:5px 6px;border:1px solid #e2e9f0;text-align:center;vertical-align:middle;line-height:1.25 }
    .nt-inf__tbl tr{ break-inside:avoid;page-break-inside:avoid }
    .nt-inf__tbl tbody tr:nth-child(even) td:not(.glo):not(.a8){ background:#f8fbfc }
    .nt-inf__tbl td.l, .nt-inf__tbl th.l{ text-align:left }
    .nt-inf__tbl td.nw{ white-space:nowrap }
    .nt-inf__tbl td.jef{ font-size:.72rem;color:#40536f }
    .nt-inf__est{ display:inline-block;white-space:nowrap;font-weight:800;font-size:.68rem;padding:2px 8px;border-radius:999px }
    .nt-inf__est--rojo{ background:#fbe1e5;color:#b02a3a } .nt-inf__est--amarillo{ background:#fbeed6;color:#a5620f }
    .nt-inf__est--verde{ background:#dcf2e4;color:#1f7d48 } .nt-inf__est--sd{ background:#eceff3;color:#5a6b84 }
    .nt-inf__blk{ break-inside:avoid;page-break-inside:avoid }
    .nt-inf__tbl .l{ text-align:left }
    .nt-inf__kpis--3{ grid-template-columns:repeat(3,1fr);max-width:500px }
    /* Dos indicadores principales lado a lado, cada uno con su color de identidad */
    .nt-inf__duo{ display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px auto 4px;max-width:640px }
    .nt-inf__main{ border-radius:12px;padding:9px 10px;display:flex;flex-direction:column;align-items:center;gap:2px;border:1.5px solid;border-top-width:5px }
    .nt-inf__main--glo{ border-color:#0f8f83;background:#e6f4f1 } .nt-inf__main--a8{ border-color:#e0912f;background:#fcf1e2 }
    .nt-inf__main .nt-inf__k-lab{ font-size:.72rem }
    .nt-inf__main--glo .nt-inf__k-lab{ color:#0b6b62 } .nt-inf__main--a8 .nt-inf__k-lab{ color:#a5620f }
    .nt-inf__main .nt-inf__k-val{ font-size:1.65rem }
    .nt-inf__main--glo .nt-inf__k-val{ color:#0b6b62 } .nt-inf__main--a8 .nt-inf__k-val{ color:#a5620f }
    .nt-inf__chip{ font-size:.66rem;font-weight:800;padding:1px 8px;border-radius:999px;margin-top:2px }
    .nt-inf__chip.ok{ background:#d6f0e0;color:#1f7d48 } .nt-inf__chip.bad{ background:#f8dbe0;color:#b02a3a }
    .nt-inf__kpis--st{ grid-template-columns:repeat(3,1fr);max-width:640px;margin-top:6px }
    .nt-inf__nota{ max-width:640px;margin:4px auto 6px;font-size:.72rem;color:#5a6b84;line-height:1.35 }
    .nt-inf__tbl th.glo{ background:#0f8f83 } .nt-inf__tbl th.a8{ background:#e0912f }
    .nt-inf__tbl td.glo{ background:#eef8f6 } .nt-inf__tbl td.a8{ background:#fdf5ea;color:#a5620f;font-weight:700 }
    .nt-inf__epi-h{ max-width:640px;margin:13px auto 4px;text-align:center;display:flex;align-items:center;justify-content:center;gap:10px }
    .nt-inf__epi-h::before,.nt-inf__epi-h::after{ content:"";flex:1;max-width:110px;height:1px;background:linear-gradient(90deg,transparent,#bfe0d9) }
    .nt-inf__epi-h::after{ background:linear-gradient(90deg,#bfe0d9,transparent) }
    .nt-inf__epi-t{ font-family:'Fraunces',Georgia,serif;font-weight:700;color:#0d6b62;font-size:1.02rem;white-space:nowrap }
    .nt-inf__epi-per{ font-size:.78rem;font-weight:700;color:#0f8f83;background:#e6f4f1;border-radius:999px;padding:1px 9px;white-space:nowrap }
    .nt-inf__obs{ max-width:640px;margin:14px auto 0;text-align:left;break-inside:avoid;page-break-inside:avoid }
    .nt-inf__cierre{ break-inside:avoid;page-break-inside:avoid }
    .nt-inf__obs-t{ font-family:'Fraunces',Georgia,serif;font-weight:700;color:#0f8f83;font-size:.94rem;margin-bottom:4px }
    .nt-inf__obs-box{ border:1px solid #dbe6f2;border-radius:8px;min-height:44px;padding:8px 12px;color:#22303a;font-size:.8rem;line-height:1.45;text-align:justify }
    /* Firmas: lado a lado, sin partirse entre páginas, con espacio para firmar */
    .nt-inf__firmas{ display:grid;grid-template-columns:1fr 1fr;gap:40px;max-width:640px;margin:34px auto 0;break-inside:avoid;page-break-inside:avoid }
    .nt-inf__firma{ text-align:center;break-inside:avoid;page-break-inside:avoid }
    .nt-inf__line{ width:230px;max-width:100%;border-top:1px solid #17263d;margin:22px auto 6px }
    .nt-inf__name{ font-weight:700;color:#17263d }
    .nt-inf__role{ color:#5a6b84;font-size:.74rem;margin-top:2px;line-height:1.3 }`;

  // Períodos disponibles para el informe: unión del cumplimiento NT 234 y de la
  // epidemiología de LPP (así, al registrar un mes en cualquiera de los dos, el
  // informe lo ofrece).
  function periodosInforme() {
    const a = S().all("nt234").map(m => m.periodo).filter(Boolean);
    const b = S().all("epiLPP").map(r => r.periodo).filter(Boolean);
    return [...new Set(a.concat(b))].sort();
  }

  // Variación del cumplimiento global respecto al mes anterior (del período dado).
  function variacionNT(perSel) {
    const meds = S().all("nt234"); const ps = periodosNT(meds);
    if (ps.length < 2) return null;
    const avg = per => { const l = meds.filter(m => m.periodo === per).map(globalNT).filter(v => v != null); return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null; };
    const cur = (perSel && ps.indexOf(perSel) >= 0) ? perSel : ps[ps.length - 1];
    const idx = ps.indexOf(cur);
    if (idx <= 0) return null;
    const a = avg(ps[idx]), b = avg(ps[idx - 1]);
    if (a == null || b == null) return null;
    return { delta: a - b, prevPer: ps[idx - 1] };
  }

  // Bloque de Epidemiología LPP para el informe (mismo período)
  function informeEpiBlock(per) {
    const u = ui();
    const recs = S().all("epiLPP").filter(r => r.periodo === per);
    if (!recs.length) return "";
    const t = recs.reduce((a, r) => { const c = epiCalc(r); a.ev += c.evaluados || 0; a.sin += c.sinLPP || 0; a.intra += c.lppIntra || 0; a.con += c.conLPP || 0; return a; }, { ev: 0, sin: 0, intra: 0, con: 0 });
    const inc = t.sin > 0 ? t.intra / t.sin * 100 : null;
    const prev = t.ev > 0 ? t.con / t.ev * 100 : null;
    const libres = inc != null ? 100 - inc : null;
    const filas = recs.slice().sort((a, b) => String(a.unidad || "").localeCompare(String(b.unidad || ""))).map(r => {
      const c = epiCalc(r);
      return `<tr><td class="l"><strong>${u.esc(r.unidad)}</strong></td><td>${c.evaluados != null ? c.evaluados : "—"}</td><td>${c.lppIntra != null ? c.lppIntra : "—"}</td><td><strong>${pct1(c.incidencia)}</strong></td><td>${pct1(c.prevalencia)}</td><td>${pct1(c.libres)}</td></tr>`;
    }).join("");
    return `<div class="nt-inf__blk"><div class="nt-inf__epi-h"><span class="nt-inf__epi-t">Epidemiología de LPP</span><span class="nt-inf__epi-per">${u.esc(periodoNT(per))}</span></div>
      <div class="nt-inf__kpis nt-inf__kpis--3">
        <div class="nt-inf__kpi is-danger"><span class="nt-inf__k-lab">Incidencia intrahospitalaria</span><span class="nt-inf__k-val">${pct1(inc)}</span><span class="nt-inf__k-sub">LPP intra / ingresan sin LPP</span></div>
        <div class="nt-inf__kpi is-warn"><span class="nt-inf__k-lab">Prevalencia</span><span class="nt-inf__k-val">${pct1(prev)}</span><span class="nt-inf__k-sub">con ≥1 LPP / evaluados</span></div>
        <div class="nt-inf__kpi is-ok"><span class="nt-inf__k-lab">Pacientes libres de LPP intra</span><span class="nt-inf__k-val">${pct1(libres)}</span><span class="nt-inf__k-sub">100 − incidencia</span></div>
      </div>
      <table class="nt-inf__tbl"><colgroup><col style="width:30%"><col><col><col><col><col></colgroup><thead><tr><th class="l">Unidad</th><th>Evaluados</th><th>LPP intrahosp.</th><th>Incidencia</th><th>Prevalencia</th><th>% libres</th></tr></thead>
        <tbody>${filas}</tbody></table></div>`;
  }

  function informeInner(perSel) {
    const u = ui();
    const periodos = periodosInforme();
    if (!periodos.length) return null;
    const per = (perSel && periodos.indexOf(perSel) >= 0) ? perSel : periodos[periodos.length - 1];
    const meds = S().all("nt234");
    // Cumplimiento del mes elegido. Si ese mes aún no tiene cumplimiento por
    // unidad, se usa el último mes que SÍ lo tiene (hasta el mes elegido) para
    // no dejar el informe a medias, dejándolo claramente etiquetado.
    let list = meds.filter(m => m.periodo === per);
    let cumplPer = per, cumplFallback = false;
    if (!list.length) {
      const psC = periodosNT(meds).filter(x => x <= per);
      const cp = psC[psC.length - 1];
      if (cp) { list = meds.filter(m => m.periodo === cp); cumplPer = cp; cumplFallback = true; }
    }
    const hayEpi = S().all("epiLPP").some(r => r.periodo === per);
    if (!list.length && !hayEpi) return null;
    const tieneCumpl = list.length > 0;
    const gl = list.map(globalNT).filter(v => v != null);
    const prom = gl.length ? round1(gl.reduce((a, b) => a + b, 0) / gl.length) : 0;
    const by = k => list.filter(m => estadoNT(globalNT(m)).k === k).length;
    const a8 = list.map(auditoria8NT).filter(v => v != null);
    const promA8 = a8.length ? round1(a8.reduce((a, b) => a + b, 0) / a8.length) : null;
    const meta = meta234();
    const v = variacionNT(cumplPer);
    const varTxt = v ? `<span class="nt-inf__var nt-inf__var--${v.delta > 0 ? "up" : v.delta < 0 ? "down" : "eq"}">${v.delta > 0 ? "▲ +" + v.delta : v.delta < 0 ? "▼ " + v.delta : "= 0"} pts vs ${u.esc(periodoNTshort(v.prevPer))}</span>` : `<span class="nt-inf__var">Sin mes previo para comparar</span>`;
    const responsable = S().getConfig("nt234.responsable", "") || (U.auth.current() ? U.auth.current().nombre : "________________________");
    const resolucion = S().getConfig("nt234.resolucion", "");
    const obs = S().getConfig("nt234.observaciones", "");

    const filas = list.slice().sort((a, b) => globalNT(a) - globalNT(b)).map(m => {
      const g = globalNT(m), e = estadoNT(g);
      return `<tr><td class="l"><strong>${u.esc(m.unidad)}</strong></td><td class="l jef">${u.esc(m.jefatura || "—")}</td>
        <td class="glo nw"><strong>${g != null ? g + "%" : "—"}</strong></td><td class="a8 nw">${auditoria8NT(m) != null ? auditoria8NT(m) + "%" : "—"}</td>
        <td class="nw"><span class="nt-inf__est nt-inf__est--${e.k}">● ${u.esc(e.inter)}</span></td></tr>`;
    }).join("");

    const cumplBloque = tieneCumpl
      ? `<div class="nt-inf__duo">
          <div class="nt-inf__main nt-inf__main--glo"><span class="nt-inf__k-lab">Indicador Global NT 234</span><span class="nt-inf__k-val">${prom}%</span><span class="nt-inf__k-sub">Cumplimiento de las 2 medidas de prevención <strong>ejecutadas</strong></span>
            <span class="nt-inf__chip ${prom >= meta ? "ok" : "bad"}">${prom >= meta ? "En meta" : "Bajo meta"} · Meta ${meta}%</span></div>
          <div class="nt-inf__main nt-inf__main--a8"><span class="nt-inf__k-lab">Auditoría local · 8 medidas</span><span class="nt-inf__k-val">${promA8 != null ? promA8 + "%" : "—"}</span><span class="nt-inf__k-sub">${promA8 != null ? "Cumplimiento total de los <strong>8 indicadores</strong> auditados" : "Sin registro de auditoría de 8 medidas en este período"}</span>
            <span class="nt-inf__chip" style="background:#f6e3c6;color:#a5620f">Indicador local · complementario</span></div>
        </div>
        <p class="nt-inf__nota">Son dos mediciones <strong>independientes</strong>: no se suman ni se promedian. El estado de cada unidad se define por el <strong>Indicador Global NT 234</strong>.</p>
        <div class="nt-inf__kpis nt-inf__kpis--st">
          <div class="nt-inf__kpi is-danger"><span class="nt-inf__k-lab">Con intervención</span><span class="nt-inf__k-val">${by("rojo")}</span><span class="nt-inf__k-sub">unidad(es)</span></div>
          <div class="nt-inf__kpi is-warn"><span class="nt-inf__k-lab">En seguimiento</span><span class="nt-inf__k-val">${by("amarillo")}</span><span class="nt-inf__k-sub">unidad(es)</span></div>
          <div class="nt-inf__kpi is-ok"><span class="nt-inf__k-lab">En cumplimiento</span><span class="nt-inf__k-val">${by("verde")}</span><span class="nt-inf__k-sub">unidad(es)</span></div>
        </div>
        ${cumplFallback ? `<div class="nt-inf__meta" style="margin:2px auto 0">Cumplimiento por unidad · último registrado: <strong>${u.esc(periodoNT(cumplPer))}</strong> (aún sin registro de ${u.esc(periodoNT(per))})</div>` : ""}
        <div class="nt-inf__varline">Variación del cumplimiento global: ${varTxt}</div>
        <table class="nt-inf__tbl"><colgroup><col style="width:25%"><col style="width:25%"><col style="width:16%"><col style="width:14%"><col style="width:20%"></colgroup>
          <thead><tr><th class="l">Unidad</th><th class="l">Jefatura / EU responsable</th><th class="glo">Indicador Global<small>2 medidas ejecutadas</small></th><th class="a8">Auditoría<small>8 medidas</small></th><th>Estado</th></tr></thead>
          <tbody>${filas}</tbody></table>`
      : `<p class="nt-inf__meta" style="margin:12px auto">Aún no se registra el <strong>cumplimiento por unidad</strong> para este período. Se muestra la epidemiología registrada.</p>`;

    return `<div class="nt-inf">
      <div class="nt-inf__franja"></div>
      <div class="nt-inf__head">
        <img class="nt-inf__logo" src="${ntLogo()}" alt="HUAP">
        <div class="nt-inf__ttl">Informe de Cumplimiento · Norma Técnica 234</div>
        <div class="nt-inf__sub">Unidad de Buenas Prácticas Clínicas – UBPC · Hospital de Urgencia Asistencia Pública</div>
        <div class="nt-inf__meta">Periodo <strong>${u.esc(periodoNT(per))}</strong> · Emisión ${u.fechaCL(new Date())}${resolucion ? " · Resolución " + u.esc(resolucion) : ""}</div>
      </div>
      ${cumplBloque}
      ${informeEpiBlock(per)}
      <div class="nt-inf__cierre"><div class="nt-inf__obs">
        <div class="nt-inf__obs-t">Observaciones <span class="no-print" style="font-weight:400;color:#8a94a6;font-size:.78rem">(escribe directamente aquí)</span></div>
        <div class="nt-inf__obs-box" id="nt-obs" contenteditable="true" data-ph="Escribe aquí las observaciones del periodo…">${obs ? u.esc(obs).replace(/\n/g, "<br>") : ""}</div>
      </div>
      <div class="nt-inf__firmas">
        <div class="nt-inf__firma">
          <div class="nt-inf__line"></div>
          <div class="nt-inf__name">${u.esc(responsable)}</div>
          <div class="nt-inf__role">Coordinador/a UBPC<br>Responsable de la estrategia NT 234</div>
        </div>
        <div class="nt-inf__firma">
          <div class="nt-inf__line"></div>
          <div class="nt-inf__name">Subdirección de Gestión del Cuidado</div>
          <div class="nt-inf__role">Firma y timbre</div>
        </div>
      </div></div>
    </div>`;
  }

  function informe234(box, perSel) {
    const u = ui();
    if (!document.getElementById("nt-inf-style")) {
      const st = document.createElement("style"); st.id = "nt-inf-style"; st.textContent = NT_INF_CSS; document.head.appendChild(st);
    }
    const periodos = periodosInforme();
    // Período activo: el elegido (si existe) o el último registrado.
    const per = (perSel && periodos.indexOf(perSel) >= 0) ? perSel : (periodos.length ? periodos[periodos.length - 1] : "");
    const inner = informeInner(per);
    if (!inner) { box.innerHTML = u.empty("Sin datos para el informe.", "Registra el cumplimiento por unidad o la epidemiología de LPP primero.", "🖨️"); return; }
    const selector = periodos.length > 1
      ? `<label class="nt-inf-perpick">Período del informe:
          <select id="nt-inf-per" class="input input--sm" style="max-width:190px;margin-left:.3rem">
            ${periodos.slice().reverse().map(p => `<option value="${u.esc(p)}"${p === per ? " selected" : ""}>${u.esc(periodoNT(p))}</option>`).join("")}
          </select></label>`
      : "";
    box.innerHTML = `<div class="section__head no-print"><div><p class="section__hint">Informe institucional centrado, listo para imprimir o exportar a PDF (impresión limpia, sin bordes del navegador).</p>${selector}</div>
        <div class="btn-row"><button class="btn btn--ghost btn--sm" id="nt-datos">✏️ Datos y observaciones</button>
        <button class="btn btn--primary btn--sm" id="nt-print">🖨️ Imprimir / PDF</button></div></div>
      <div class="card informe-a4" id="informe">${inner}</div>`;
    const sel = document.getElementById("nt-inf-per");
    if (sel) sel.onchange = () => informe234(box, sel.value);
    const dbtn = document.getElementById("nt-datos");
    if (dbtn) dbtn.onclick = () => editDatos234(() => informe234(box, per));
    const pbtn = document.getElementById("nt-print");
    if (pbtn) pbtn.onclick = () => printInforme234();
    // Observaciones editables directamente en el informe (se guardan solas)
    const ob = document.getElementById("nt-obs");
    if (ob) ob.addEventListener("blur", () => S().setConfig("nt234.observaciones", ob.innerText.trim()));
  }

  // Logo embebido (data URL) para que se vea en la ventana de impresión
  let _ntLogo = null;
  function ntLogo() {
    if (_ntLogo) return _ntLogo;
    try {
      const img = document.querySelector(".nt-inf__logo") || document.querySelector(".brand-mini__logo img") || document.querySelector('img[src*="huap-logo"]');
      if (img && img.complete && img.naturalWidth) {
        const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext("2d").drawImage(img, 0, 0); _ntLogo = c.toDataURL("image/png"); return _ntLogo;
      }
    } catch (e) {}
    return new URL("assets/img/huap-logo.png", document.baseURI).href;
  }

  function printInforme234() {
    const u = ui();
    const inner = (document.getElementById("informe") ? document.getElementById("informe").innerHTML : informeInner());
    if (!inner) return;
    const w = window.open("", "_blank");
    if (!w) { u.toast("Permite las ventanas emergentes para imprimir", "danger"); return; }
    const fr = new URL("assets/fonts/fraunces.woff2", document.baseURI).href;
    const ns = new URL("assets/fonts/nunitosans.woff2", document.baseURI).href;
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe NT 234</title><style>
      @font-face{font-family:'Fraunces';src:url('${fr}') format('woff2');font-weight:100 900;font-display:swap}
      @font-face{font-family:'Nunito Sans';src:url('${ns}') format('woff2');font-weight:200 900;font-display:swap}
      @page{size:A4;margin:0}
      *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      html,body{margin:0} body{padding:0 14mm}
      body{font-family:'Nunito Sans',system-ui,Arial,sans-serif;color:#22303a}
      .sheet{padding:0;text-align:center}
      .no-print{display:none!important}
      .nt-inf__obs-box:empty{display:none}
      ${NT_INF_CSS}
    </style></head><body>${u.printPaged(`<div class="sheet">${inner}</div>`)}</body></html>`);
    w.document.close();
    const go = () => { try { w.focus(); w.print(); } catch (e) {} };
    if (w.document.fonts && w.document.fonts.ready) { w.document.fonts.ready.then(() => setTimeout(go, 150)); setTimeout(go, 1400); }
    else setTimeout(go, 500);
  }

  /* ===================== MÓDULO 7 — RED DE COLABORACIÓN ===================== */
  const FORMATIVAS = ["Curso", "Capacitación", "Curso B-learning", "Taller", "Exposición"];
  const TIPO_COLOR = { "Asesoría Técnica": "var(--c-celeste)", "Colaboración interna": "var(--c-turquesa)", "Visita técnica": "var(--c-verde)", "Curso": "var(--c-morado)", "Capacitación": "var(--c-azul)", "Curso B-learning": "var(--c-morado)", "Taller": "var(--c-naranjo)", "Exposición": "var(--c-rosado)", "Otra colaboración": "var(--neutral)" };

  function m7() {
    return `<div class="page-head"><h1>Red de Colaboración UBPC</h1>
      <p>Asesorías, visitas técnicas, cursos y colaboraciones institucionales. Fechas en formato chileno.</p></div>
      <div id="m7-panel"></div>`;
  }
  function renderColabChart(el) {
    if (!el) return;
    const u = ui();
    const cols = S().all("colaboraciones");
    if (!cols.length) { el.innerHTML = ""; return; }
    const completadas = cols.filter(c => /completad/i.test(c.estado || "")).length;
    const formativos = cols.filter(c => FORMATIVAS.includes(c.tipo)).reduce((n, c) => n + (parseInt(c.nParticipantes) || 0), 0);
    const instituciones = new Set(cols.map(c => (c.institucion || "").trim()).filter(Boolean)).size;

    const cuenta = (campo) => {
      const m = {}; cols.forEach(c => { const k = c[campo] || "Sin dato"; m[k] = (m[k] || 0) + 1; });
      return Object.keys(m).map(k => ({ label: k, value: m[k] })).sort((a, b) => b.value - a.value);
    };
    const porTipo = cuenta("tipo"), porPilar = cuenta("pilar");
    const maxT = Math.max.apply(0, porTipo.map(i => i.value)) || 1;
    const maxP = Math.max.apply(0, porPilar.map(i => i.value)) || 1;
    const barList = (items, max, colorFn) => `<div class="bars">${items.map(i => `<div style="margin-bottom:.55rem">
      <div class="flex" style="justify-content:space-between;font-size:13px;font-weight:600"><span>${u.esc(i.label)}</span><span>${i.value}</span></div>
      <div style="background:var(--chart-track,#e9eff7);border-radius:6px;height:12px;overflow:hidden">
        <div style="width:${Math.round(i.value / max * 100)}%;height:100%;background:${colorFn ? colorFn(i.label) : "var(--celeste)"};border-radius:6px"></div></div></div>`).join("")}</div>`;

    const topTipo = porTipo[0], topPilar = porPilar[0];
    const lectura = `La UBPC mantiene <strong>${cols.length} colaboración(es)</strong> con ${instituciones} institución(es); ${completadas} completada(s).`;
    const accion = `Predomina <strong>${u.esc(topTipo.label)}</strong> (${topTipo.value})${topPilar ? ` y el pilar <strong>${u.esc(topPilar.label)}</strong>` : ""}. Equilibrar hacia los tipos y pilares con menor presencia para ampliar la red.`;

    el.innerHTML = `
      <div class="grid grid--kpi" style="margin-bottom:1rem">
        ${kpiMiniC("Colaboraciones", cols.length, "Registradas", "info", "🌐")}
        ${kpiMiniC("Instituciones", instituciones, "En la red", "ok", "🏥")}
        ${kpiMiniC("Completadas", completadas, "Cerradas con resultado", "ok", "✅")}
        ${kpiMiniC("Participantes formativos", formativos, "En actividades formativas", "info", "👥")}
      </div>
      <div class="grid grid--2" style="margin-bottom:1.1rem">
        <div class="card"><h3 class="card__title">Colaboraciones por tipo</h3>
          <p class="card__hint" style="margin:.1rem 0 .5rem">Naturaleza de la colaboración.</p>
          ${barList(porTipo, maxT, (l) => TIPO_COLOR[l] || "var(--celeste)")}</div>
        <div class="card"><h3 class="card__title">Colaboraciones por pilar estratégico</h3>
          <p class="card__hint" style="margin:.1rem 0 .5rem">Alineación con los pilares de la UBPC.</p>
          ${barList(porPilar, maxP)}
          <div class="nt-lectura"><span class="nt-lectura__ico">🧭</span>
            <div><div style="margin-bottom:.15rem">${lectura}</div><div style="color:var(--text-2)"><strong>Decisión sugerida:</strong> ${accion}</div></div></div>
        </div>
      </div>`;
  }
  function kpiMiniC(label, value, sub, kind, icon) {
    const u = ui();
    return `<div class="card kpi kpi--${kind || "info"}">
      <div class="kpi__top"><div class="kpi__label">${u.esc(label)}</div><div class="kpi__ico">${icon || ""}</div></div>
      <div class="kpi__value">${value}</div><div class="kpi__sub">${u.esc(sub || "")}</div></div>`;
  }
  function m7Bind() {
    colabPanel(document.getElementById("m7-panel"));
  }
  // Panel reutilizable de colaboraciones (gráfico + tabla). Se usa en el
  // módulo fusionado "Articulación y Respaldo Institucional".
  function colabPanel(box) {
    if (!box) return;
    box.innerHTML = `<div id="colab-chart"></div><div id="colab-body"></div>`;
    const draw = () => renderColabChart(document.getElementById("colab-chart"));
    draw();
    R().mount(document.getElementById("colab-body"), {
      afterChange: draw,
      collection: "colaboraciones", title: "Colaboración", icon: "🌐", withCode: true,
      hint: "Registro en tabla. Las observaciones se abren en un detalle desplegable. Código UBPC-COL-AAAA-000.",
      newLabel: "Nueva colaboración", wideForm: true,
      filters: [{ key: "tipo", label: "Tipo" }, { key: "estado", label: "Estado" }, { key: "rolUBPC", label: "Rol" }],
      emptyMsg: "Aún no hay colaboraciones registradas.",
      columns: [
        { key: "fecha", label: "Fecha", date: true },
        { key: "tipo", label: "Tipo", render: (r, u) => `<span style="display:inline-block;font-weight:700;color:#fff;background:${TIPO_COLOR[r.tipo] || "var(--neutral)"};padding:.15em .55em;border-radius:6px;font-size:12px">${u.esc(r.tipo || "—")}</span>` },
        { key: "institucion", label: "Institución / contacto", render: (r, u) => `${u.esc(r.institucion || "—")}${r.contacto ? `<div class="kpi__sub">${u.esc(r.contacto)}</div>` : ""}` },
        { key: "unidad", label: "Unidad beneficiaria" },
        { key: "rolUBPC", label: "Rol", render: (r, u) => `<span class="tag">${u.esc(r.rolUBPC || "—")}</span>` },
        { key: "pilar", label: "Pilar" },
        { key: "objetivo", label: "Objetivo" },
        { key: "estado", label: "Estado", badge: true },
        { key: "participantes", label: "Participantes", render: (r) => (r.nParticipantes != null && r.nParticipantes !== "") ? r.nParticipantes : "—" },
        { key: "resultado", label: "Resultado" }
      ],
      fields: (rec) => {
        const base = [
          { name: "fecha", label: "Fecha", type: "date", required: true },
          { name: "institucion", label: "Institución", required: true },
          { name: "contacto", label: "Contacto institucional" },
          { name: "unidad", label: "Unidad(es) solicitante(s) o beneficiaria(s)", type: "multi", options: CAT().unidades, placeholder: "+ Agregar unidad…" },
          { name: "objetivo", label: "Objetivo", full: true },
          { name: "tipo", label: "Tipo de colaboración", type: "select", options: CAT().tiposColaboracion },
          { name: "rolUBPC", label: "Rol de la UBPC", type: "select", options: CAT().rolUBPC },
          { name: "pilar", label: "Pilar estratégico", type: "select", options: CAT().pilares },
          { name: "influencia", label: "Nivel de influencia", type: "select", options: ["Local", "Institucional", "Regional", "Nacional"] },
          { name: "coordCapacitacion", label: "Coordinación con Capacitación", type: "select", options: ["No", "Sí"] },
          { name: "estado", label: "Estado", type: "select", options: ["Pendiente", "En curso", "Completado"] },
          { name: "resultado", label: "Resultado o aporte", type: "textarea", full: true },
          { name: "observaciones", label: "Observaciones", type: "textarea", full: true }
        ];
        // Solo para actividades formativas
        const formativas = [
          { name: "publicoObjetivo", label: "Público objetivo (formativas)", full: true },
          { name: "hayParticipantes", label: "¿Existen participantes?", type: "select", options: ["No", "Sí"] },
          { name: "nParticipantes", label: "N.º de participantes", type: "number" }
        ];
        return base.concat(formativas);
      },
      defaults: () => ({ estado: "Completado", fecha: ui().hoyISO(), rolUBPC: "Entregó apoyo", coordCapacitacion: "No" }),
      detail: (rec) => {
        const u = ui();
        const esForm = FORMATIVAS.includes(rec.tipo);
        u.modal({ title: "Colaboración · " + (rec.codigo || ""), wide: true,
          body: `<div class="dl">
            <div><span>Fecha</span><strong>${u.fechaCL(rec.fecha)}</strong></div>
            <div><span>Tipo</span><strong>${u.esc(rec.tipo || "—")}</strong></div>
            <div><span>Institución</span><strong>${u.esc(rec.institucion || "—")}</strong></div>
            <div><span>Contacto</span><strong>${u.esc(rec.contacto || "—")}</strong></div>
            <div><span>Unidad beneficiaria</span><strong>${u.esc(rec.unidad || "—")}</strong></div>
            <div><span>Rol de la UBPC</span><strong>${u.esc(rec.rolUBPC || "—")}</strong></div>
            <div><span>Pilar</span><strong>${u.esc(rec.pilar || "—")}</strong></div>
            <div><span>Nivel de influencia</span><strong>${u.esc(rec.influencia || "—")}</strong></div>
            <div><span>Coordinación con Capacitación</span><strong>${u.esc(rec.coordCapacitacion || "—")}</strong></div>
            ${esForm ? `<div><span>Público objetivo</span><strong>${u.esc(rec.publicoObjetivo || "—")}</strong></div>
              <div><span>Participantes</span><strong>${u.esc(rec.nParticipantes || "—")}</strong></div>` : ""}
          </div>
          <div><span class="muted" style="font-size:12px;font-weight:600">Objetivo</span><p class="narrativo">${u.esc(rec.objetivo || "—")}</p></div>
          <div><span class="muted" style="font-size:12px;font-weight:600">Resultado o aporte</span><p class="narrativo">${u.esc(rec.resultado || "—")}</p></div>
          <div><span class="muted" style="font-size:12px;font-weight:600">Observaciones</span><p class="narrativo">${u.esc(rec.observaciones || "—")}</p></div>
          ${U.components.resource.trazabilidad(rec)}`,
          footer: `<button class="btn btn--ghost" data-close>Cerrar</button>` });
      }
    });
  }

  Object.assign(U.coord.views, { m6, m7 });
  Object.assign(U.coord.binders, { m6: m6Bind, m7: m7Bind });
  U.coord.colabPanel = colabPanel;
  U.nt234Embed = nt234Embed;

  // Utilidad reutilizable por el Home: cumplimiento institucional NT 234 (último período por unidad)
  function institNT() {
    const meds = S().all("nt234");
    const unidades = [...new Set(meds.map(m => m.unidad).filter(Boolean))];
    const gs = unidades.map(un => {
      const recs = meds.filter(m => m.unidad === un).sort((a, b) => (a.periodo || "").localeCompare(b.periodo || ""));
      return globalNT(recs[recs.length - 1]);
    }).filter(v => v != null);
    if (!gs.length) return { pct: null, estado: estadoNT(null) };
    const pct = Math.round(gs.reduce((a, b) => a + b, 0) / gs.length);
    return { pct, estado: estadoNT(pct), unidades: gs.length };
  }
  /* ============================================================
     INFORME INSTITUCIONAL NT 234 · TRIMESTRAL COMPARATIVO Y ANUAL
     Usa solo los registros existentes (nt234 mensual por unidad y epiLPP).
     Promedio del período = promedio de las mediciones mensuales registradas.
     ============================================================ */
  const TRIM_MES = ["ene–mar", "abr–jun", "jul–sep", "oct–dic"];
  const MES3 = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const mesesDeTrim = k => { const m = String(k).match(/^(\d{4})-T([1-4])$/); if (!m) return []; const y = m[1], q = Number(m[2]); return [0, 1, 2].map(i => y + "-" + String((q - 1) * 3 + i + 1).padStart(2, "0")); };
  const trimDe = p => { const m = String(p || "").match(/^(\d{4})-(\d{2})/); return m ? m[1] + "-T" + (Math.floor((Number(m[2]) - 1) / 3) + 1) : null; };
  const trimPrev = k => { const m = String(k).match(/^(\d{4})-T([1-4])$/); if (!m) return null; const y = Number(m[1]), q = Number(m[2]); return q > 1 ? y + "-T" + (q - 1) : (y - 1) + "-T4"; };
  const trimLabel = k => { const m = String(k).match(/^(\d{4})-T([1-4])$/); return m ? `${m[2]}° trimestre ${m[1]} (${TRIM_MES[m[2] - 1]})` : k; };
  const trimCorto = k => { const m = String(k).match(/^(\d{4})-T([1-4])$/); return m ? `T${m[2]} ${m[1]}` : k; };
  const mesesDeAnio = y => Array.from({ length: 12 }, (_, i) => y + "-" + String(i + 1).padStart(2, "0"));
  function opcionesPeriodoNT() {
    const ps = periodosInforme().filter(p => /^\d{4}-\d{2}/.test(p));
    return { trim: [...new Set(ps.map(trimDe))].sort(), anual: [...new Set(ps.map(p => p.slice(0, 4)))].sort() };
  }
  const avg = l => { const v = l.filter(x => x != null); return v.length ? round1(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  // Cumplimiento NT 234 en un conjunto de meses: institucional y por unidad.
  function cumplRango(meses) {
    const set = new Set(meses);
    const meds = S().all("nt234").filter(m => set.has(String(m.periodo || "").slice(0, 7)));
    const porU = {};
    const sinG = {};
    meds.forEach(m => { const g = globalNT(m); const k = m.unidad || "—"; const pm = String(m.periodo).slice(0, 7); (porU[k] = porU[k] || { mes: {}, a8: [], sinG: {} }); if (g != null) porU[k].mes[pm] = g; else { porU[k].sinG[pm] = true; (sinG[pm] = sinG[pm] || []).push(k); } const a = auditoria8NT(m); if (a != null) porU[k].a8.push(a); });
    const unidades = Object.keys(porU).sort();
    const uni = {}; unidades.forEach(k => { uni[k] = { prom: avg(Object.values(porU[k].mes)), mes: porU[k].mes, sinG: porU[k].sinG, a8: avg(porU[k].a8) }; });
    const mesInst = {}; meses.forEach(p => { mesInst[p] = avg(meds.filter(m => String(m.periodo).slice(0, 7) === p).map(globalNT)); });
    const regMes = {}; meds.forEach(m => { const pm = String(m.periodo).slice(0, 7); regMes[pm] = (regMes[pm] || 0) + 1; });
    return { n: meds.length, unidades, uni, prom: avg(meds.map(globalNT)), a8: avg(meds.map(auditoria8NT)), mesInst, sinG, regMes };
  }
  // Epidemiología LPP sumando los conteos de los meses del rango.
  function epiRango(meses, unidad) {
    const set = new Set(meses);
    const recs = S().all("epiLPP").filter(r => set.has(String(r.periodo || "").slice(0, 7)) && (!unidad || r.unidad === unidad) && (!U.lppEpi || !U.lppEpi.esValidado || U.lppEpi.esValidado(r)));
    const t = recs.reduce((a, r) => { const c = epiCalc(r); a.ev += c.evaluados || 0; a.sin += c.sinLPP || 0; a.intra += c.lppIntra || 0; a.con += c.conLPP || 0; return a; }, { ev: 0, sin: 0, intra: 0, con: 0 });
    const inc = t.sin > 0 ? t.intra / t.sin * 100 : null;
    return { n: recs.length, ev: t.ev, intra: t.intra, inc, prev: t.ev > 0 ? t.con / t.ev * 100 : null, libres: inc != null ? 100 - inc : null, unidades: [...new Set(recs.map(r => r.unidad).filter(Boolean))].sort() };
  }
  const fp = v => v == null ? "—" : String(round1(v)).replace(".", ",") + "%";
  // Variación en puntos; mejor = "up" o "down" según el sentido del indicador.
  function varPts(a, b, menorEsMejor) {
    if (a == null || b == null) return `<span class="nt-inf__var nt-inf__var--eq">—</span>`;
    const d = round1(a - b); const bueno = menorEsMejor ? d < 0 : d > 0;
    const cls = d === 0 ? "eq" : bueno ? "up" : "down";
    return `<span class="nt-inf__var nt-inf__var--${cls}">${d > 0 ? "▲ +" : d < 0 ? "▼ " : "= "}${String(d).replace(".", ",")} pts</span>`;
  }
  const estChip = v => { const e = estadoNT(v); return `<span class="nt-inf__est nt-inf__est--${e.k}">● ${ui().esc(e.label)}</span>`; };
  // Gráfico de barras mensual del cumplimiento institucional con línea de meta.
  function graficoAnual(mesInst, meses, meta) {
    const W = 620, H = 150, pl = 30, pb = 20, pt = 14, cw = (W - pl - 8) / 12;
    const y = v => pt + (H - pt - pb) * (1 - Math.max(0, Math.min(100, v)) / 100);
    const bars = meses.map((p, i) => { const v = mesInst[p]; const x = pl + i * cw + cw * .18, w = cw * .64;
      const lab = `<text x="${x + w / 2}" y="${H - 6}" font-size="9" text-anchor="middle" fill="#5a6b84">${MES3[i]}</text>`;
      if (v == null) return lab + `<text x="${x + w / 2}" y="${y(0) - 3}" font-size="8" text-anchor="middle" fill="#a3afbe">s/d</text>`;
      const c = estadoNT(v).k === "verde" ? "#1f9d57" : estadoNT(v).k === "amarillo" ? "#e0912f" : "#c62f3b";
      return lab + `<rect x="${x}" y="${y(v)}" width="${w}" height="${y(0) - y(v)}" rx="2" fill="${c}"/><text x="${x + w / 2}" y="${y(v) - 3}" font-size="8.5" font-weight="700" text-anchor="middle" fill="#17263d">${String(v).replace(".", ",")}</text>`; }).join("");
    const grid = [0, 50, 100].map(g => `<line x1="${pl}" x2="${W - 8}" y1="${y(g)}" y2="${y(g)}" stroke="#e2e9f0"/><text x="${pl - 4}" y="${y(g) + 3}" font-size="8" text-anchor="end" fill="#8a97a8">${g}%</text>`).join("");
    const ml = `<line x1="${pl}" x2="${W - 8}" y1="${y(meta)}" y2="${y(meta)}" stroke="#0f8f83" stroke-dasharray="4 3" stroke-width="1.3"/><text x="${W - 10}" y="${y(meta) - 3}" font-size="8.5" text-anchor="end" fill="#0f8f83" font-weight="700">Meta ${meta}%</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:640px;display:block;margin:4px auto 2px">${grid}${bars}${ml}</svg>`;
  }
  function cabeceraNT(titulo, perTxt) {
    const u = ui(); const resolucion = S().getConfig("nt234.resolucion", "");
    return `<div class="nt-inf__franja"></div><div class="nt-inf__head"><img class="nt-inf__logo" src="${ntLogo()}" alt="HUAP">
      <div class="nt-inf__ttl">${u.esc(titulo)}</div>
      <div class="nt-inf__sub">Unidad de Buenas Prácticas Clínicas – UBPC · Hospital de Urgencia Asistencia Pública</div>
      <div class="nt-inf__meta">${perTxt} · Emisión ${u.fechaCL(new Date())}${resolucion ? " · Resolución " + u.esc(resolucion) : ""}</div></div>`;
  }
  function cierreNT(obsKey, ph) {
    const u = ui(); const obs = S().getConfig(obsKey, "");
    const responsable = S().getConfig("nt234.responsable", "") || (U.auth.current() ? U.auth.current().nombre : "________________________");
    return `<div class="nt-inf__cierre"><div class="nt-inf__obs">
        <div class="nt-inf__obs-t">Análisis y observaciones <span class="no-print" style="font-weight:400;color:#8a94a6;font-size:.78rem">(escribe directamente aquí)</span></div>
        <div class="nt-inf__obs-box" id="nt-obs" data-obs-key="${u.esc(obsKey)}" contenteditable="true" data-ph="${u.esc(ph)}">${obs ? u.esc(obs).replace(/\n/g, "<br>") : ""}</div></div>
      <div class="nt-inf__firmas">
        <div class="nt-inf__firma"><div class="nt-inf__line"></div><div class="nt-inf__name">${u.esc(responsable)}</div><div class="nt-inf__role">Coordinador/a UBPC<br>Responsable de la estrategia NT 234</div></div>
        <div class="nt-inf__firma"><div class="nt-inf__line"></div><div class="nt-inf__name">Subdirección de Gestión del Cuidado</div><div class="nt-inf__role">Firma y timbre</div></div>
      </div></div>`;
  }
  const secH = (t, per) => `<div class="nt-inf__epi-h"><span class="nt-inf__epi-t">${t}</span>${per ? `<span class="nt-inf__epi-per">${per}</span>` : ""}</div>`;

  function informeTrimestralInner(k) {
    const u = ui(); const meta = meta234();
    const kp = trimPrev(k); const mA = mesesDeTrim(k), mP = mesesDeTrim(kp);
    const A = cumplRango(mA), P = cumplRango(mP);
    const eA = epiRango(mA), eP = epiRango(mP);
    if (!A.n && !eA.n) return null;
    const enMeta = A.unidades.filter(x => A.uni[x].prom != null && A.uni[x].prom >= meta).length;
    const kpis = `<div class="nt-inf__kpis">
        <div class="nt-inf__kpi ${A.prom == null ? "" : A.prom >= meta ? "is-ok" : "is-danger"}"><span class="nt-inf__k-lab">Global NT 234 · ${trimCorto(k)}</span><span class="nt-inf__k-val">${fp(A.prom)}</span><span class="nt-inf__k-sub">promedio del trimestre · meta ${meta}%</span></div>
        <div class="nt-inf__kpi"><span class="nt-inf__k-lab">Trimestre anterior · ${trimCorto(kp)}</span><span class="nt-inf__k-val">${fp(P.prom)}</span><span class="nt-inf__k-sub">${P.n ? "promedio del trimestre" : "sin registros"}</span></div>
        <div class="nt-inf__kpi"><span class="nt-inf__k-lab">Variación</span><span class="nt-inf__k-val" style="font-size:1.05rem">${varPts(A.prom, P.prom)}</span><span class="nt-inf__k-sub">respecto del trimestre anterior</span></div>
        <div class="nt-inf__kpi ${A.unidades.length && enMeta === A.unidades.length ? "is-ok" : "is-warn"}"><span class="nt-inf__k-lab">Unidades en meta</span><span class="nt-inf__k-val">${enMeta}/${A.unidades.length}</span><span class="nt-inf__k-sub">promedio ≥ ${meta}%</span></div></div>`;
    const unidades = [...new Set(A.unidades.concat(P.unidades))].sort();
    const mesNom = m => MESES6[Number(m.slice(5)) - 1];
    const hoyM = new Date().toISOString().slice(0, 7);
    const avisos = [];
    mA.forEach(m => {
      if (A.sinG[m] && A.sinG[m].length) avisos.push(`<strong>${mesNom(m)}</strong>: ${A.sinG[m].length} registro(s) sin el dato <em>“2 medidas de prevención EJECUTADAS”</em> (Indicador Global) — ${A.sinG[m].map(u.esc).join(", ")}.`);
      else if (!A.regMes[m] && m < hoyM && A.n) avisos.push(`<strong>${mesNom(m)}</strong>: no hay registros guardados con período ${mesNom(m)} ${m.slice(0, 4)} en Seguimiento NT 234.`);
    });
    const aviso = avisos.length ? `<div class="no-print" style="text-align:left;max-width:640px;margin:8px auto;padding:8px 11px;border:1px solid #f0dcb4;background:#fbf1de;border-radius:9px;font-size:.8rem;color:#5b4210">⚠️ <strong>Meses sin dato en el informe</strong> (este aviso no se imprime):<ul style="margin:4px 0 4px 18px;padding:0">${avisos.map(x => `<li>${x}</li>`).join("")}</ul>Regístralos o complétalos (botón Editar) en <a href="#/coord/m1?tab=nt234&sub=seguimiento">Seguimiento NT 234</a> y el informe se actualiza solo.</div>` : "";
    const filas = unidades.map(x => { const a = A.uni[x] || { mes: {} }, p = P.uni[x] || {};
      return `<tr><td class="l"><strong>${u.esc(x)}</strong></td>${mA.map(m => `<td>${a.mes[m] == null && a.sinG && a.sinG[m] ? `<span title="Registro sin dato de 2 medidas ejecutadas" style="color:#c62f3b">s/d*</span>` : fp(a.mes[m])}</td>`).join("")}
        <td class="glo"><strong>${fp(a.prom)}</strong></td><td>${fp(p.prom)}</td><td class="nw">${varPts(a.prom, p.prom)}</td><td class="nw">${estChip(a.prom)}</td></tr>`; }).join("");
    const tabla = A.n || P.n ? `${secH("Cumplimiento por unidad", u.esc(trimCorto(k)) + " vs " + u.esc(trimCorto(kp)))}
      <table class="nt-inf__tbl"><colgroup><col style="width:19%"><col><col><col><col style="width:12%"><col style="width:11%"><col style="width:12%"><col style="width:15%"></colgroup>
        <thead><tr><th class="l">Unidad</th>${mA.map(m => `<th>${MES3[Number(m.slice(5)) - 1]}</th>`).join("")}<th class="glo">Prom.<small>${trimCorto(k)}</small></th><th>Prom.<small>${trimCorto(kp)}</small></th><th>Variación</th><th>Estado</th></tr></thead>
        <tbody>${filas}<tr><td class="l"><strong>Institucional</strong></td>${mA.map(m => `<td><strong>${fp(A.mesInst[m])}</strong></td>`).join("")}<td class="glo"><strong>${fp(A.prom)}</strong></td><td><strong>${fp(P.prom)}</strong></td><td class="nw">${varPts(A.prom, P.prom)}</td><td class="nw">${estChip(A.prom)}</td></tr></tbody></table>
      <p class="nt-inf__nota">Indicador Global NT 234 = cumplimiento de las 2 medidas de prevención ejecutadas. Promedio del trimestre = promedio de los meses registrados.${mA.some(m => A.sinG[m]) ? " <span style=\"color:#c62f3b\">s/d*</span> = mes registrado sin el dato de 2 medidas ejecutadas." : ""}${A.a8 != null ? ` Auditoría local de 8 medidas (complementaria) en el trimestre: <strong>${fp(A.a8)}</strong>.` : ""}</p>` : `<p class="nt-inf__meta">Sin cumplimiento por unidad registrado en el trimestre.</p>`;
    let epi = "";
    if (eA.n || eP.n) {
      const fila = (l, a, b, menor) => `<tr><td class="l"><strong>${l}</strong></td><td>${fp(b)}</td><td><strong>${fp(a)}</strong></td><td class="nw">${varPts(a, b, menor)}</td></tr>`;
      const unis = [...new Set(eA.unidades.concat(eP.unidades))];
      const fu = unis.map(x => { const a = epiRango(mA, x), b = epiRango(mP, x); return `<tr><td class="l"><strong>${u.esc(x)}</strong></td><td>${a.n ? a.ev : "—"}</td><td>${a.n ? a.intra : "—"}</td><td>${fp(b.inc)}</td><td><strong>${fp(a.inc)}</strong></td><td class="nw">${varPts(a.inc, b.inc, true)}</td></tr>`; }).join("");
      epi = `<div class="nt-inf__blk">${secH("Epidemiología de LPP", u.esc(trimCorto(k)) + " vs " + u.esc(trimCorto(kp)))}
        <table class="nt-inf__tbl"><colgroup><col style="width:40%"><col><col><col></colgroup><thead><tr><th class="l">Indicador</th><th>${trimCorto(kp)}</th><th class="glo">${trimCorto(k)}</th><th>Variación</th></tr></thead>
          <tbody>${fila("Incidencia intrahospitalaria", eA.inc, eP.inc, true)}${fila("Prevalencia", eA.prev, eP.prev, true)}${fila("Pacientes libres de LPP intra", eA.libres, eP.libres, false)}</tbody></table>
        ${fu ? `<table class="nt-inf__tbl"><colgroup><col style="width:26%"><col><col><col><col><col></colgroup><thead><tr><th class="l">Unidad</th><th>Evaluados<small>${trimCorto(k)}</small></th><th>LPP intra<small>${trimCorto(k)}</small></th><th>Incidencia<small>${trimCorto(kp)}</small></th><th class="glo">Incidencia<small>${trimCorto(k)}</small></th><th>Variación</th></tr></thead><tbody>${fu}</tbody></table>` : ""}
        <p class="nt-inf__nota">Se suman los conteos de los meses del trimestre. En incidencia y prevalencia, bajar es mejorar (▼ en verde).</p></div>`;
    }
    return `<div class="nt-inf">${cabeceraNT("Informe Comparativo Trimestral · Norma Técnica 234", `<strong>${u.esc(trimLabel(k))}</strong> comparado con ${u.esc(trimLabel(kp))}`)}
      ${kpis}${aviso}${tabla}${epi}${cierreNT("nt234.obs.trim." + k, "Análisis del trimestre: logros, unidades que requieren intervención y acciones comprometidas…")}</div>`;
  }

  function informeAnualInner(y) {
    const u = ui(); const meta = meta234(); y = String(y);
    const mA = mesesDeAnio(y), mP = mesesDeAnio(String(Number(y) - 1));
    const A = cumplRango(mA), P = cumplRango(mP);
    const eA = epiRango(mA), eP = epiRango(mP);
    if (!A.n && !eA.n) return null;
    const qs = [1, 2, 3, 4].map(q => y + "-T" + q);
    const Q = qs.map(q => cumplRango(mesesDeTrim(q)));
    const mesesReg = mA.filter(m => A.mesInst[m] != null).length;
    const mesesMeta = mA.filter(m => A.mesInst[m] != null && A.mesInst[m] >= meta).length;
    const enMeta = A.unidades.filter(x => A.uni[x].prom != null && A.uni[x].prom >= meta).length;
    const kpis = `<div class="nt-inf__kpis">
        <div class="nt-inf__kpi ${A.prom == null ? "" : A.prom >= meta ? "is-ok" : "is-danger"}"><span class="nt-inf__k-lab">Global NT 234 · ${y}</span><span class="nt-inf__k-val">${fp(A.prom)}</span><span class="nt-inf__k-sub">promedio anual · meta ${meta}%</span></div>
        <div class="nt-inf__kpi"><span class="nt-inf__k-lab">Año anterior · ${Number(y) - 1}</span><span class="nt-inf__k-val">${P.n ? fp(P.prom) : "—"}</span><span class="nt-inf__k-sub">${P.n ? varPts(A.prom, P.prom) : "sin registros"}</span></div>
        <div class="nt-inf__kpi ${mesesReg && mesesMeta === mesesReg ? "is-ok" : "is-warn"}"><span class="nt-inf__k-lab">Meses en meta</span><span class="nt-inf__k-val">${mesesMeta}/${mesesReg}</span><span class="nt-inf__k-sub">de los meses con registro</span></div>
        <div class="nt-inf__kpi ${A.unidades.length && enMeta === A.unidades.length ? "is-ok" : "is-warn"}"><span class="nt-inf__k-lab">Unidades en meta</span><span class="nt-inf__k-val">${enMeta}/${A.unidades.length}</span><span class="nt-inf__k-sub">promedio anual ≥ ${meta}%</span></div></div>`;
    const graf = A.n ? `${secH("Evolución mensual del cumplimiento institucional", y)}${graficoAnual(A.mesInst, mA, meta)}` : "";
    const filas = A.unidades.map(x => { const a = A.uni[x]; const reg = Object.keys(a.mes).length, ok = Object.values(a.mes).filter(v => v >= meta).length;
      return `<tr><td class="l"><strong>${u.esc(x)}</strong></td>${Q.map(q => `<td>${fp((q.uni[x] || {}).prom)}</td>`).join("")}<td class="glo"><strong>${fp(a.prom)}</strong></td><td>${ok}/${reg}</td><td class="nw">${estChip(a.prom)}</td></tr>`; }).join("");
    const tabla = A.n ? `${secH("Cumplimiento anual por unidad", y)}
      <table class="nt-inf__tbl"><colgroup><col style="width:21%"><col><col><col><col><col style="width:12%"><col style="width:10%"><col style="width:16%"></colgroup>
        <thead><tr><th class="l">Unidad</th>${qs.map(q => `<th>${trimCorto(q).split(" ")[0]}<small>${TRIM_MES[q.slice(-1) - 1]}</small></th>`).join("")}<th class="glo">Anual</th><th>Meses en meta</th><th>Estado anual</th></tr></thead>
        <tbody>${filas}<tr><td class="l"><strong>Institucional</strong></td>${Q.map(q => `<td><strong>${fp(q.prom)}</strong></td>`).join("")}<td class="glo"><strong>${fp(A.prom)}</strong></td><td><strong>${mesesMeta}/${mesesReg}</strong></td><td class="nw">${estChip(A.prom)}</td></tr></tbody></table>
      <p class="nt-inf__nota">Promedios de los meses registrados en cada trimestre y en el año.${A.a8 != null ? ` Auditoría local de 8 medidas (complementaria), promedio anual: <strong>${fp(A.a8)}</strong>.` : ""}</p>` : "";
    let epi = "";
    if (eA.n) {
      const EQ = qs.map(q => epiRango(mesesDeTrim(q)));
      const fila = (l, key) => `<tr><td class="l"><strong>${l}</strong></td>${EQ.map(e => `<td>${e.n ? fp(e[key]) : "—"}</td>`).join("")}<td class="glo"><strong>${fp(eA[key])}</strong></td>${eP.n ? `<td>${fp(eP[key])}</td>` : ""}</tr>`;
      const fu = eA.unidades.map(x => { const a = epiRango(mA, x); return `<tr><td class="l"><strong>${u.esc(x)}</strong></td><td>${a.ev}</td><td>${a.intra}</td><td><strong>${fp(a.inc)}</strong></td><td>${fp(a.prev)}</td><td>${fp(a.libres)}</td></tr>`; }).join("");
      epi = `<div class="nt-inf__blk">${secH("Epidemiología de LPP", y)}
        <table class="nt-inf__tbl"><colgroup><col style="width:30%"><col><col><col><col><col>${eP.n ? "<col>" : ""}</colgroup><thead><tr><th class="l">Indicador</th>${qs.map(q => `<th>${trimCorto(q).split(" ")[0]}</th>`).join("")}<th class="glo">Año ${y}</th>${eP.n ? `<th>Año ${Number(y) - 1}</th>` : ""}</tr></thead>
          <tbody>${fila("Incidencia intrahospitalaria", "inc")}${fila("Prevalencia", "prev")}${fila("Pacientes libres de LPP intra", "libres")}</tbody></table>
        <table class="nt-inf__tbl"><colgroup><col style="width:28%"><col><col><col><col><col></colgroup><thead><tr><th class="l">Unidad</th><th>Evaluados</th><th>LPP intrahosp.</th><th class="glo">Incidencia</th><th>Prevalencia</th><th>% libres</th></tr></thead><tbody>${fu}</tbody></table>
        <p class="nt-inf__nota">Se suman los conteos mensuales del período (un mismo paciente puede contarse en meses distintos).</p></div>`;
    }
    return `<div class="nt-inf">${cabeceraNT("Informe Anual de Cumplimiento · Norma Técnica 234", `Año <strong>${u.esc(y)}</strong>`)}
      ${kpis}${graf}${tabla}${epi}${cierreNT("nt234.obs.anual." + y, "Balance del año: cumplimiento logrado, unidades críticas, resultados de LPP y desafíos para el próximo año…")}</div>`;
  }

  U.ntInforme = { trimestral: informeTrimestralInner, anual: informeAnualInner, opciones: opcionesPeriodoNT, trimLabel, inner: informeInner, periodos: periodosInforme, editDatos: editDatos234, css: NT_INF_CSS, periodoLabel: p => periodoNT(p) };
  U.ntUtil = { globalNT, estadoNT, periodosNT, institNT, NT_IND, meta234, auditoria8NT, epiMes, epiAnalisis, epiMeta, EPI_IND, epiAnalisisHTML, epiMetasForm };
})();
