/* ============================================================
   MÓDULO 4 — PROGRAMA DE FORTALECIMIENTO (Fase 4)
   Actividades y capacitación · EVI (edición) · Reconocimientos
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui, CAT = () => U.data.CAT, R = () => U.components.resource;

  const TABS = [
    { key: "capacitacion", label: "Capacitación (BPSO · NT 234)" },
    { key: "masacritica", label: "Meta de Masa Crítica" },
    { key: "evi", label: "EVI · Evidencia que transforma" },
    { key: "reconocimientos", label: "Reconocimientos" }
  ];
  const TIPO_EVIDENCIA = ["Revisión sistemática", "Metaanálisis", "Ensayo clínico", "Guía de práctica clínica",
    "Estudio observacional", "Consenso de expertos", "Otro"];

  // Capacitación BPSO y NT 234 viven en una sola pestaña con selector (los enlaces antiguos siguen funcionando).
  const CAP_ALIAS = { capacitacion: 1, capbpso: 1, capnt234: 1, actividades: 1, entrenamiento: 1 };
  let capSub = "bpso";
  function m4(params) {
    let tab = (params && params.tab) || "capacitacion";
    if (CAP_ALIAS[tab]) tab = "capacitacion";
    return `<div class="page-head"><h1>Programa de Fortalecimiento BP</h1>
      <p>Capacitación y entrenamiento BPSO, capacitación NT 234, masa crítica, evidencia que transforma (EVI) y reconocimientos.</p></div>
      ${R().tabsBar("coord", "m4", TABS, tab)}<div id="m4-body"></div>`;
  }
  function m4Bind(main, params) {
    const tab = (params && params.tab) || "capacitacion";
    const box = document.getElementById("m4-body");
    if (tab === "capnt234") capSub = "nt234"; else if (tab === "capbpso" || tab === "entrenamiento") capSub = "bpso";
    if (CAP_ALIAS[tab] || !{ masacritica: 1, evi: 1, reconocimientos: 1 }[tab]) return capacitacionTab(box);
    ({ masacritica: masaCritica, evi, reconocimientos }[tab])(box);
  }
  function capacitacionTab(box) {
    box.innerHTML = `<div class="tabs no-print" style="margin-bottom:1rem">
        <a class="tab ${capSub === "bpso" ? "active" : ""}" style="--tab-c:#0f8f83" href="#" data-capsub="bpso"><span class="tab__dot"></span>Capacitación y entrenamiento BPSO</a>
        <a class="tab ${capSub === "nt234" ? "active" : ""}" style="--tab-c:#e0912f" href="#" data-capsub="nt234"><span class="tab__dot"></span>Capacitación NT 234</a>
      </div><div id="cap-sub-body"></div>`;
    box.querySelectorAll("[data-capsub]").forEach(a => a.onclick = ev => { ev.preventDefault(); capSub = a.dataset.capsub; capacitacionTab(box); });
    const inner = box.querySelector("#cap-sub-body");
    if (capSub === "nt234") actividades(inner, "NT 234"); else capEntBPSO(inner);
  }

  /* ---------- Meta de Masa Crítica (dotación por estamento → a capacitar por año) ---------- */
  function mcPcts() {
    return {
      a1: Number(S().getConfig("masacritica.a1", 6)) || 6,
      a2: Number(S().getConfig("masacritica.a2", 12)) || 12,
      a3: Number(S().getConfig("masacritica.a3", 15)) || 15
    };
  }
  function kpiMC(label, value, kind, sub) {
    const u = ui();
    return `<div class="card kpi kpi--${kind}"><div class="kpi__label">${u.esc(label)}</div><div class="kpi__value">${value}</div><div class="kpi__sub">${u.esc(sub)}</div></div>`;
  }
  // Dotación de un estamento en el año n (móvil por año). Compatibilidad: registros
  // antiguos con dotación única se usan como valor para los tres años.
  function dotOf(r, n) {
    const v = r["dot" + n];
    if (v !== undefined && v !== null && v !== "") return Number(v) || 0;
    return Number(r.dotacion) || 0;
  }
  function masaCritica(box) {
    const u = ui();
    const ceilp = (n, pct) => Math.ceil((Number(n) || 0) * pct / 100);
    const render = () => {
      const p = mcPcts();
      const recs = S().all("masaCritica").sort((a, b) => (a.estamento || "").localeCompare(b.estamento || ""));
      // Conexión con la Red Champion (Programa RNAO): Champions activos por estamento
      const norm = s => String(s || "").trim().toLowerCase();
      const champActivos = S().all("redChampion").filter(c => c.estado !== "Inactivo");
      const champMap = {};
      champActivos.forEach(c => { const k = norm(c.estamento); if (k) champMap[k] = (champMap[k] || 0) + 1; });
      const totalChamp = champActivos.length;
      // Totales por año (dotación y meta a capacitar)
      const totDot = { a1: 0, a2: 0, a3: 0 }, totMeta = { a1: 0, a2: 0, a3: 0 };
      recs.forEach(r => {
        totDot.a1 += dotOf(r, 1); totDot.a2 += dotOf(r, 2); totDot.a3 += dotOf(r, 3);
        totMeta.a1 += ceilp(dotOf(r, 1), p.a1); totMeta.a2 += ceilp(dotOf(r, 2), p.a2); totMeta.a3 += ceilp(dotOf(r, 3), p.a3);
      });
      const gapGlobal = Math.max(0, totMeta.a3 - totalChamp);
      const avanceGlobal = totMeta.a3 > 0 ? Math.round(totalChamp / totMeta.a3 * 100) : 0;
      // Celda de año: dotación → meta acumulada, y cuántos faltan (Champions vs meta)
      const yearCell = (dot, meta, champ) => {
        const falta = Math.max(0, meta - champ);
        const done = meta > 0 && champ >= meta;
        const sub = meta <= 0 ? "" : (done ? `<div style="font-size:11px;color:var(--verde);font-weight:700">✓ cumplido</div>`
          : `<div style="font-size:11px;color:var(--naranjo);font-weight:700">faltan ${falta}</div>`);
        return `<div>${dot} <span style="opacity:.45">→</span> <strong>${meta}</strong></div>${sub}`;
      };
      const rows = recs.map(r => {
        const d1 = dotOf(r, 1), d2 = dotOf(r, 2), d3 = dotOf(r, 3);
        const m1 = ceilp(d1, p.a1), m2 = ceilp(d2, p.a2), m3 = ceilp(d3, p.a3);
        const champ = champMap[norm(r.estamento)] || 0;
        return `<tr>
          <td><strong>${u.esc(r.estamento || "—")}</strong></td>
          <td class="num">${yearCell(d1, m1, champ)}</td>
          <td class="num">${yearCell(d2, m2, champ)}</td>
          <td class="num">${yearCell(d3, m3, champ)}</td>
          <td class="num">${champ}</td>
          <td class="nowrap"><button class="btn btn--ghost btn--sm" data-mcedit="${r.id}">Editar</button> <button class="btn btn--ghost btn--sm" data-mcdel="${r.id}">Eliminar</button></td></tr>`;
      }).join("");
      box.innerHTML = `
        <div class="card" style="border-left:4px solid var(--morado);margin-bottom:1rem">
          <h3 class="card__title" style="margin:.1rem 0 .35rem">🎯 Meta de Masa Crítica (Personal)</h3>
          <p class="card__hint" style="margin:0 0 .2rem">Objetivos de desarrollo de Champions según las OO.TT RNAO / BPSO. Ingresas la <strong>dotación (N° de funcionarios) de cada año</strong> por estamento — puede ser <strong>más o menos cada año</strong>; el porcentaje ya está definido. El portal calcula la <strong>meta acumulada</strong> (Año 1 = ${p.a1}%, Año 2 = ${p.a2}%, Año 3 = ${p.a3}%, masa crítica mínima) y cuántos <strong>faltan</strong>, comparando con los Champions activos de la <a href="#/coord/m3?tab=champion">Red Champion</a>.</p>
          <div style="display:flex;gap:.9rem;flex-wrap:wrap;align-items:center;margin-top:.6rem">
            <span style="font-size:12px;font-weight:700;color:var(--text-2)">Meta % por año:</span>
            ${[1, 2, 3].map(n => `<label style="display:inline-flex;align-items:center;gap:.35rem;font-size:12.5px;color:var(--text-muted)">Año ${n} <input class="input" type="number" min="0" max="100" step="0.5" data-mcpct="a${n}" value="${p["a" + n]}" style="max-width:66px;padding:.28rem .45rem"></label>`).join("")}
            <span class="kpi__sub" style="opacity:.8">Ajústalos solo si cambian tus orientaciones técnicas.</span>
          </div>
        </div>
        <div class="grid grid--kpi" style="margin-bottom:1rem">
          ${(() => { const done = totMeta.a1 > 0 && totalChamp >= totMeta.a1, pct = totMeta.a1 > 0 ? Math.round(totalChamp / totMeta.a1 * 100) : 0;
            return kpiMC("Año 1 (capacitados / meta)", totalChamp + " / " + totMeta.a1, done ? "ok" : "info", p.a1 + "% de la dotación · " + pct + "% cumplido"); })()}
          ${(() => { const done = totMeta.a2 > 0 && totalChamp >= totMeta.a2, pct = totMeta.a2 > 0 ? Math.round(totalChamp / totMeta.a2 * 100) : 0;
            return kpiMC("Año 2 (capacitados / meta)", totalChamp + " / " + totMeta.a2, done ? "ok" : "warn", p.a2 + "% acumulado · " + pct + "% cumplido"); })()}
          ${kpiMC("Masa crítica TOTAL · Año 3", totalChamp + " / " + totMeta.a3, avanceGlobal >= 100 ? "ok" : "warn", p.a3 + "% acumulado · meta final")}
          ${kpiMC("Avance total", avanceGlobal + "%", avanceGlobal >= 100 ? "ok" : avanceGlobal >= 50 ? "warn" : "danger", gapGlobal > 0 ? "faltan " + gapGlobal + " para la masa crítica" : "masa crítica cumplida 🎉")}
        </div>
        <div class="section__head"><div><h3 class="section__title" style="margin:0">Capacitación por estamento</h3>
          <p class="section__hint">Cada año muestra <strong>dotación → meta acumulada</strong> y cuántos <strong>faltan</strong> por capacitar.</p></div>
          <button class="btn btn--primary btn--sm" id="mc-new">+ Agregar estamento</button></div>
        ${recs.length ? `<div class="table-wrap"><table class="tbl mc-tbl"><thead><tr>
          <th>Estamento</th><th class="num">Año 1 (${p.a1}%)</th><th class="num">Año 2 (${p.a2}%)</th><th class="num">Año 3 (${p.a3}%)</th><th class="num">Capacitados</th><th>Acciones</th></tr></thead>
          <tbody>${rows}
            <tr style="background:rgba(15,143,131,.09);font-weight:700"><td>TOTAL</td><td class="num">${yearCell(totDot.a1, totMeta.a1, totalChamp)}</td><td class="num">${yearCell(totDot.a2, totMeta.a2, totalChamp)}</td><td class="num">${yearCell(totDot.a3, totMeta.a3, totalChamp)}</td><td class="num">${totalChamp}</td><td></td></tr>
          </tbody></table></div>`
          : u.empty("Aún no hay estamentos cargados.", "Agrega la dotación de enfermeros, TENS, auxiliares, etc.", "👥")}`;

      box.querySelectorAll("[data-mcpct]").forEach(inp => inp.onchange = () => {
        const v = Math.max(0, Math.min(100, Number(inp.value) || 0));
        S().setConfig("masacritica." + inp.dataset.mcpct, v); render();
      });
      document.getElementById("mc-new").onclick = () => mcForm(null, render);
      box.querySelectorAll("[data-mcedit]").forEach(b => b.onclick = () => mcForm(S().get("masaCritica", b.dataset.mcedit), render));
      box.querySelectorAll("[data-mcdel]").forEach(b => b.onclick = () => u.confirmDelete("¿Eliminar este estamento?", () => { S().remove("masaCritica", b.dataset.mcdel); render(); }));
    };
    render();
  }
  function mcForm(rec, done) {
    const u = ui();
    rec = rec || {};
    u.modal({
      title: rec.id ? "Editar estamento" : "Agregar estamento",
      body: `<datalist id="mc-est"><option>Enfermería</option><option>TENS</option><option>Auxiliar de servicio</option><option>Médico</option><option>Kinesiología</option><option>Matrona</option></datalist>`
        + `<p class="card__hint" style="margin:0 0 .5rem">Ingresa la <strong>dotación (N° de funcionarios)</strong> de cada año. Puede ser distinta cada año; si un año es igual al anterior, déjalo en blanco.</p>`
        + u.formHTML([
          { name: "estamento", label: "Estamento", required: true, full: true, value: rec.estamento || "", attrs: 'list="mc-est"', placeholder: "Ej: Enfermería, TENS, Auxiliar de servicio…" },
          { name: "dot1", label: "Dotación Año 1", type: "number", required: true, value: rec.dot1 != null ? rec.dot1 : (rec.dotacion != null ? rec.dotacion : ""), hint: "N° de funcionarios del estamento el Año 1." },
          { name: "dot2", label: "Dotación Año 2", type: "number", value: rec.dot2 != null ? rec.dot2 : "", hint: "Déjalo vacío si es igual al Año 1." },
          { name: "dot3", label: "Dotación Año 3", type: "number", value: rec.dot3 != null ? rec.dot3 : "", hint: "Déjalo vacío si es igual al Año 2." }
        ], {}),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar</button>`,
      onMount(m) {
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          if (!d.estamento || d.dot1 === "" || d.dot1 == null) { u.toast("Completa estamento y la dotación del Año 1", "danger"); return; }
          const n1 = Number(d.dot1) || 0;
          const n2 = (d.dot2 === "" || d.dot2 == null) ? n1 : (Number(d.dot2) || 0);
          const n3 = (d.dot3 === "" || d.dot3 == null) ? n2 : (Number(d.dot3) || 0);
          d.dot1 = n1; d.dot2 = n2; d.dot3 = n3; d.dotacion = n1; // dotacion se conserva por compatibilidad
          if (rec.id) S().update("masaCritica", rec.id, d); else S().insert("masaCritica", d);
          u.closeModal(); u.toast("Guardado", "ok"); done();
        };
      }
    });
  }

  /* ---------- Actividades y capacitación ---------- */
  function kpiMini(label, value, sub, kind, icon) {
    return `<div class="card kpi kpi--${kind || "info"}">
      <div class="kpi__top"><div class="kpi__label">${ui().esc(label)}</div><div class="kpi__ico">${icon || ""}</div></div>
      <div class="kpi__value">${value}</div><div class="kpi__sub">${ui().esc(sub || "")}</div></div>`;
  }
  function periodoDe(fecha) {
    if (!fecha) return "—";
    const d = new Date(fecha); if (isNaN(d)) return "—";
    return d.getFullYear() + "-S" + (d.getMonth() < 6 ? 1 : 2);
  }
  function renderCapChart(el, acts, ents) {
    if (!el) return;
    const u = ui();
    acts = acts || S().all("actividades");
    const conEnt = Array.isArray(ents);
    ents = (ents || []).filter(e => e.estado !== "Suspendida");
    if (!acts.length && !ents.length) { el.innerHTML = ""; return; }
    const entPart = e => parseInt(e.participantes) || 0;
    const capCursos = acts.reduce((n, a) => n + (parseInt(a.personasCapacitadas) || 0), 0);
    const totalCap = capCursos + ents.reduce((n, e) => n + entPart(e), 0);
    const sumPO = acts.reduce((n, a) => n + (parseInt(a.poblacionObjetivo) || 0), 0);
    const cob = sumPO > 0 ? Math.round(capCursos / sumPO * 100) : null;

    // Capacitados por período
    const periodos = [...new Set(acts.concat(ents).map(a => periodoDe(a.fecha)).filter(p => p !== "—"))].sort();
    const serieC = periodos.map(pr => acts.filter(a => periodoDe(a.fecha) === pr).reduce((n, a) => n + (parseInt(a.personasCapacitadas) || 0), 0));
    const serieE = periodos.map(pr => ents.filter(e => periodoDe(e.fecha) === pr).reduce((n, e) => n + entPart(e), 0));
    const serie = periodos.map((p, i) => serieC[i] + serieE[i]);
    const multi = periodos.length > 1;
    const delta = multi ? serie[serie.length - 1] - serie[serie.length - 2] : null;

    // Capacitados por estamento (dónde falta cobertura)
    const porEst = {};
    acts.forEach(a => {
      if (a.desglose && typeof a.desglose === "object" && Object.keys(a.desglose).length) {
        Object.keys(a.desglose).forEach(e => { porEst[e] = (porEst[e] || 0) + (parseInt(a.desglose[e]) || 0); });
      } else {
        const e = a.estamento || "Sin estamento"; porEst[e] = (porEst[e] || 0) + (parseInt(a.personasCapacitadas) || 0);
      }
    });
    ents.forEach(x => { if (!entPart(x)) return; const e = x.estamento || "Sin estamento"; porEst[e] = (porEst[e] || 0) + entPart(x); });
    const estItems = Object.keys(porEst).map(k => ({ label: k, value: porEst[k] }))
      .sort((a, b) => b.value - a.value);
    const maxEst = Math.max.apply(0, estItems.map(i => i.value)) || 1;

    const dBadge = delta == null ? "" : `<span class="badge badge--${delta > 0 ? "ok" : delta < 0 ? "danger" : "neutral"}">${delta > 0 ? "▲ +" + delta : delta < 0 ? "▼ " + delta : "→ 0"} vs período anterior</span>`;
    const estReales = estItems.filter(i => !/^sin estamento$/i.test(i.label));
    const menor = estReales[estReales.length - 1];
    const lectura = multi
      ? (delta > 0 ? `La capacitación <strong>creció ${delta} personas</strong> respecto al período anterior.`
        : delta < 0 ? `La capacitación <strong>bajó ${Math.abs(delta)} personas</strong> respecto al período anterior; conviene reactivar actividades.`
        : `La capacitación se mantuvo estable respecto al período anterior.`)
      : `Registra actividades en más períodos para ver la evolución.`;
    const accion = estReales.length > 1 ? `El estamento con menor cobertura es <strong>${u.esc(menor.label)}</strong> (${menor.value}). Priorizar actividades dirigidas a ese grupo.` : `Diversifica los estamentos para ampliar el alcance.`;
    // Techo "bonito" para el eje del gráfico de personas por período (conteo, no %)
    const niceCeil = m => { m = Math.max(m, 1); const pw = Math.pow(10, Math.floor(Math.log10(m))); const r = m / pw; const s = r <= 1 ? 1 : r <= 1.5 ? 1.5 : r <= 2 ? 2 : r <= 3 ? 3 : r <= 4 ? 4 : r <= 5 ? 5 : r <= 6 ? 6 : r <= 8 ? 8 : 10; return Math.round(s * pw); };
    const capMax = niceCeil(Math.max.apply(0, (conEnt ? serieC.concat(serieE) : serie).concat([1])));
    const minEnt = ents.reduce((n, e) => n + (Number(e.minutos) || 0), 0);
    const durTxt = m => m >= 60 ? Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "") : m + " min";

    // Por tipo de actividad (cursos + entrenamientos)
    const porTipo = {};
    acts.forEach(a => { const t = a.tipo || "Sin tipo"; porTipo[t] = (porTipo[t] || 0) + 1; });
    ents.forEach(e => { const t = e.tipo || "Sin tipo"; porTipo[t] = (porTipo[t] || 0) + 1; });
    const tipoItems = Object.keys(porTipo).map(k => ({ label: k, value: porTipo[k] })).sort((x, y) => y.value - x.value);
    const nAct = acts.length + ents.length;
    // Comparación por programa (siempre sobre el total)
    const todas = S().all("actividades"), esNTp = a => a.programa === "NT 234";
    const progs = [{ l: "RNAO / BPSO", c: "#0d6ea8", arr: todas.filter(a => !esNTp(a)), ent: S().all("entrenamientoBPSO").filter(e => e.estado !== "Suspendida") },
      { l: "NT 234", c: "#0f8f83", arr: todas.filter(esNTp), ent: [] }]
      .map(x => ({ l: x.l, c: x.c, n: x.arr.length + x.ent.length, p: x.arr.reduce((n, a) => n + (parseInt(a.personasCapacitadas) || 0), 0) + x.ent.reduce((n, e) => n + entPart(e), 0) }));
    const maxProg = Math.max.apply(0, progs.map(x => x.p).concat([1]));
    const PAL = ["#0f8f83", "#176ac0", "#7a5cd0", "#e0912f", "#d1457a", "#2a9d5c", "#8a6d3b"];
    const fmt = n => Number(n).toLocaleString("es-CL");
    const hbar = (items, total, colorFn, suf) => items.length ? items.map((i, k) => {
      const pc = total > 0 ? Math.round(i.value / total * 100) : 0;
      return `<div class="capx-row"><span class="capx-row__l" title="${u.esc(i.label)}">${u.esc(i.label)}</span>
        <span class="capx-row__t"><span style="width:${Math.max(3, Math.round(i.value / (items[0].value || 1) * 100))}%;background:${colorFn(k)}"></span></span>
        <span class="capx-row__v"><b>${fmt(i.value)}</b>${suf ? " " + suf : ""} <small>${pc}%</small></span></div>`; }).join("")
      : `<p class="muted" style="font-size:12px;margin:.3rem 0">Sin datos.</p>`;
    // Barras por semestre (apiladas: cursos + entrenamientos)
    const perLab = p => { const m = String(p).match(/^(\d{4})-S([12])$/); return m ? (m[2] === "1" ? "1er sem." : "2° sem.") + " " + m[1] : p; };
    const maxSer = Math.max.apply(0, serie.concat([1]));
    const barras = periodos.length ? `<div class="capx-cols">${periodos.map((pr, i) => {
        const hC = Math.round(serieC[i] / maxSer * 100), hE = Math.round(serieE[i] / maxSer * 100);
        return `<div class="capx-col"><b class="capx-col__v">${fmt(serie[i])}</b>
          <div class="capx-col__bar">${conEnt && serieE[i] ? `<span style="height:${hE}%;background:#e0912f" title="Entrenamientos: ${serieE[i]}"></span>` : ""}<span style="height:${hC}%;background:var(--verde)" title="Cursos: ${serieC[i]}"></span></div>
          <span class="capx-col__l">${u.esc(perLab(pr))}</span></div>`; }).join("")}</div>
        ${conEnt ? `<div class="capx-ley"><span><i style="background:var(--verde)"></i>Cursos</span><span><i style="background:#e0912f"></i>Entrenamientos</span></div>` : ""}`
      : `<p class="muted" style="font-size:12px">Sin fechas registradas.</p>`;

    el.innerHTML = `
      <div class="grid grid--kpi capx-kpis">
        ${conEnt ? kpiMini("Actividades", nAct, acts.length + " curso(s) · " + ents.length + " entrenamiento(s)", "info", "🎓") : kpiMini("Actividades", acts.length, "Cursos registrados", "info", "🎓")}
        ${conEnt ? kpiMini("Personas alcanzadas", fmt(totalCap), fmt(capCursos) + " en cursos · " + fmt(totalCap - capCursos) + " en entrenamientos", "ok", "👥") : kpiMini("Personas capacitadas", fmt(totalCap), "Total acumulado", "ok", "👥")}
        ${kpiMini("Cobertura global", cob == null ? "—" : cob + "%", "Capacitados / población objetivo", cob == null ? "neutral" : cob >= 80 ? "ok" : "warn", "🎯")}
        ${conEnt ? kpiMini("Tiempo de entrenamiento", minEnt ? durTxt(minEnt) : "—", "En puesto de trabajo", "info", "⏱️") : kpiMini("Estamentos alcanzados", estItems.length, "Grupos con capacitación", "info", "🩺")}
      </div>
      <div class="capx-grid">
        <div class="card capx-card"><div class="capx-h"><h3 class="card__title">📈 Personas por semestre</h3>${dBadge}</div>${barras}</div>
        <div class="card capx-card"><div class="capx-h"><h3 class="card__title">🩺 Por estamento</h3><span class="muted">${fmt(totalCap)} personas</span></div>
          ${hbar(estItems, totalCap, () => "var(--celeste, #1e9fe0)")}</div>
        <div class="card capx-card"><div class="capx-h"><h3 class="card__title">🧩 Por tipo de actividad</h3><span class="muted">${nAct} actividad(es)</span></div>
          ${hbar(tipoItems, nAct, k => PAL[k % PAL.length])}</div>
      </div>
      <div class="capx-foot">
        <div class="capx-lec"><span>🧭</span><div>${lectura} <strong>Decisión sugerida:</strong> ${accion}</div></div>
        <div class="capx-prog">${progs.map(x => `<div class="capx-prog__i" title="${x.n} actividad(es)"><span class="capx-prog__l"><i style="background:${x.c}"></i>${u.esc(x.l)}</span>
          <span class="capx-row__t"><span style="width:${Math.max(3, Math.round(x.p / maxProg * 100))}%;background:${x.c}"></span></span><b>${fmt(x.p)}</b><small>${x.n} act.</small></div>`).join("")}</div>
      </div>`;
  }

  /* ---------- Capacitación y entrenamiento BPSO (una sola pestaña) ----------
     Reúne los cursos de la UBPC (colección "actividades", programa BPSO) y el
     entrenamiento en puesto del Referente (colección "entrenamientoBPSO").
     Cada registro sigue en su colección: no se mueve ni se borra nada. */
  const CE_ST = { q: "", mod: "", per: "" };
  const normTxt = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  function parecidos(a, b) {
    const A = new Set(normTxt(a).split(" ").filter(w => w.length > 3)), B = new Set(normTxt(b).split(" ").filter(w => w.length > 3));
    if (!A.size || !B.size) return false;
    let c = 0; A.forEach(w => { if (B.has(w)) c++; });
    return c / Math.min(A.size, B.size) >= 0.6;
  }
  function capEntBPSO(box) {
    const u = ui();
    const pred = a => (a.programa || "BPSO") !== "NT 234";
    box.innerHTML = `<div class="section__head" style="margin-bottom:.6rem"><div>
        <h3 class="section__title" style="margin:0">Capacitación y entrenamiento BPSO</h3>
        <p class="section__hint">Cursos de la UBPC y entrenamiento en puesto de trabajo del Referente (intervenciones y microintervenciones), en un solo lugar.</p></div></div>
      <div id="cap-chart"></div><div id="ce-dup"></div><div id="ce-list"></div>
      <div hidden><div id="ce-h1"></div><div id="ce-h2"></div></div>`;
    let A = null, E = null;
    const redraw = () => {
      const cursos = S().all("actividades").filter(pred), ents = S().all("entrenamientoBPSO");
      renderCapChart(document.getElementById("cap-chart"), cursos, ents);
      lista(cursos, ents);
    };
    A = R().mount(document.getElementById("ce-h1"), Object.assign(capConfig("BPSO", pred, redraw), { afterChange: redraw }));
    E = U.entrenamientoBPSO ? R().mount(document.getElementById("ce-h2"), Object.assign(U.entrenamientoBPSO.config(), { afterChange: redraw })) : null;

    function filas(cursos, ents) {
      const rows = cursos.map(r => ({ col: "actividades", r, mod: "Curso", tipo: r.tipo, act: r.actividad, uni: r.unidadesParticipantes || r.unidadResp, part: parseInt(r.personasCapacitadas) || 0, extra: r.cobertura ? "Cobertura " + r.cobertura : "", est: r.estado }))
        .concat(ents.map(r => ({ col: "entrenamientoBPSO", r, mod: "Entrenamiento", tipo: r.tipo, act: r.actividad, uni: r.unidad, part: parseInt(r.participantes) || 0, extra: Number(r.minutos) > 0 ? r.minutos + " min" : "", est: r.estado })));
      // Posibles duplicados: mismo día y nombre parecido entre un curso y un entrenamiento
      rows.forEach(x => { x.dup = x.mod === "Curso"
        ? ents.some(e => e.fecha === x.r.fecha && parecidos(e.actividad, x.act))
        : cursos.some(c => c.fecha === x.r.fecha && parecidos(c.actividad, x.act)); });
      return rows.sort((a, b) => String(b.r.fecha || "").localeCompare(String(a.r.fecha || "")));
    }
    function lista(cursos, ents) {
      const all = filas(cursos, ents);
      const nDup = all.filter(x => x.dup && x.mod === "Curso").length;
      document.getElementById("ce-dup").innerHTML = nDup ? `<div class="nt-lectura" style="margin-bottom:1rem;border-color:#f0dcb4;background:#fdf6ea"><span class="nt-lectura__ico">⚠️</span>
        <div><strong>${nDup} actividad(es) parecen estar registradas dos veces</strong> (como curso y como entrenamiento, el mismo día). Están marcadas con «Posible duplicado» en el listado: revisa y elimina la que sobre para no contarla doble.</div></div>` : "";
      const pers = [...new Set(all.map(x => periodoDe(x.r.fecha)).filter(p => p !== "—"))].sort().reverse();
      const perLab = p => { const m = String(p).match(/^(\d{4})-S([12])$/); return m ? (m[2] === "1" ? "1er" : "2°") + " semestre " + m[1] : p; };
      const q = normTxt(CE_ST.q);
      const vis = all.filter(x => (!CE_ST.mod || x.mod === CE_ST.mod) && (!CE_ST.per || periodoDe(x.r.fecha) === CE_ST.per)
        && (!q || normTxt([x.r.codigo, x.act, x.tipo, x.uni, x.r.responsable, x.r.estamento].join(" ")).includes(q)));
      const badgeEst = e => /complet|realiz/i.test(e || "") ? "ok" : /curso|program|pend/i.test(e || "") ? "warn" : /suspend/i.test(e || "") ? "danger" : "neutral";
      const modChip = m => m === "Curso" ? `<span class="tag" style="background:#e3eefb;color:#0d5ea8;border-color:#c7dcf5">🎓 Curso</span>` : `<span class="tag" style="background:#fcefdc;color:#a5620f;border-color:#f0d6ae">🎯 Entrenamiento</span>`;
      const box2 = document.getElementById("ce-list");
      box2.innerHTML = `${R().secHead("📋", "Listado de actividades", "Cursos y entrenamientos BPSO")}
        <div class="section__head" style="gap:.5rem;flex-wrap:wrap">
          <div style="display:flex;gap:.5rem;flex-wrap:wrap;flex:1;min-width:260px">
            <input class="input" style="max-width:300px" placeholder="🔍 Buscar…" data-ce-q value="${u.esc(CE_ST.q)}">
            <select class="input" style="max-width:190px" data-ce-mod><option value="">Modalidad: todas</option><option${CE_ST.mod === "Curso" ? " selected" : ""}>Curso</option><option${CE_ST.mod === "Entrenamiento" ? " selected" : ""}>Entrenamiento</option></select>
            <select class="input" style="max-width:190px" data-ce-per><option value="">Período: todos</option>${pers.map(p => `<option value="${p}"${CE_ST.per === p ? " selected" : ""}>${u.esc(perLab(p))}</option>`).join("")}</select>
          </div>
          <div class="btn-row"><button class="btn btn--ghost btn--sm" data-ce-xls>⬇️ Exportar</button><button class="btn btn--primary btn--sm" data-ce-new>+ Nueva actividad</button></div>
        </div>
        <p class="muted" style="font-size:12px;margin:.2rem 0 .5rem">${vis.length} de ${all.length} registro(s)</p>
        ${vis.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th style="width:150px">Código</th><th>Fecha</th><th>Actividad</th><th>Modalidad</th><th>Tipo</th><th style="text-align:center">Participantes</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
          ${vis.map((x, i) => `<tr>
            <td class="mono" style="white-space:nowrap;font-size:12px">${u.esc(x.r.codigo || "—")}</td>
            <td style="white-space:nowrap">${u.fechaCL(x.r.fecha)}</td>
            <td><div style="font-weight:700;line-height:1.25">${u.esc(x.act || "—")}</div>${x.uni ? `<div class="kpi__sub">🏥 ${u.esc(x.uni)}${x.r.responsable ? " · " + u.esc(x.r.responsable) : ""}</div>` : ""}${x.dup ? `<span class="badge badge--warn" style="margin-top:.2rem">⚠️ Posible duplicado</span>` : ""}</td>
            <td style="white-space:nowrap">${modChip(x.mod)}</td>
            <td><span class="tag">${u.esc(x.tipo || "—")}</span></td>
            <td style="text-align:center"><b>${x.part || "—"}</b>${x.extra ? `<div class="kpi__sub">${u.esc(x.extra)}</div>` : ""}</td>
            <td><span class="badge badge--${badgeEst(x.est)}">${u.esc(x.est || "—")}</span></td>
            <td style="white-space:nowrap"><button class="btn-icon" title="Editar" data-ce-ed="${i}">✏️</button>${x.mod === "Entrenamiento" && E ? `<button class="btn-icon" title="Ver detalle" data-ce-ver="${i}">👁️</button>` : `<button class="btn-icon" title="Mover a Capacitación NT 234" data-ce-nt="${i}">➡️</button>`}<button class="btn-icon" title="Eliminar" data-ce-del="${i}">🗑️</button></td>
          </tr>`).join("")}</tbody></table></div>`
        : u.empty("Sin actividades para mostrar.", all.length ? "Cambia los filtros de búsqueda." : "Registra el primer curso o entrenamiento con «+ Nueva actividad».", "🎓")}`;
      const q1 = box2.querySelector("[data-ce-q]");
      q1.oninput = () => { CE_ST.q = q1.value; const pos = q1.selectionStart; lista(cursos, ents); const n = document.querySelector("[data-ce-q]"); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
      box2.querySelector("[data-ce-mod]").onchange = e => { CE_ST.mod = e.target.value; lista(cursos, ents); };
      box2.querySelector("[data-ce-per]").onchange = e => { CE_ST.per = e.target.value; lista(cursos, ents); };
      box2.querySelector("[data-ce-new]").onclick = () => u.modal({
        title: "Nueva actividad BPSO",
        body: `<p class="card__hint">¿Qué quieres registrar?</p>
          <div class="grid grid--2" style="gap:.7rem">
            <button class="card" data-pick="c" style="text-align:left;cursor:pointer;border:1px solid var(--border)"><div style="font-size:1.4rem">🎓</div><b>Curso / capacitación</b><div class="kpi__sub">Taller, curso, charla o inducción con personas capacitadas y cobertura.</div></button>
            <button class="card" data-pick="e" style="text-align:left;cursor:pointer;border:1px solid var(--border)"><div style="font-size:1.4rem">🎯</div><b>Entrenamiento en puesto</b><div class="kpi__sub">Intervención o microintervención en la unidad: qué se hizo, con quién y cuánto duró.</div></button>
          </div>`,
        footer: `<button class="btn btn--ghost" data-close>Cancelar</button>`,
        onMount(m) { m.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => { u.closeModal(); setTimeout(() => (b.dataset.pick === "c" ? A : E).form(null), 50); }); }
      });
      box2.querySelector("[data-ce-xls]").onclick = () => u.exportExcel("capacitacion-entrenamiento-bpso", vis.map(x => ({
        "Código": x.r.codigo || "", Fecha: u.fechaCL(x.r.fecha), Actividad: x.act || "", Modalidad: x.mod, Tipo: x.tipo || "", Unidad: x.uni || "",
        Estamento: x.r.estamento || "", Participantes: x.part || "", "Duración / cobertura": x.extra, Estado: x.est || "", Responsable: x.r.responsable || "", "Posible duplicado": x.dup ? "Sí" : "" })),
        ["Código", "Fecha", "Actividad", "Modalidad", "Tipo", "Unidad", "Estamento", "Participantes", "Duración / cobertura", "Estado", "Responsable", "Posible duplicado"], "Capacitación y entrenamiento BPSO");
      box2.querySelectorAll("[data-ce-ed]").forEach(b => b.onclick = () => { const x = vis[b.dataset.ceEd]; (x.mod === "Curso" ? A : E).form(S().get(x.col, x.r.id)); });
      box2.querySelectorAll("[data-ce-ver]").forEach(b => b.onclick = () => { const x = vis[b.dataset.ceVer]; const cfg = U.entrenamientoBPSO.config(); if (cfg.detail) cfg.detail(S().get(x.col, x.r.id)); });
      box2.querySelectorAll("[data-ce-nt]").forEach(b => b.onclick = () => { const x = vis[b.dataset.ceNt]; S().update("actividades", x.r.id, { programa: "NT 234" }); u.toast("Curso movido a Capacitación NT 234", "ok"); redraw(); });
      box2.querySelectorAll("[data-ce-del]").forEach(b => b.onclick = () => { const x = vis[b.dataset.ceDel];
        u.confirmDelete(`¿Eliminar «${x.act || x.r.codigo || "actividad"}» (${x.mod.toLowerCase()})?`, () => { S().remove(x.col, x.r.id); u.toast("Registro eliminado", "ok"); redraw(); }); });
    }
    redraw();
  }

  function actividades(box, programa) {
    programa = programa || "BPSO";
    const esNT = programa === "NT 234";
    // BPSO incluye lo antiguo sin programa; NT 234 solo lo marcado como NT 234.
    const pred = esNT ? (a => a.programa === "NT 234") : (a => (a.programa || "BPSO") !== "NT 234");
    box.innerHTML = `<div class="section__head" style="margin-bottom:.6rem"><div>
        <h3 class="section__title" style="margin:0">Actividades y capacitación · ${programa}</h3>
        <p class="section__hint">${esNT ? "Capacitaciones asociadas a la Norma Técnica 234 (prevención de LPP)." : "Capacitaciones del programa RNAO / BPSO (formación de Champions y buenas prácticas)."}</p></div></div>
      <div id="cap-chart"></div><div id="cap-res"></div>`;
    const draw = () => renderCapChart(document.getElementById("cap-chart"), S().all("actividades").filter(pred));
    draw();
    R().mount(document.getElementById("cap-res"), capConfig(programa, pred, draw));
  }
  function capConfig(programa, pred, draw) {
    const esNT = programa === "NT 234";
    return {
      afterChange: draw,
      dash: { hidden: true, date: "fecha", dateLabel: "fecha de la actividad", estado: "estado", tipo: "tipo", tipoLabel: "tipo de actividad", unidad: "unidadResp", charts: ["avance", "tipo", "unidad"], avanceTitle: "Cumplimiento de actividades programadas", finLab: "realizadas", labels: { fin: "Completadas", curso: "En curso", pend: "Pendientes" }, intro: "Cumplimiento de lo programado y distribución (la evolución de personas capacitadas está arriba)." },
      collection: "actividades", title: "Actividad " + programa, icon: "🎓", withCode: true,
      filter: pred,
      hint: "Actividades de capacitación " + programa + " con estamento, personas capacitadas y cobertura. Código UBPC-CAP-AAAA-000.",
      newLabel: "Nueva actividad",
      emptyMsg: "Aún no hay actividades de " + programa + " registradas.",
      columns: [
        { key: "codigo", label: "Código", mono: true, width: "150px" },
        { key: "fecha", label: "Fecha", date: true },
        { key: "actividad", label: "Actividad" },
        { key: "tipo", label: "Tipo", render: (r, u) => `<span class="tag">${u.esc(r.tipo || "—")}</span>` },
        { key: "estamento", label: "Estamento" },
        { key: "personasCapacitadas", label: "Capacitados", num: true },
        { key: "cobertura", label: "Cobertura" },
        { key: "estado", label: "Estado", badge: true }
      ],
      rowActions: [{
        ico: esNT ? "↩️" : "➡️",
        title: esNT ? "Mover a Capacitación BPSO" : "Mover a Capacitación NT 234",
        fn: (rec, refresh) => {
          S().update("actividades", rec.id, { programa: esNT ? "BPSO" : "NT 234" });
          ui().toast("Actividad movida a " + (esNT ? "BPSO" : "NT 234"), "ok");
          if (refresh) refresh(); draw();
        }
      }],
      fields: [
        { name: "programa", label: "Programa", type: "select", options: ["BPSO", "NT 234"], hint: "Determina en qué pestaña aparece la actividad." },
        { name: "fecha", label: "Fecha", type: "date", required: true },
        { name: "actividad", label: "Actividad", required: true, full: true },
        { name: "tipo", label: "Tipo", type: "select", options: ["Capacitación", "Taller", "Curso", "Charla", "Inducción", "Simulación", "Otro"] },
        { name: "unidadResp", label: "Unidad responsable", type: "select", options: CAT().unidades, placeholder: "Seleccionar…" },
        { name: "unidadesParticipantes", label: "Unidades participantes", type: "multi", options: CAT().unidades, placeholder: "+ Agregar unidad…", full: true },
        { name: "estamento", label: "Estamento", type: "select", options: CAT().estamentos },
        { name: "personasCapacitadas", label: "Personas capacitadas", type: "number" },
        { name: "poblacionObjetivo", label: "Población objetivo", type: "number" },
        { name: "cobertura", label: "Cobertura (%) · automática", hint: "Se calcula solo: capacitados ÷ población objetivo." },
        { name: "guia", label: "Guía BPSO", type: "select", options: ["—"].concat(CAT().guiasArea) },
        { name: "responsable", label: "Responsable" },
        { name: "estado", label: "Estado", type: "select", options: ["Pendiente", "En curso", "Completado"] }
      ],
      defaults: () => ({ estado: "Completado", fecha: ui().hoyISO(), programa }),
      onFormMount: (m, rec) => {
        const u = ui();
        rec = rec || {};
        const estSel = m.querySelector('[name="estamento"]');
        const pcInput = m.querySelector('[name="personasCapacitadas"]');
        const poInput = m.querySelector('[name="poblacionObjetivo"]');
        const cobInput = m.querySelector('[name="cobertura"]');
        if (!estSel || !pcInput || !poInput || !cobInput) return;
        cobInput.readOnly = true; cobInput.style.background = "var(--surface-2)";
        // Desglose por estamento (cuando es Multiestamento)
        const ESTS = CAT().estamentos.filter(e => !/multiestamento/i.test(e));
        const des = rec.desglose || {};
        const desHTML = `<div class="field" id="cap-des" style="grid-column:1/-1;display:none">
          <label>Personas capacitadas por estamento</label>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.5rem">
            ${ESTS.map(e => `<div style="display:flex;flex-direction:column;gap:.15rem">
              <span class="kpi__sub">${u.esc(e)}</span>
              <input class="input" type="number" min="0" data-des="${u.esc(e)}" value="${des[e] != null ? des[e] : ""}">
            </div>`).join("")}
          </div>
          <div class="kpi__sub" style="margin-top:.3rem">El total de «Personas capacitadas» se suma automáticamente desde este desglose.</div>
        </div>`;
        estSel.closest(".field").insertAdjacentHTML("afterend", desHTML);
        const desBox = m.querySelector("#cap-des");
        const isMulti = () => /multiestamento/i.test(estSel.value || "");
        const recompute = () => {
          if (isMulti()) {
            desBox.style.display = "";
            let sum = 0; desBox.querySelectorAll("[data-des]").forEach(i => sum += Number(i.value) || 0);
            pcInput.value = sum; pcInput.readOnly = true; pcInput.style.background = "var(--surface-2)";
          } else {
            desBox.style.display = "none";
            pcInput.readOnly = false; pcInput.style.background = "";
          }
          const po = Number(poInput.value), pc = Number(pcInput.value);
          cobInput.value = (po > 0 && pc >= 0) ? Math.round(pc / po * 100) + "%" : "";
        };
        estSel.addEventListener("change", recompute);
        poInput.addEventListener("input", recompute);
        pcInput.addEventListener("input", recompute);
        desBox.querySelectorAll("[data-des]").forEach(i => i.addEventListener("input", recompute));
        recompute();
      },
      onBeforeSave: (d, rec, m) => {
        if (!d.programa) d.programa = programa; // conserva la clasificación de la pestaña
        const estSel = m && m.querySelector('[name="estamento"]');
        const isMulti = /multiestamento/i.test(estSel ? estSel.value : (d.estamento || ""));
        if (isMulti && m) {
          const des = {}; let sum = 0;
          m.querySelectorAll("#cap-des [data-des]").forEach(i => { const v = Number(i.value) || 0; if (v > 0) { des[i.dataset.des] = v; sum += v; } });
          d.desglose = des; d.personasCapacitadas = sum;
        } else {
          delete d.desglose;
        }
        const po = Number(d.poblacionObjetivo), pc = Number(d.personasCapacitadas);
        d.cobertura = (po > 0 && pc >= 0) ? Math.round(pc / po * 100) + "%" : "";
        return d;
      }
    };
  }

  /* ---------- EVI — Evidencia que transforma ---------- */
  // Dos subpestañas: "Evidencia científica" (contenido original, intacto) y
  // "EVI Clínico" (boletines breves para transferir evidencia a la práctica).
  let eviSub = "cientifica";
  function evi(box) {
    box.innerHTML = `<div class="tabs no-print" style="margin-bottom:1rem">
        <a class="tab ${eviSub === "cientifica" ? "active" : ""}" style="--tab-c:#7a5cd0" href="#" data-evisub="cientifica"><span class="tab__dot"></span>Evidencia científica</a>
        <a class="tab ${eviSub === "clinico" ? "active" : ""}" style="--tab-c:#12b5a5" href="#" data-evisub="clinico"><span class="tab__dot"></span>EVI Clínico</a>
      </div><div id="evi-sub-body"></div>`;
    box.querySelectorAll("[data-evisub]").forEach(a => a.onclick = ev => { ev.preventDefault(); eviSub = a.dataset.evisub; evi(box); });
    (eviSub === "clinico" ? eviClinico : eviCientifica)(box.querySelector("#evi-sub-body"));
  }

  /* ---------- EVI · Evidencia científica (edición) — contenido original ---------- */
  function eviCientifica(box) {
    const u = ui();
    const list = S().all("edicionesEVI").sort((a, b) => verNum(b) - verNum(a) || (Number(b.numeroEdicion) || 0) - (Number(a.numeroEdicion) || 0));
    const vers = [...new Set(list.map(verNum))];
    box.innerHTML = `<div class="section__head">
        <p class="section__hint">Registra una edición completa; cada edición puede contener varias evidencias. Código UBPC-EVI-AAAA-000. Desde el 04-01-2027 rige la <b>Versión 2</b> (numeración desde la Edición N.º 01); las ediciones 2026 conservan su diseño y numeración.</p>
        <button class="btn btn--primary btn--sm" id="newEvi">+ Nueva edición</button></div>
      ${list.length ? vers.map(v => { const T = EVI_TEMAS[v === 2 ? 2 : 1], l = list.filter(e => verNum(e) === v);
          return `<div class="evi-grp" style="--evi1:${T.c1};--evi2:${T.c2}"><div class="evi-grp__h"><span class="evi-grp__sw" style="background:linear-gradient(90deg,${T.c1},${T.c2},${T.acento})"></span>${u.esc(T.nombre)} <span class="muted">· ${l.length} edición(es)</span></div>
            <div class="grid grid--2">${l.map(ediCard).join("")}</div></div>`; }).join("")
        : u.empty("Aún no hay ediciones EVI.", "Crea la primera edición para comenzar.", "🦉")}`;
    document.getElementById("newEvi").onclick = () => ediForm(null, () => eviCientifica(box));
    box.querySelectorAll("[data-eviedit]").forEach(b => b.onclick = () => ediForm(S().get("edicionesEVI", b.dataset.eviedit), () => eviCientifica(box)));
    box.querySelectorAll("[data-evibol]").forEach(b => b.onclick = () => verBoletin(S().get("edicionesEVI", b.dataset.evibol)));
    box.querySelectorAll("[data-evidel]").forEach(b => b.onclick = () => u.confirmDelete("¿Eliminar esta edición EVI?", () => { S().remove("edicionesEVI", b.dataset.evidel); eviCientifica(box); }));
  }

  /* ---------- EVI Clínico · boletines breves para la práctica ---------- */
  function eviClinico(box) {
    const u = ui();
    const list = S().all("edicionesEVIClinico").sort((a, b) => verNumC(b) - verNumC(a) || (Number(b.numeroEdicion) || 0) - (Number(a.numeroEdicion) || 0));
    const vers = [...new Set(list.map(verNumC))];
    box.innerHTML = `<div class="section__head" style="align-items:flex-start">
        <div>
          <div class="card__title" style="display:flex;align-items:center;gap:.4rem;flex-wrap:wrap"><span>🩺</span>EVI Clínico <span style="color:var(--text-muted);font-weight:500">| De la evidencia al cuidado</span></div>
          <p class="section__hint" style="margin-top:.25rem">Boletines breves que transforman evidencia reciente en acciones concretas para la práctica clínica. Código UBPC-EVIC-AAAA-000. Desde el 04-01-2027 rige la <b>Versión 2</b> (numeración desde el Boletín N.º 01); los boletines 2026 conservan su diseño y numeración.</p>
        </div>
        <button class="btn btn--primary btn--sm" id="newEvic">+ Nuevo boletín</button></div>
      ${list.length ? vers.map(v => { const T = EVIC_TEMAS[v === 2 ? 2 : 1], l = list.filter(e => verNumC(e) === v);
          return `<div class="evi-grp" style="--evi1:${T.c1};--evi2:${T.c2}"><div class="evi-grp__h"><span class="evi-grp__sw" style="background:linear-gradient(90deg,${T.c1},${T.c2},${T.acento})"></span>${u.esc(T.nombre)} <span class="muted">· ${l.length} boletín(es)</span></div>
            <div class="grid grid--2">${l.map(evicCard).join("")}</div></div>`; }).join("")
        : u.empty("Aún no hay boletines EVI Clínico.", "Crea el primer boletín para difundir evidencia a la práctica.", "🩺")}`;
    document.getElementById("newEvic").onclick = () => evicForm(null, () => eviClinico(box));
    box.querySelectorAll("[data-cbol]").forEach(b => b.onclick = () => { const e = S().get("edicionesEVIClinico", b.dataset.cbol); mostrarBoletin("Boletín EVI Clínico · N.º " + pad2(e.numeroEdicion) + " · v" + verNumC(e), boletinClinicoHTML(e), "EVI Clínico N.º " + pad2(e.numeroEdicion) + " v" + verNumC(e)); });
    box.querySelectorAll("[data-cedit]").forEach(b => b.onclick = () => evicForm(S().get("edicionesEVIClinico", b.dataset.cedit), () => eviClinico(box)));
    box.querySelectorAll("[data-cdel]").forEach(b => b.onclick = () => u.confirmDelete("¿Eliminar este boletín EVI Clínico?", () => { S().remove("edicionesEVIClinico", b.dataset.cdel); eviClinico(box); }));
  }
  /* EVI Clínico: la v1 (2026) conserva su turquesa original; la v2 (2027) usa verde petróleo + verde BPSO. */
  const EVIC_TEMAS = {
    1: { nombre: "Versión 1 · 2026", c1: "#12b5a5", c2: "#0f8f83", osc: "#0d5044", suave: "#e9f8f6", borde: "#cdeee8", acento: "#7a5cd0", tx: "#22303a" },
    2: { nombre: "Versión 2 · 2027", c1: "#0a6c74", c2: "#1f9e89", osc: "#0b3a40", suave: "#e8f4f3", borde: "#cde5e3", acento: "#8cc63f", tx: "#1d2b2c" }
  };
  // Los boletines guardados sin versión toman la que corresponde a su fecha (2026 → v1).
  const verNumC = e => (e && e.version ? verNum(e) : (typeof versionPara === "function" ? versionPara(e && e.fecha) : 1));
  const temaEVIC = e => EVIC_TEMAS[verNumC(e) === 2 ? 2 : 1];
  function boletinClinicoHTML(e) {
    const u = ui(), T = temaEVIC(e), F = "font-family:'Segoe UI',Arial,Helvetica,sans-serif;";
    const anio = e.fecha ? new Date(e.fecha).getFullYear() : "";
    const bloque = (t, v) => v ? `<tr><td style="padding:4px 24px"><div style="${F}font-size:11px;font-weight:700;color:${T.c1};text-transform:uppercase;letter-spacing:.8px">${t}</div><div style="${F}font-size:13px;color:${T.tx};line-height:1.5;margin-top:2px">${u.esc(v)}</div></td></tr>` : "";
    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="${F}background:${T.suave};padding:18px 0;border-collapse:collapse"><tr><td align="center">
      <table role="presentation" width="640" cellspacing="0" cellpadding="0" style="width:640px;max-width:100%;background:#ffffff;border:1px solid ${T.borde};border-collapse:collapse">
        <tr><td style="height:6px;background:${T.c1};background:linear-gradient(90deg,${T.c1},${T.c2} 70%,${T.acento});font-size:0;line-height:0">&nbsp;</td></tr>
        <tr><td style="padding:18px 24px 12px;background:${T.c1};background:linear-gradient(135deg,${T.osc},${T.c1});color:#ffffff">
          <div style="${F}font-size:11px;letter-spacing:1.6px;text-transform:uppercase;opacity:.85;font-weight:700">Unidad de Buenas Prácticas Clínicas · HUAP</div>
          <div style="${F}font-size:26px;font-weight:800;margin:4px 0 2px">EVI Clínico <span style="font-weight:400;opacity:.9">| De la evidencia al cuidado</span></div>
          <div style="${F}font-size:13px;opacity:.95">Boletín N.º ${u.esc(pad2(e.numeroEdicion))} · Versión ${verNumC(e)}${anio ? " · " + anio : ""} · ${u.fechaCL(e.fecha)}</div>
        </td></tr>
        <tr><td style="padding:16px 24px 6px">
          ${e.tema ? `<span style="${F}display:inline-block;font-size:11px;font-weight:700;color:${T.c1};background:${T.suave};border:1px solid ${T.borde};border-radius:999px;padding:2px 10px">${u.esc(e.tema)}</span>` : ""}
          <div style="${F}font-size:19px;font-weight:800;color:${T.osc};margin:8px 0 2px;line-height:1.3">${u.esc(e.titulo || "")}</div></td></tr>
        ${e.mensajeClave ? `<tr><td style="padding:6px 24px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border-left:4px solid ${T.c1};background:${T.suave}"><tr><td style="padding:10px 14px;${F}font-size:14px;color:${T.tx};line-height:1.5"><b style="color:${T.c1}">Mensaje clave:</b> ${u.esc(e.mensajeClave)}</td></tr></table></td></tr>` : ""}
        ${bloque("Evidencia científica de origen", e.evidenciaOrigen)}${bloque("Público objetivo", e.publico)}${bloque("Responsable del envío", e.responsable)}
        <tr><td style="padding:14px 24px 16px"><div style="border-top:1px solid ${T.borde};padding-top:10px;${F}font-size:11px;color:#6b7b79">EVI Clínico · De la evidencia al cuidado — Unidad de Buenas Prácticas Clínicas · Subdirección de Gestión del Cuidado · Hospital de Urgencia Asistencia Pública${e.codigo ? ` · <b style="color:${T.c1}">${u.esc(e.codigo)}</b>` : ""}</div></td></tr>
      </table></td></tr></table>`;
  }
  function evicCard(e) {
    const u = ui(), T = temaEVIC(e);
    return `<div class="card evi-ed" style="border-left:4px solid ${T.c1};--evi1:${T.c1};--evi2:${T.c2};--evis:${T.suave}">
      <div class="card__head"><div><span class="mono">${u.esc(e.codigo || "")}</span>
        <div class="card__title">Boletín N.º ${u.esc(pad2(e.numeroEdicion) || "—")} · v${verNumC(e)} <span class="evi-ver" style="background:${T.suave};color:${T.c1};border-color:${T.borde}">${u.esc(T.nombre)}</span></div></div>
        <span class="kpi__sub">${u.fechaCL(e.fecha)}</span></div>
      ${e.tema ? `<span class="tag">${u.esc(e.tema)}</span>` : ""}
      <div style="font-size:14px;font-weight:700;margin:.45rem 0 .3rem">${u.esc(e.titulo || "Sin título")}</div>
      ${e.mensajeClave ? `<div class="narrativo" style="font-size:13px;background:var(--surface-2);border-radius:9px;padding:.5rem .6rem;margin-bottom:.45rem"><strong>Mensaje clave:</strong> ${u.esc(e.mensajeClave)}</div>` : ""}
      ${e.evidenciaOrigen ? `<div class="kpi__sub" style="margin-bottom:.2rem"><strong>Evidencia de origen:</strong> ${u.esc(e.evidenciaOrigen)}</div>` : ""}
      ${e.publico ? `<div class="kpi__sub" style="margin-bottom:.2rem"><strong>Público objetivo:</strong> ${u.esc(e.publico)}</div>` : ""}
      ${e.responsable ? `<div class="kpi__sub" style="margin-bottom:.2rem"><strong>Responsable del envío:</strong> ${u.esc(e.responsable)}</div>` : ""}
      <div class="btn-row" style="margin-top:.5rem">
        <button class="btn btn--primary btn--sm" data-cbol="${e.id}" style="background:${T.c1};border-color:${T.c1}">📰 Ver boletín</button>
        <button class="btn btn--ghost btn--sm" data-cedit="${e.id}">✏️ Editar</button>
        <button class="btn-icon" data-cdel="${e.id}" title="Eliminar">🗑️</button>
      </div></div>`;
  }
  function evicForm(rec, onDone) {
    const u = ui();
    rec = rec || {};
    const isNew = !rec.id;
    const codigo = rec.codigo || S().peekCode("edicionesEVIClinico");
    const cabecera = u.formHTML([
      { name: "numeroEdicion", label: "N.º de edición", type: "number", value: rec.numeroEdicion || nextEdicionClinico(versionPara(u.hoyISO())) },
      { name: "version", label: "Versión", value: rec.version || String(rec.id ? verNumC(rec) : versionPara(u.hoyISO())) },
      { name: "fecha", label: "Fecha", type: "date", value: rec.fecha ? u.isoDay(rec.fecha) : u.hoyISO() },
      { name: "tema", label: "Tema / área clínica", value: rec.tema || "", full: true },
      { name: "titulo", label: "Título del boletín", value: rec.titulo || "", required: true, full: true },
      { name: "evidenciaOrigen", label: "Evidencia científica de origen", type: "textarea", rows: 2, value: rec.evidenciaOrigen || "", full: true },
      { name: "mensajeClave", label: "Mensaje clave", type: "textarea", rows: 2, value: rec.mensajeClave || "", full: true },
      { name: "publico", label: "Público objetivo", value: rec.publico || "", full: true },
      { name: "responsable", label: "Responsable del envío", value: rec.responsable || "", hint: "Quién difunde el boletín a los equipos clínicos.", full: true }
    ], {});
    u.modal({
      title: (isNew ? "Nuevo" : "Editar") + " boletín EVI Clínico", wide: true,
      body: `<p class="card__hint">Código automático: <span class="mono">${u.esc(codigo || "UBPC-EVIC-…")}</span></p>${cabecera}`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar boletín</button>`,
      onMount(m) {
        if (isNew) { const fe = m.querySelector('[name="fecha"]'), ve = m.querySelector('[name="version"]'), ne = m.querySelector('[name="numeroEdicion"]');
          if (fe) fe.addEventListener("change", () => { const v = versionPara(fe.value); ve.value = String(v); ne.value = nextEdicionClinico(v); });
          if (ve) ve.addEventListener("change", () => { ne.value = nextEdicionClinico(verNum({ version: ve.value })); }); }
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          if (!d.titulo) { u.toast("Ingresa el título del boletín", "danger"); return; }
          if (d.fecha) d.fecha = new Date(String(d.fecha).slice(0, 10) + "T12:00:00").toISOString();
          if (rec.id) S().update("edicionesEVIClinico", rec.id, d); else S().insert("edicionesEVIClinico", d, { withCode: true, year: d.fecha ? new Date(d.fecha).getFullYear() : undefined });
          u.closeModal(); u.toast("Boletín EVI Clínico guardado", "ok"); if (onDone) onDone();
        };
      }
    });
  }
  function nextEdicionClinico(version) {
    const list = S().all("edicionesEVIClinico").filter(e => !version || verNumC(e) === Number(version));
    return list.length ? Math.max(...list.map(e => Number(e.numeroEdicion) || 0)) + 1 : 1;
  }
  /* Paleta por versión del boletín EVI. La v1 (2026) conserva su diseño original;
     la v2 (ciclo 2027, desde el 04-01-2027) usa una paleta verde RNAO/BPSO renovada. */
  const EVI_TEMAS = {
    1: { nombre: "Versión 1 · 2026", c1: "#7a5cd0", c2: "#2fa7d6", osc: "#3b2a73", suave: "#f3effc", borde: "#ddd3f5", acento: "#12b5a5", tx: "#22303a" },
    2: { nombre: "Versión 2 · 2027", c1: "#0b7a5e", c2: "#14a38b", osc: "#0e3b33", suave: "#eaf6f1", borde: "#cfe8de", acento: "#8cc63f", tx: "#1d2b28" }
  };
  const EVI_V2_DESDE = "2027-01-04";
  const temaEVI = e => EVI_TEMAS[String((e && e.version) || "1").replace(/\D/g, "") === "2" ? 2 : 1] || EVI_TEMAS[1];
  const verNum = e => Number(String((e && e.version) || "1").replace(/[^\d]/g, "")) || 1;
  const pad2 = n => String(n || "").padStart(2, "0");
  // Versión que corresponde a una fecha de envío (desde el 04-01-2027 comienza la v2)
  const versionPara = fecha => (String(fecha || "").slice(0, 10) >= EVI_V2_DESDE ? 2 : 1);
  // Boletín (vista para correo / PDF): misma estructura de la edición, con la paleta de su versión.
  function boletinHTML(e) {
    const u = ui(), T = temaEVI(e), evs = e.evidencias || [];
    const F = "font-family:'Segoe UI',Arial,Helvetica,sans-serif;";
    const anio = e.fechaEnvio ? new Date(e.fechaEnvio).getFullYear() : "";
    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="${F}background:${T.suave};padding:18px 0;border-collapse:collapse"><tr><td align="center">
      <table role="presentation" width="640" cellspacing="0" cellpadding="0" style="width:640px;max-width:100%;background:#ffffff;border:1px solid ${T.borde};border-collapse:collapse">
        <tr><td style="height:6px;background:${T.c1};background:linear-gradient(90deg,${T.c1},${T.c2} 70%,${T.acento});font-size:0;line-height:0">&nbsp;</td></tr>
        <tr><td style="padding:18px 24px 12px;background:${T.c1};background:linear-gradient(135deg,${T.osc},${T.c1});color:#ffffff">
          <div style="${F}font-size:11px;letter-spacing:1.6px;text-transform:uppercase;opacity:.85;font-weight:700">Unidad de Buenas Prácticas Clínicas · HUAP</div>
          <div style="${F}font-size:26px;font-weight:800;margin:4px 0 2px">EVI <span style="font-weight:400;opacity:.9">| Evidencia que Transforma</span></div>
          <div style="${F}font-size:13px;opacity:.95">Edición N.º ${u.esc(pad2(e.numeroEdicion))} · Versión ${verNum(e)}${anio ? " · " + anio : ""} · ${u.fechaCL(e.fechaEnvio)}</div>
        </td></tr>
        ${evs.map((ev, i) => `<tr><td style="padding:${i ? "4px" : "16px"} 24px 4px">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border-left:4px solid ${i % 2 ? T.c2 : T.c1};background:${T.suave}">
            <tr><td style="padding:10px 14px">
              <div style="${F}font-size:11px;font-weight:700;color:${T.c1};text-transform:uppercase;letter-spacing:.8px">Evidencia ${i + 1}${ev.area ? " · " + u.esc(ev.area) : ""}${ev.tipo && ev.tipo !== "—" ? ` · <span style="color:${T.osc}">${u.esc(ev.tipo)}</span>` : ""}</div>
              <div style="${F}font-size:15px;font-weight:700;color:${T.osc};margin:3px 0 2px;line-height:1.3">${u.esc(ev.trabajo || "")}</div>
              <div style="${F}font-size:12px;color:#5a6b6a">${u.esc([ev.autores, ev.anio].filter(Boolean).join(" · "))}</div>
              ${ev.hallazgo ? `<div style="${F}font-size:13px;color:${T.tx};margin-top:6px;line-height:1.5"><b style="color:${T.c1}">Hallazgo principal:</b> ${u.esc(ev.hallazgo)}</div>` : ""}
              ${ev.enlace ? `<div style="margin-top:6px"><a href="${u.esc(ev.enlace)}" style="${F}font-size:12.5px;font-weight:700;color:${T.c1};text-decoration:none">Ver evidencia →</a></div>` : ""}
            </td></tr></table></td></tr>`).join("") || `<tr><td style="padding:16px 24px;${F}color:#5a6b6a;font-size:13px">Sin evidencias en esta edición.</td></tr>`}
        <tr><td style="padding:14px 24px 16px"><div style="border-top:1px solid ${T.borde};padding-top:10px;${F}font-size:11px;color:#6b7b79">EVI · Evidencia que Transforma — Unidad de Buenas Prácticas Clínicas · Subdirección de Gestión del Cuidado · Hospital de Urgencia Asistencia Pública${e.codigo ? ` · <b style="color:${T.c1}">${u.esc(e.codigo)}</b>` : ""}</div></td></tr>
      </table></td></tr></table>`;
  }
  function verBoletin(e) { mostrarBoletin("Boletín EVI · Edición N.º " + pad2(e.numeroEdicion) + " · v" + verNum(e), boletinHTML(e), "EVI Edición " + pad2(e.numeroEdicion) + " v" + verNum(e)); }
  function mostrarBoletin(titulo, html, tituloDoc) {
    const u = ui();
    u.modal({ title: titulo, wide: true,
      body: `<div style="max-height:68vh;overflow:auto;border-radius:10px">${html}</div>`,
      footer: `<button class="btn btn--ghost" data-copy-b>📋 Copiar para correo</button><button class="btn btn--ghost" data-print-b>🖨️ Imprimir / PDF</button><button class="btn btn--primary" data-close>Cerrar</button>`,
      onMount(m) {
        m.querySelector("[data-copy-b]").onclick = async () => {
          try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([m.querySelector(".modal__body, [class*=body]").innerText], { type: "text/plain" }) })]); u.toast("Boletín copiado: pégalo en el correo", "ok"); }
          catch (er) { const d = document.createElement("div"); d.contentEditable = "true"; d.innerHTML = html; document.body.appendChild(d); const r = document.createRange(); r.selectNodeContents(d); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); document.execCommand("copy"); d.remove(); u.toast("Boletín copiado: pégalo en el correo", "ok"); }
        };
        m.querySelector("[data-print-b]").onclick = () => { const w = window.open("", "_blank"); if (!w) { u.toast("Permite las ventanas emergentes", "danger"); return; }
          w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<title>${u.esc(tituloDoc)}</title><style>@page{size:A4;margin:10mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0}</style></head><body>${html}</body></html>`);
          w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (x) {} }, 400); };
      } });
  }
  function ediCard(e) {
    const u = ui();
    const evs = e.evidencias || [];
    const T = temaEVI(e);
    return `<div class="card evi-ed" style="border-left:4px solid ${T.c1};--evi1:${T.c1};--evi2:${T.c2};--evis:${T.suave}">
      <div class="card__head"><div><span class="mono">${u.esc(e.codigo || "")}</span>
        <div class="card__title">Edición N.º ${u.esc(pad2(e.numeroEdicion) || "—")} · v${u.esc(e.version || "1")} <span class="evi-ver" style="background:${T.suave};color:${T.c1};border-color:${T.borde}">${u.esc(T.nombre)}</span></div></div>
        <span class="kpi__sub">${u.fechaCL(e.fechaEnvio)}</span></div>
      <div class="kpi__sub" style="margin-bottom:.5rem">${evs.length} evidencia(s)</div>
      ${evs.map((ev, i) => `<div style="border:1px solid var(--border);border-radius:9px;padding:.5rem .6rem;margin-bottom:.4rem">
        <div class="flex" style="justify-content:space-between"><strong style="font-size:13px">Evidencia ${i + 1}</strong>${ev.tipo && ev.tipo !== "—" ? `<span class="tag">${u.esc(ev.tipo)}</span>` : ""}</div>
        <div style="font-size:13px"><strong>${u.esc(ev.trabajo || "")}</strong></div>
        <div class="kpi__sub">${u.esc(ev.area || "")} · ${u.esc(ev.autores || "")} · ${u.esc(ev.anio || "")}</div>
        ${ev.hallazgo ? `<div style="font-size:12.5px" class="narrativo">${u.esc(ev.hallazgo)}</div>` : ""}
        ${ev.enlace ? `<a href="${u.esc(ev.enlace)}" target="_blank" rel="noopener" style="font-size:12.5px">Ver ↗</a>` : ""}
      </div>`).join("") || `<div class="kpi__sub">Sin evidencias en esta edición.</div>`}
      <div class="btn-row" style="margin-top:.4rem">
        <button class="btn btn--primary btn--sm" data-evibol="${e.id}" style="background:${T.c1};border-color:${T.c1}">📰 Ver boletín</button>
        <button class="btn btn--ghost btn--sm" data-eviedit="${e.id}">✏️ Editar edición</button>
        <button class="btn-icon" data-evidel="${e.id}" title="Eliminar">🗑️</button>
      </div></div>`;
  }
  function ediForm(rec, onDone) {
    const u = ui();
    rec = rec || {};
    let evs = rec.evidencias ? JSON.parse(JSON.stringify(rec.evidencias)) : [{}];
    const cabecera = u.formHTML([
      { name: "numeroEdicion", label: "Número de edición", type: "number", value: rec.numeroEdicion || nextEdicion(versionPara(u.hoyISO())) },
      { name: "version", label: "Versión", value: rec.version || String(versionPara(u.hoyISO())) },
      { name: "fechaEnvio", label: "Fecha de envío", type: "date", value: rec.fechaEnvio ? u.isoDay(rec.fechaEnvio) : u.hoyISO() }
    ], {});
    u.modal({
      title: (rec.id ? "Editar" : "Nueva") + " edición EVI", wide: true,
      body: `<p class="card__hint">Formulario compacto, similar a la información enviada por correo.</p>
        ${cabecera}<h4>Evidencias</h4><div id="ev-cards"></div>
        <button class="btn btn--ghost btn--sm" id="addEv" type="button">+ Agregar otra evidencia</button>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar edición</button>`,
      onMount(m) {
        const cards = m.querySelector("#ev-cards");
        function render() {
          cards.innerHTML = evs.map((ev, i) => `<div class="card" style="margin-bottom:.6rem;border-left:4px solid var(--c-celeste)">
            <div class="flex" style="justify-content:space-between;margin-bottom:.4rem"><strong>Evidencia ${i + 1}</strong>
              ${evs.length > 1 ? `<button class="btn-icon" data-rm="${i}" type="button" title="Quitar">🗑️</button>` : ""}</div>
            <div class="form-grid">
              <div class="field"><label>Área</label><select class="select" data-ev="${i}" data-f="area">${["General"].concat(CAT().guiasArea).map(o => `<option ${ev.area === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
              <div class="field"><label>Año</label><input class="input" type="number" data-ev="${i}" data-f="anio" value="${u.esc(ev.anio || "")}"></div>
              <div class="field" style="grid-column:1/-1"><label>Trabajo / título</label><input class="input" data-ev="${i}" data-f="trabajo" value="${u.esc(ev.trabajo || "")}"></div>
              <div class="field" style="grid-column:1/-1"><label>Autores</label><input class="input" data-ev="${i}" data-f="autores" value="${u.esc(ev.autores || "")}"></div>
              <div class="field"><label>Tipo de evidencia</label><select class="select" data-ev="${i}" data-f="tipo">${["—"].concat(TIPO_EVIDENCIA).map(o => `<option ${ev.tipo === o ? "selected" : ""}>${o}</option>`).join("")}</select></div>
              <div class="field"><label>Enlace</label><input class="input" data-ev="${i}" data-f="enlace" value="${u.esc(ev.enlace || "")}"></div>
              <div class="field" style="grid-column:1/-1"><label>Hallazgo principal</label><textarea class="textarea" data-ev="${i}" data-f="hallazgo" rows="2">${u.esc(ev.hallazgo || "")}</textarea></div>
            </div></div>`).join("");
          cards.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { sync(); evs.splice(Number(b.dataset.rm), 1); render(); });
        }
        function sync() {
          cards.querySelectorAll("[data-ev]").forEach(el => {
            const i = Number(el.dataset.ev); evs[i] = evs[i] || {}; evs[i][el.dataset.f] = el.value;
          });
        }
        // Nueva edición: al elegir la fecha de envío se ajustan versión y número (04-01-2027 → v2, Edición N.º 01)
        if (!rec.id) { const fe = m.querySelector('[name="fechaEnvio"]'), ve = m.querySelector('[name="version"]'), ne = m.querySelector('[name="numeroEdicion"]');
          const ajustar = () => { const v = versionPara(fe.value); ve.value = String(v); ne.value = nextEdicion(v); };
          if (fe) fe.addEventListener("change", ajustar);
          if (ve) ve.addEventListener("change", () => { ne.value = nextEdicion(verNum({ version: ve.value })); }); }
        m.querySelector("#addEv").onclick = () => { sync(); evs.push({}); render(); };
        render();
        m.querySelector("[data-save]").onclick = () => {
          sync();
          const d = u.readForm(m);
          d.evidencias = evs.filter(ev => ev.trabajo || ev.autores || ev.hallazgo);
          if (d.fechaEnvio) d.fechaEnvio = new Date(String(d.fechaEnvio).slice(0, 10) + "T12:00:00").toISOString();
          if (rec.id) S().update("edicionesEVI", rec.id, d); else S().insert("edicionesEVI", d, { withCode: true, year: d.fechaEnvio ? new Date(d.fechaEnvio).getFullYear() : undefined });
          u.closeModal(); u.toast("Edición EVI guardada", "ok"); if (onDone) onDone();
        };
      }
    });
  }
  function nextEdicion(version) {
    const list = S().all("edicionesEVI").filter(e => !version || verNum(e) === Number(version));
    return list.length ? Math.max(...list.map(e => Number(e.numeroEdicion) || 0)) + 1 : 1;
  }

  /* ---------- Reconocimientos ---------- */
  /* ---------- Reconocimientos: podio + muro de trofeos (editable) ---------- */
  const PREMIO_META = {
    "Buena práctica del mes": { ic: "🏆", c: "#e0a12f" },
    "Reconocimiento institucional": { ic: "🏛️", c: "#7a5cd0" },
    "Mención destacada": { ic: "🌟", c: "#12b5a5" },
    "Felicitación": { ic: "👏", c: "#1e9fe0" },
    "1° lugar · NT 234": { ic: "🥇", c: "#d4a017" },
    "2° lugar · NT 234": { ic: "🥈", c: "#8a9aa8" },
    "3° lugar · NT 234": { ic: "🥉", c: "#b8733a" },
    "Otro": { ic: "🎖️", c: "#5f7d76" }
  };
  const TEXTO_RECO_DEF = "Por su compromiso y destacada contribución a la promoción de las buenas prácticas clínicas, fortaleciendo la calidad y seguridad en la atención de nuestros pacientes.";
  const textoReco = () => S().getConfig("reconocimientos.texto", TEXTO_RECO_DEF) || TEXTO_RECO_DEF;
  const LUGARES = ["1° lugar · NT 234", "2° lugar · NT 234", "3° lugar · NT 234"];
  // Ranking del período desde el Mapa Inteligente NT 234 (cumplimiento global de cada unidad en ese mes).
  function rankingNT(periodo) {
    const NT = U.ntUtil || {}; if (!NT.globalNT) return [];
    // Sin duplicados (misma unidad y mes): motor único
    return U.calc.nt.dedup(S().all("nt234").filter(m => m.periodo === periodo && m.unidad)).map(m => ({ unidad: m.unidad, pct: NT.globalNT(m) }))
      .filter(x => x.pct != null).sort((a, b) => b.pct - a.pct || a.unidad.localeCompare(b.unidad));
  }
  const periodoLabel = p => { const m = String(p || "").match(/^(\d{4})-(\d{2})/); return m ? ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"][Number(m[2]) - 1] + " " + m[1] : (p || ""); };
  function lugaresHTML(box, rerender) {
    const u = ui(), NT = U.ntUtil || {};
    const pers = NT.periodosNT ? NT.periodosNT(S().all("nt234")) : [];
    if (!pers.length) return `<div class="card reco-nt"><h3 class="card__title">🏅 Lugares del período · Mapa Inteligente NT 234</h3><p class="card__hint">Aún no hay evaluaciones NT 234 registradas para calcular los lugares.</p></div>`;
    const per = box.dataset.recoPer && pers.includes(box.dataset.recoPer) ? box.dataset.recoPer : pers[pers.length - 1];
    const rk = rankingNT(per), unidades = [...new Set(rk.map(x => x.unidad).concat(CAT().unidades || []))];
    const hechos = S().all("reconocimientos").filter(r => r.periodoNT === per && LUGARES.includes(r.tipo));
    const pctDe = un => { const x = rk.find(r => r.unidad === un); return x ? x.pct : null; };
    const fila = (i) => {
      const reg = hechos.find(r => r.tipo === LUGARES[i]); const sug = rk[i] ? rk[i].unidad : "";
      const un = reg ? reg.unidad : sug;
      return `<div class="reco-lugar reco-lugar--${i + 1}">
        <div class="reco-lugar__m">${["🥇", "🥈", "🥉"][i]}<b>${i + 1}° lugar</b></div>
        <div class="reco-lugar__f"><select class="select" data-lug="${i}"><option value="">— Sin asignar —</option>${unidades.map(x => `<option ${x === un ? "selected" : ""}>${u.esc(x)}</option>`).join("")}</select>
          <span class="reco-lugar__pct" data-pct="${i}">${pctDe(un) != null ? pctDe(un) + "% cumplimiento" : ""}${sug && un !== sug ? ` · <span class="muted">sugerido: ${u.esc(sug)}</span>` : ""}</span></div>
        <textarea class="textarea" rows="1" data-obs="${i}" placeholder="Observación (opcional): aparece en el certificado">${u.esc(reg ? reg.observacion || "" : "")}</textarea>
      </div>`;
    };
    return `<div class="card reco-nt">
      <div class="reco-nt__h"><div><h3 class="card__title">🏅 Lugares del período · Mapa Inteligente NT 234</h3>
        <p class="card__hint" style="margin:0">Los lugares se proponen solos según el cumplimiento de cada unidad en el Mapa Inteligente. Solo confirmas (o cambias) la unidad y agregas una observación si corresponde.</p></div>
        <select class="select" id="reco-per" style="width:auto">${pers.slice().reverse().map(p => `<option value="${p}" ${p === per ? "selected" : ""}>${periodoLabel(p)}</option>`).join("")}</select></div>
      ${hechos.length ? `<div class="reco-nt__ok">✅ Lugares confirmados para ${periodoLabel(per)}. Puedes corregirlos y volver a confirmar.</div>` : ""}
      ${[0, 1, 2].map(fila).join("")}
      <div class="reco-nt__txt"><b>Texto del reconocimiento (igual para todas):</b> <span id="reco-txt">${u.esc(textoReco())}</span> <button class="btn btn--ghost btn--sm" id="reco-txt-ed" type="button">✏️</button></div>
      <div class="btn-row" style="justify-content:flex-end;margin-top:.6rem">
        ${hechos.length ? `<button class="btn btn--ghost btn--sm" id="reco-cert">🖨️ Imprimir certificados</button>` : ""}
        <button class="btn btn--primary btn--sm" id="reco-conf">✔ Confirmar lugares</button></div></div>`;
  }
  function lugaresBind(box, rerender) {
    const u = ui(); const per = box.querySelector("#reco-per"); if (!per) return;
    const rk = rankingNT(per.value);
    per.onchange = () => { box.dataset.recoPer = per.value; rerender(); };
    box.querySelectorAll("[data-lug]").forEach(sel => sel.onchange = () => { const x = rk.find(r => r.unidad === sel.value); box.querySelector(`[data-pct="${sel.dataset.lug}"]`).textContent = x ? x.pct + "% cumplimiento" : ""; });
    box.querySelector("#reco-txt-ed").onclick = () => u.modal({ title: "Texto del reconocimiento", body: `<textarea class="textarea" id="rt" rows="4">${u.esc(textoReco())}</textarea>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>Guardar</button>`,
      onMount(m) { m.querySelector("[data-ok]").onclick = () => { S().setConfig("reconocimientos.texto", m.querySelector("#rt").value.trim() || TEXTO_RECO_DEF); u.closeModal(); rerender(); }; } });
    box.querySelector("#reco-conf").onclick = () => {
      const p = per.value, elegidos = [0, 1, 2].map(i => box.querySelector(`[data-lug="${i}"]`).value);
      const dup = elegidos.filter(Boolean).find((x, i, a) => a.indexOf(x) !== i);
      if (dup) { u.toast("La unidad " + dup + " está en dos lugares", "danger"); return; }
      const prev = S().all("reconocimientos").filter(r => r.periodoNT === p && LUGARES.includes(r.tipo));
      const fecha = (() => { const [y, m] = p.split("-").map(Number); const d = new Date(y, m, 0); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
      elegidos.forEach((un, i) => {
        const reg = prev.find(r => r.tipo === LUGARES[i]); const obs = box.querySelector(`[data-obs="${i}"]`).value.trim();
        const x = rk.find(r => r.unidad === un);
        const d = { tipo: LUGARES[i], unidad: un, periodoNT: p, lugar: i + 1, pct: x ? x.pct : null, observacion: obs, motivo: textoReco(),
          buenaPractica: `${i + 1}° lugar en cumplimiento NT 234 · ${periodoLabel(p)}${x ? " (" + x.pct + "%)" : ""}${obs ? " · " + obs : ""}`, responsable: (U.auth.current() || {}).nombre || "" };
        if (!un) { if (reg) S().remove("reconocimientos", reg.id); return; }
        if (reg) S().update("reconocimientos", reg.id, d); else S().insert("reconocimientos", Object.assign({ fecha }, d));
      });
      u.toast("Lugares de " + periodoLabel(p) + " confirmados", "ok"); rerender(true);
    };
    const cb = box.querySelector("#reco-cert"); if (cb) cb.onclick = () => imprimirCertificados(per.value);
  }
  function imprimirCertificados(p) {
    const u = ui();
    const regs = S().all("reconocimientos").filter(r => r.periodoNT === p && LUGARES.includes(r.tipo)).sort((a, b) => (a.lugar || 0) - (b.lugar || 0));
    if (!regs.length) { u.toast("Primero confirma los lugares", "warn"); return; }
    const logo = new URL("assets/img/huap-logo.png", location.href).href;
    const C = ["#c9a227", "#8a9aa8", "#b8733a"];
    const pag = r => { const c = C[(r.lugar || 1) - 1];
      return `<section class="cert"><div class="cert__in" style="--cc:${c}">
        <img class="cert__logo" src="${logo}" alt="HUAP">
        <div class="cert__org">Unidad de Buenas Prácticas Clínicas · Subdirección de Gestión del Cuidado<br>Hospital de Urgencia Asistencia Pública</div>
        <div class="cert__k">Certificado de reconocimiento</div>
        <div class="cert__a">Se otorga a la unidad</div>
        <div class="cert__u">${u.esc(r.unidad)}</div>
        <div class="cert__l">${["🥇", "🥈", "🥉"][(r.lugar || 1) - 1]} ${r.lugar}° lugar · Cumplimiento Norma Técnica 234 · ${u.esc(periodoLabel(r.periodoNT))}${r.pct != null ? ` · ${r.pct}%` : ""}</div>
        <hr class="cert__hr">
        <p class="cert__t">${u.esc(r.motivo || textoReco())}</p>
        ${r.observacion ? `<p class="cert__o">${u.esc(r.observacion)}</p>` : ""}
        <div class="cert__f"><div><span></span>Enfermero Coordinador<br>Unidad de Buenas Prácticas Clínicas</div></div>
      </div></section>`; };
    const w = window.open("", "_blank"); if (!w) { u.toast("Permite las ventanas emergentes para imprimir", "danger"); return; }
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<title>Certificados NT 234 · ${u.esc(periodoLabel(p))}</title><style>
      @page{size:A4 landscape;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Georgia,'Times New Roman',serif;color:#34465a}
      .cert{width:297mm;height:210mm;padding:12mm;page-break-after:always;break-after:page}.cert:last-child{page-break-after:auto}
      .cert__in{height:100%;border:3px solid var(--cc);outline:1px solid var(--cc);outline-offset:-9px;padding:14mm 22mm;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center}
      .cert__logo{width:64px;height:64px;object-fit:contain}.cert__org{font-family:'Segoe UI',Arial,sans-serif;font-size:11pt;color:#0d5044;margin:6px 0 14px;line-height:1.4}
      .cert__k{font-size:30pt;color:#0d5044;letter-spacing:1px}.cert__a{font-size:13pt;margin-top:10px;font-style:italic}
      .cert__u{font-size:28pt;font-weight:700;color:#17263d;margin:6px 0}.cert__l{font-family:'Segoe UI',Arial,sans-serif;font-size:13pt;font-weight:700;color:var(--cc)}
      .cert__hr{width:70%;border:none;border-top:1px solid #9aa6b2;margin:16px auto}.cert__t{font-size:14pt;line-height:1.5;max-width:200mm;margin:0}
      .cert__o{font-size:12pt;font-style:italic;margin:10px 0 0;max-width:200mm}
      .cert__f{display:flex;justify-content:center;margin-top:24mm;text-align:center;font-family:'Segoe UI',Arial,sans-serif;font-size:10pt}.cert__f small{font-size:9pt;color:#5b6b7c}.cert__f span{display:block;width:70mm;border-top:1px solid #34465a;margin:0 auto 4px}
    </style></head><body>${regs.map(pag).join("")}</body></html>`);
    w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 700);
  }
  const PREMIOS = Object.keys(PREMIO_META);
  const pMeta = t => PREMIO_META[t] || PREMIO_META["Otro"];

  function confettiBurst(host) {
    if (!host) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (reduce) return;
    const colors = ["#e0a12f", "#12b5a5", "#7a5cd0", "#1e9fe0", "#e0526f", "#37a04a", "#f2c53d"];
    const wrap = document.createElement("div"); wrap.className = "confetti";
    for (let i = 0; i < 46; i++) {
      const s = document.createElement("i");
      s.style.left = (Math.random() * 100).toFixed(1) + "%";
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 0.6).toFixed(2) + "s";
      s.style.animationDuration = (1.6 + Math.random() * 1.3).toFixed(2) + "s";
      if (i % 3 === 0) { s.style.width = "7px"; s.style.height = "7px"; s.style.borderRadius = "50%"; }
      wrap.appendChild(s);
    }
    host.appendChild(wrap);
    setTimeout(() => wrap.remove(), 3400);
  }

  function reconocimientos(box) {
    const u = ui();
    let prevLeader = null;
    const render = (celebrate) => {
      const list = S().all("reconocimientos").sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
      const now = new Date(), mesActual = now.getFullYear() + "-" + now.getMonth();
      const esteMes = list.filter(r => { const d = new Date(r.fecha); return !isNaN(d) && (d.getFullYear() + "-" + d.getMonth()) === mesActual; }).length;

      // Ranking de unidades (podio)
      const byUnit = {};
      list.forEach(r => { const un = r.unidad || "Sin unidad"; byUnit[un] = (byUnit[un] || 0) + 1; });
      // En empates, el líder actual conserva la corona (solo se pierde si alguien lo supera).
      const ranking = Object.keys(byUnit).map(k => ({ unidad: k, n: byUnit[k] }))
        .sort((a, b) => b.n - a.n || (a.unidad === prevLeader ? -1 : b.unidad === prevLeader ? 1 : 0));
      const top = ranking.slice(0, 3);
      const medal = ["🥇", "🥈", "🥉"];
      const spots = [{ t: top[1], p: 2 }, { t: top[0], p: 1 }, { t: top[2], p: 3 }].filter(x => x.t);
      const rey = top[0];
      const nuevoLider = !!(celebrate && rey && prevLeader && rey.unidad !== prevLeader);
      const corona = rey ? `<div class="reco-corona${nuevoLider ? " reco-corona--nuevo" : ""}">
          ${nuevoLider ? `<div class="reco-corona__flash">👑 ¡Nueva unidad líder!</div>` : ""}
          <img class="reco-corona__evi" src="assets/img/evi-full.png?v=20260731yy" alt="EVI, mascota de la UBPC">
          <div class="reco-corona__msg">
            <strong>🎉 ¡EVI corona a <span>${u.esc(rey.unidad)}</span> como la unidad más reconocida!</strong>
            <span>${rey.n} reconocimiento${rey.n !== 1 ? "s" : ""} · ¡Sigan fortaleciendo el cuidado con evidencia!</span>
          </div></div>` : "";
      const podio = top.length ? `<div class="card reco-podio-card">
          <h3 class="card__title" style="text-align:center">🏆 Podio de unidades más reconocidas</h3>
          ${corona}
          <div class="reco-podio">${spots.map(({ t, p }) => `
            <div class="podio__spot podio__spot--${p}">
              <div class="podio__medal">${medal[p - 1]}</div>
              <div class="podio__unit">${u.esc(t.unidad)}</div>
              <div class="podio__count">${t.n} reconocimiento${t.n !== 1 ? "s" : ""}</div>
              <div class="podio__base"><span>${p}°</span></div>
            </div>`).join("")}</div></div>` : "";

      const wall = list.length
        ? `<div class="grid grid--3">${list.map(r => {
            const m = pMeta(r.tipo);
            return `<div class="trophy" style="--tc:${m.c}">
              <div class="trophy__top"><span class="trophy__ic">${m.ic}</span>
                <div class="trophy__acts">
                  <button class="btn btn--ghost btn--sm" data-edit="${r.id}" title="Editar">✏️</button>
                  <button class="btn btn--ghost btn--sm" data-del="${r.id}" title="Eliminar">🗑️</button></div></div>
              <div class="trophy__tipo">${u.esc(r.tipo || "Reconocimiento")}</div>
              <div class="trophy__unit">${u.esc(r.unidad || "—")}</div>
              ${r.motivo ? `<p class="trophy__motivo">${u.esc(r.motivo)}</p>` : ""}
              ${r.buenaPractica ? `<div class="trophy__bp"><span>Buena práctica</span>${u.esc(r.buenaPractica)}</div>` : ""}
              <div class="trophy__foot">${u.fechaCL(r.fecha)}${r.responsable ? " · " + u.esc(r.responsable) : ""}</div>
            </div>`;
          }).join("")}</div>`
        : u.empty("Aún no hay reconocimientos registrados.", "Agrega el primero y arma el podio de unidades destacadas.", "🏆");

      box.innerHTML = `<div class="grid grid--kpi" style="margin-bottom:1rem">
          ${kpiMini("Reconocimientos", list.length, "Registrados en total", "info", "🏆")}
          ${kpiMini("Unidades reconocidas", ranking.length, "Con al menos uno", "ok", "🏥")}
          ${kpiMini("Este mes", esteMes, "Reconocimientos del mes", "warn", "📅")}
        </div>
        <div id="reco-lugares">${lugaresHTML(box)}</div>
        ${podio}
        <div class="section__head" style="margin-top:1.1rem"><h2 class="section__title">Muro de reconocimientos</h2>
          <button class="btn btn--primary btn--sm" id="reco-new">+ Nuevo reconocimiento</button></div>
        ${wall}`;

      lugaresBind(box, (c) => render(!!c));
      document.getElementById("reco-new").onclick = () => recoForm(null, () => render(true));
      box.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => recoForm(S().get("reconocimientos", b.dataset.edit), () => render(false)));
      box.querySelectorAll("[data-del]").forEach(b => b.onclick = () =>
        u.confirmDelete("¿Eliminar este reconocimiento?", () => { S().remove("reconocimientos", b.dataset.del); render(false); }));

      if (celebrate && top.length) {
        const host = box.querySelector(".reco-podio-card");
        confettiBurst(host);
        if (nuevoLider) { confettiBurst(host); u.toast("👑 ¡" + rey.unidad + " es la nueva unidad líder!", "ok"); }
      }
      prevLeader = rey ? rey.unidad : null;
    };
    render(true);
  }

  function recoForm(rec, done) {
    const u = ui();
    u.modal({
      title: rec ? "Editar reconocimiento" : "Nuevo reconocimiento",
      body: u.formHTML([
        { name: "fecha", label: "Fecha", type: "date", required: true, value: rec ? rec.fecha : u.hoyISO() },
        { name: "unidad", label: "Unidad", type: "select", options: CAT().unidades, placeholder: "Seleccionar…", value: rec ? rec.unidad : "" },
        { name: "tipo", label: "Premio / distinción", type: "select", options: PREMIOS, value: rec ? rec.tipo : "Buena práctica del mes" },
        { name: "motivo", label: "Motivo (¿por qué el premio?)", type: "textarea", full: true, value: rec ? rec.motivo : "" },
        { name: "buenaPractica", label: "Buena práctica destacada", type: "textarea", full: true, value: rec ? rec.buenaPractica : "" },
        { name: "responsable", label: "Responsable", value: rec ? rec.responsable : "" }
      ], {}),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar</button>`,
      onMount(m) {
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          if (!d.fecha || !d.unidad) { u.toast("Completa la fecha y la unidad", "danger"); return; }
          if (rec) S().update("reconocimientos", rec.id, d); else S().insert("reconocimientos", d);
          u.closeModal(); u.toast(rec ? "Reconocimiento actualizado" : "Reconocimiento registrado", "ok"); done();
        };
      }
    });
  }

  Object.assign(U.coord.views, { m4 });
  Object.assign(U.coord.binders, { m4: m4Bind });
  // Módulo EVI reutilizable (para que también lo use el Referente).
  U.eviModule = { mount: evi };
})();
