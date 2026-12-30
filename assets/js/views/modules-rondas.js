/* ============================================================
   RONDAS CLÍNICAS UBPC — submódulo de Norma Técnica 234
   Acompañamiento clínico y mejora continua (ciencia de implementación RNAO):
   Identificar → Intervenir → Comprometer → Dar seguimiento → Evaluar.
   - Colección propia «rondasClinicas»: NO lee ni escribe las mediciones
     oficiales de la NT 234 (nt234 / planesNT234 / epiLPP).
   - No es una auditoría: no calcula cumplimiento de la NT 234.
   - No registra datos identificables de pacientes.
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui;
  const esc = s => ui().esc(s);
  const COL = "rondasClinicas";

  // Programa al que pertenece la ronda: NT 234 (LPP) o Programa BPSO (una guía RNAO).
  const PROGRAMAS = ["NT 234", "BPSO"];
  const PROG_LBL = { "NT 234": "NT 234 · LPP", "BPSO": "Programa BPSO" };
  const progDe = r => r && r.programa === "BPSO" ? "BPSO" : "NT 234";   // registros antiguos = NT 234
  const guiasBPSO = () => { const g = (U.data.CAT.guiasArea || []).slice(); S().all("guiasBPSO").forEach(x => { const n = x.area || x.nombre; if (n && !g.includes(n)) g.push(n); }); return g; };
  const TEMAS_BPSO = ["Recomendaciones de la guía", "Valoración según la guía", "Intervenciones de la guía", "Registro e indicadores de la guía", "Educación al paciente y familia", "Rol de los Champions", "Barreras de implementación", "Otros"];
  // Comprensión del personal tras la ronda (semáforo)
  const COMPR = ["Adecuada", "Parcial", "Insuficiente"];
  const COMPR_C = { "Adecuada": "#1f9d57", "Parcial": "#e0912f", "Insuficiente": "#c62f3b", "Sin evaluar": "#8a94a6" };
  const comprDe = r => COMPR.includes(r && r.comprension) ? r.comprension : "Sin evaluar";
  // Buena práctica clínica evaluada en la ronda
  const practicaDe = r => progDe(r) === "BPSO" ? "BPSO · " + (r.guia || "Guía sin especificar") : "NT 234 · Prevención de LPP";
  const MOTIVOS = ["Acompañamiento programado", "Brecha identificada en auditoría", "Solicitud de la unidad", "Seguimiento de intervención", "Refuerzo de buenas prácticas", "Otro"];
  const TEMAS = ["Valoración y reevaluación del riesgo", "Plan preventivo", "Cambios de posición", "Superficies de apoyo", "Protección de prominencias óseas", "Manejo de humedad y DAI", "Prevención de LPP asociadas a dispositivos médicos", "Evaluación nutricional", "Registros clínicos", "Otros"];
  const BARRERAS = ["Brecha de conocimiento", "Dificultades en la aplicación clínica", "Falta de insumos", "Sobrecarga asistencial", "Organización del trabajo", "Dificultades en los registros", "Comunicación del equipo", "Resistencia al cambio", "Condición clínica del paciente", "Sin barreras identificadas", "Otra"];
  const FACILITADORES = ["Compromiso del equipo", "Participación de Champions", "Apoyo de la jefatura", "Disponibilidad de recursos", "Conocimiento de las recomendaciones", "Buena organización del trabajo", "Otros"];
  const INTERV = ["Orientación clínica", "Educación en terreno", "Demostración práctica", "Retroalimentación", "Coordinación con jefatura", "Coordinación con otras unidades", "Gestión de recursos", "Otra"];
  const ESTADOS = ["Pendiente", "En proceso", "Cerrado"];
  const RESULTADOS = ["Pendiente de evaluación", "Resuelta", "Parcialmente resuelta", "No resuelta"];
  const SIN_BAR = "Sin barreras identificadas";
  const OTRO = /^Otr[oa]s?$/;
  const RES_C = { "Resuelta": "#1f9d57", "Parcialmente resuelta": "#e0912f", "No resuelta": "#c62f3b", "Pendiente de evaluación": "#8a94a6" };
  const EST_B = { "Pendiente": "warn", "En proceso": "info", "Cerrado": "ok" };
  const PAL = ["#0f8f83", "#1e6fd0", "#7a5cd0", "#e0912f", "#d64550", "#12b5a5", "#5b34b0", "#ca8a04", "#0891b2", "#be185d"];
  const MC = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  // RUT chileno (posible dato identificable de paciente)
  const RX_RUT = /\b\d{1,2}\.?\d{3}\.?\d{3}\s*-\s*[\dkK]\b/;

  const TABS = [
    { k: "resumen", l: "Resumen", c: "#0f8f83" },
    { k: "nueva", l: "Nueva ronda", c: "#1e6fd0" },
    { k: "historial", l: "Historial de rondas", c: "#7a5cd0" },
    { k: "seguimiento", l: "Seguimiento de intervenciones", c: "#e0912f" }
  ];
  const st = { prog: "Todos", tab: "resumen", editId: null, anio: String(new Date().getFullYear()), uni: "Todas",
    f: { desde: "", hasta: "", unidad: "", prof: "", tema: "", barrera: "", estado: "" },
    sf: { estado: "abiertos", unidad: "" }, rep: { tipo: "mes", mes: "", anio: "" } };

  /* ---------- Utilidades ---------- */
  const pad = n => String(n).padStart(2, "0");
  const ahoraLocal = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const hoy = () => ui().hoyISO();
  const masDias = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const dia = r => String(r.fecha || "").slice(0, 10);
  const fh = v => { const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(v || ""); return m ? `${m[3]}-${m[2]}-${m[1]}${m[4] ? " " + m[4] + ":" + m[5] : ""}` : "—"; };
  const fd = v => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || ""); return m ? `${m[3]}-${m[2]}-${m[1]}` : "—"; };
  const nf = v => Number(v || 0).toLocaleString("es-CL");
  const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : null;
  const pcs = v => v == null ? "—" : v.toLocaleString("es-CL", { maximumFractionDigits: 1 }) + "%";
  const arr = v => Array.isArray(v) ? v : (v ? [v] : []);
  const metaAnual = () => Math.max(1, Number(S().getConfig("rondas.metaAnual", 24)) || 24);
  // Todas las rondas del programa activo (st.prog: "Todos" | "NT 234" | "BPSO")
  const rondasAll = () => S().all(COL).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  const rondas = () => rondasAll().filter(r => st.prog === "Todos" || progDe(r) === st.prog);
  const unidades = () => U.data.CAT.unidades.filter(x => !/^todas/i.test(x));
  const personas = () => [...new Set(S().all("usuarios").map(u => u.nombre).concat(S().all("redChampion").map(c => c.nombre)).filter(Boolean).map(s => String(s).trim()))].sort((a, b) => a.localeCompare(b, "es"));
  const yo = () => { const u = U.auth && U.auth.current && U.auth.current(); return u ? u.nombre : ""; };
  // Etiqueta con texto libre de «Otro/Otra»
  const conOtro = (lista, otro) => arr(lista).map(x => OTRO.test(x) && otro ? `${x}: ${otro}` : x);
  const vencido = c => c.estado !== "Cerrado" && c.fechaSeg && c.fechaSeg < hoy();
  const evaluada = c => ["Resuelta", "Parcialmente resuelta", "No resuelta"].includes(c.resultado);
  function compromisos(list) {
    const out = [];
    (list || rondas()).forEach(r => arr(r.compromisos).forEach(c => out.push(Object.assign({ ronda: r }, c))));
    return out;
  }
  function anios() {
    const ys = new Set(rondas().map(r => dia(r).slice(0, 4)).filter(Boolean)); ys.add(String(new Date().getFullYear()));
    return [...ys].sort().reverse();
  }
  function contar(list, campo, excluir) {
    const m = new Map();
    list.forEach(r => arr(r[campo]).forEach(x => { if (excluir && excluir.includes(x)) return; m.set(x, (m.get(x) || 0) + 1); }));
    return [...m.entries()].map(([l, v]) => ({ l, v })).sort((a, b) => b.v - a.v);
  }
  function stats(list) {
    const cs = compromisos(list);
    const nBar = list.reduce((s, r) => s + arr(r.barreras).filter(b => b !== SIN_BAR).length, 0);
    const res = cs.filter(c => c.resultado === "Resuelta").length, ev = cs.filter(evaluada).length;
    return {
      n: list.length, func: list.reduce((s, r) => s + (Number(r.funcionarios) || 0), 0),
      unis: new Set(list.map(r => r.unidad).filter(Boolean)).size, nBar, res, ev, pRes: pct(res, ev),
      parc: cs.filter(c => c.resultado === "Parcialmente resuelta").length,
      pend: cs.filter(c => c.estado !== "Cerrado").length, venc: cs.filter(vencido).length, cs
    };
  }
  // Barreras que se repiten en la misma unidad (≥ 2 rondas)
  function recurrentes(list) {
    const m = new Map();
    list.forEach(r => arr(r.barreras).filter(b => b !== SIN_BAR).forEach(b => {
      const k = r.unidad + "|" + b; const e = m.get(k) || { unidad: r.unidad, barrera: b, n: 0, ult: "" };
      e.n++; if (dia(r) > e.ult) e.ult = dia(r); m.set(k, e);
    }));
    return [...m.values()].filter(e => e.n >= 2).sort((a, b) => b.n - a.n || a.unidad.localeCompare(b.unidad));
  }

  /* ---------- Gráficos simples (HTML) ---------- */
  function hbars(items, color, max) {
    if (!items.length) return `<p class="lpx-empty">Sin registros en el período.</p>`;
    const mx = max || Math.max(...items.map(i => i.v), 1);
    return `<div class="lpx-hb">${items.map((it, i) => `<div class="lpx-hb__r"><span class="lpx-hb__l" title="${esc(it.l)}">${esc(it.l)}</span>
      <span class="lpx-hb__t"><span class="lpx-hb__f" style="width:${Math.max(3, it.v / mx * 100)}%;background:${it.c || color || PAL[i % PAL.length]}"></span></span><span class="lpx-hb__v">${nf(it.v)}</span></div>`).join("")}</div>`;
  }
  function mesesUnidad(list, anio) {
    const tops = contar(list.map(r => ({ u: [r.unidad] })), "u").map(x => x.l);
    const main = tops.slice(0, 7), col = u => main.includes(u) ? PAL[main.indexOf(u) % PAL.length] : "#b8c2cf";
    const M = Array.from({ length: 12 }, () => new Map());
    list.forEach(r => { const m = Number(dia(r).slice(5, 7)) - 1; if (m < 0 || dia(r).slice(0, 4) !== anio) return; const u = main.includes(r.unidad) ? r.unidad : "Otras unidades"; M[m].set(u, (M[m].get(u) || 0) + 1); });
    const tot = M.map(m => [...m.values()].reduce((a, b) => a + b, 0)), mx = Math.max(...tot, 1);
    const meta = metaAnual() / 12;
    if (!list.length) return `<p class="lpx-empty">Sin rondas registradas en ${esc(anio)}.</p>`;
    return `<div class="rcx-mes">${M.map((m, i) => `<div class="rcx-mes__c"><span class="rcx-mes__n">${tot[i] || ""}</span><div class="rcx-mes__b" style="height:${tot[i] / mx * 100}%">${[...m.entries()].map(([u, v]) => `<i style="flex:${v};background:${u === "Otras unidades" ? "#b8c2cf" : col(u)}" title="${esc(u)}: ${v}"></i>`).join("")}</div><span class="rcx-mes__l">${MC[i]}</span></div>`).join("")}
</div>
      <div class="lpx-leg">${main.map(u => `<span><i style="background:${col(u)}"></i>${esc(u)}</span>`).join("")}${tops.length > main.length ? `<span><i style="background:#b8c2cf"></i>Otras unidades</span>` : ""}<span class="lpx-note">Ritmo para la meta anual: ${(Math.round(meta * 10) / 10).toLocaleString("es-CL")} ronda(s) por mes</span></div>`;
  }
  function resolucion(cs) {
    if (!cs.length) return `<p class="lpx-empty">Aún no hay barreras con seguimiento comprometido.</p>`;
    const items = RESULTADOS.map(r => ({ l: r, v: cs.filter(c => (c.resultado || "Pendiente de evaluación") === r).length, c: RES_C[r] })).filter(x => x.v);
    return `<div class="rcx-seg">${items.map(i => `<i style="flex:${i.v};background:${i.c}" title="${esc(i.l)}: ${i.v}">${i.v}</i>`).join("")}</div>
      <div class="lpx-leg">${items.map(i => `<span><i style="background:${i.c}"></i>${esc(i.l)} · <b>${i.v}</b> (${pcs(pct(i.v, cs.length))})</span>`).join("")}</div>`;
  }
  const kpi = (v, l, s, c, hero) => `<div class="lpx-k${hero ? " lpx-k--hero" : ""}" style="--kc:${c}"><span class="lpx-k__v">${v}</span><span class="lpx-k__l">${esc(l)}</span>${s ? `<span class="lpx-k__s">${s}</span>` : ""}</div>`;

  /* ---------- Render principal ---------- */
  function render(box, params) {
    if (params && params.rt && TABS.some(t => t.k === params.rt)) { st.tab = params.rt; params.rt = null; }
    if (params && params.prog) { st.prog = params.prog; st.fijo = params.prog; }
    box.innerHTML = `<div class="rcx">
      <div class="rcx-hero"><div><span class="rcx-hero__k">Acompañamiento clínico · Ciencia de implementación RNAO</span><h2>Rondas Clínicas UBPC${st.prog !== "Todos" ? " · " + esc(PROG_LBL[st.prog]) : ""}</h2>
        <p>Identificar → Intervenir → Comprometer → Dar seguimiento → Evaluar. Un solo registro para NT 234 y Programa BPSO; no es una auditoría ni modifica los indicadores oficiales.</p></div>
        <div class="rcx-prog no-print" role="group" aria-label="Programa">${["Todos"].concat(PROGRAMAS).map(p => `<button class="rcx-prog__b${st.prog === p ? " is-on" : ""}" data-prog="${p}">${p === "Todos" ? "Ambos programas" : esc(PROG_LBL[p])} <b>${p === "Todos" ? rondasAll().length : rondasAll().filter(r => progDe(r) === p).length}</b></button>`).join("")}</div></div>
      <div class="rcx-tabs no-print" role="tablist">${TABS.map(t => `<button class="rcx-tab${st.tab === t.k ? " is-on" : ""}" style="--tc:${t.c}" data-rt="${t.k}">${esc(t.l)}${t.k === "seguimiento" ? badgeVenc() : ""}</button>`).join("")}</div>
      <div id="rcx-body"></div></div>`;
    box.querySelectorAll("[data-prog]").forEach(b => b.onclick = () => { st.prog = b.dataset.prog; render(box); });
    box.querySelectorAll("[data-rt]").forEach(b => b.onclick = () => { if (b.dataset.rt !== "nueva") st.editId = null; st.tab = b.dataset.rt; render(box); });
    const body = box.querySelector("#rcx-body");
    ({ resumen, nueva: formulario, historial, seguimiento })[st.tab](body, box);
  }
  function badgeVenc() { const n = compromisos().filter(vencido).length; return n ? ` <span class="rcx-tab__b" title="Seguimientos vencidos">${n}</span>` : ""; }
  function alertaVencidos(box, list) {
    const v = compromisos(list).filter(vencido);
    if (!v.length) return "";
    return `<div class="lpx-alert lpx-alert--rojo rcx-alert"><span>⏰</span><div><b>${v.length} seguimiento(s) vencido(s).</b> ${v.slice(0, 3).map(c => `${esc(c.ronda.unidad)} · ${esc(c.barrera)} (${fd(c.fechaSeg)})`).join(" · ")}${v.length > 3 ? " …" : ""}
      <button class="btn btn--sm btn--ghost no-print" data-go-seg style="margin-left:.4rem">Ver seguimientos</button></div></div>`;
  }

  /* ---------- 1. Resumen ---------- */
  function resumen(body, box) {
    const ys = anios(); if (!ys.includes(st.anio)) st.anio = ys[0];
    const all = rondas().filter(r => dia(r).slice(0, 4) === st.anio);
    const unis = [...new Set(all.map(r => r.unidad))].sort();
    if (st.uni !== "Todas" && !unis.includes(st.uni)) st.uni = "Todas";
    const list = st.uni === "Todas" ? all : all.filter(r => r.unidad === st.uni);
    const E = stats(list), meta = metaAnual(), pm = pct(all.length, meta);
    body.innerHTML = `<div class="lpx-bar no-print"><div class="lpx-bar__l">
        <select class="select lpx-sel" id="rcx-anio" aria-label="Año">${ys.map(y => `<option${y === st.anio ? " selected" : ""}>${y}</option>`).join("")}</select>
        <select class="select lpx-sel" id="rcx-uni" aria-label="Unidad"><option value="Todas">Todas las unidades</option>${unis.map(u => `<option${u === st.uni ? " selected" : ""}>${esc(u)}</option>`).join("")}</select></div>
        <div class="lpx-bar__r"><a class="btn btn--ghost btn--sm" href="#/coord/reportes?rep=rondas">📑 Reporte institucional</a><button class="btn btn--ghost btn--sm" id="rcx-meta">🎯 Meta anual: ${meta}</button><button class="btn btn--ghost btn--sm" id="rcx-print">🖨️ Imprimir</button><button class="btn btn--primary btn--sm" data-go-new>＋ Nueva ronda</button></div></div>
      <div id="rcx-dash">
      ${alertaVencidos(box, list)}
      <div class="lpx-kpis rcx-kpis">
        ${kpi(meta, "Meta anual de rondas", `Año ${esc(st.anio)} · configurable`, "#5b6b7c")}
        ${kpi(nf(all.length), "Rondas realizadas", st.uni === "Todas" ? "Total del año" : `${nf(list.length)} en ${esc(st.uni)}`, "#1e6fd0", true)}
        ${kpi(pcs(pm), "Cumplimiento de la meta", `<span class="rcx-pb"><i style="width:${Math.min(100, pm || 0)}%;background:${(pm || 0) >= 100 ? "#1f9d57" : "#1e6fd0"}"></i></span>`, (pm || 0) >= 100 ? "#1f9d57" : "#1e6fd0", true)}
        ${kpi(nf(E.func), "Funcionarios abordados", "Suma de las rondas", "#0f8f83")}
        ${kpi(nf(E.unis), "Unidades intervenidas", "Unidades distintas", "#12b5a5")}
        ${kpi(nf(E.nBar), "Barreras identificadas", "Excluye «sin barreras»", "#7a5cd0")}
        ${kpi(nf(E.res), "Barreras resueltas", `${nf(E.parc)} parcialmente resuelta(s)`, "#1f9d57")}
        ${kpi(pcs(E.pRes), "Resolución de barreras evaluadas", `${nf(E.res)} de ${nf(E.ev)} evaluada(s)`, "#1f9d57", true)}
        ${kpi(nf(E.pend), "Compromisos pendientes", "Pendiente o en proceso", "#e0912f")}
        ${kpi(nf(E.venc), "Seguimientos vencidos", E.venc ? "Requieren gestión" : "Al día", E.venc ? "#c62f3b" : "#1f9d57", true)}
      </div>
      <div class="lpx-grid">
        <div class="card lpx-ch lpx-ch--wide"><div class="lpx-ch__h"><h3>Rondas realizadas por mes y unidad</h3><span>${esc(st.anio)}${st.uni !== "Todas" ? " · " + esc(st.uni) : ""}</span></div>${mesesUnidad(list, st.anio)}</div>
        <div class="card lpx-ch"><div class="lpx-ch__h"><h3>Principales barreras identificadas</h3><span>N° de rondas en que se identificó</span></div>${hbars(contar(list, "barreras", [SIN_BAR]).slice(0, 8), "#7a5cd0")}</div>
        <div class="card lpx-ch"><div class="lpx-ch__h"><h3>Facilitadores identificados</h3><span>N° de rondas</span></div>${hbars(contar(list, "facilitadores").slice(0, 8), "#0f8f83")}</div>
        <div class="card lpx-ch"><div class="lpx-ch__h"><h3>Temas abordados</h3><span>N° de rondas</span></div>${hbars(contar(list, "temas").slice(0, 10), "#1e6fd0")}</div>
        <div class="card lpx-ch"><div class="lpx-ch__h"><h3>Intervenciones realizadas</h3><span>N° de rondas</span></div>${hbars(contar(list, "intervenciones").slice(0, 8), "#e0912f")}</div>
        <div class="card lpx-ch lpx-ch--wide"><div class="lpx-ch__h"><h3>Estado de resolución de las barreras</h3><span>Barreras con seguimiento comprometido (${nf(E.cs.length)})</span></div>${resolucion(E.cs)}</div>
      </div>
      <p class="lpx-note">Fuente: registros de Rondas Clínicas UBPC. Estos datos muestran el acompañamiento de la UBPC y no modifican los indicadores oficiales de cumplimiento de la NT 234.</p></div>`;
    body.querySelector("#rcx-anio").onchange = e => { st.anio = e.target.value; render(box); };
    body.querySelector("#rcx-uni").onchange = e => { st.uni = e.target.value; render(box); };
    body.querySelector("#rcx-print").onclick = () => ui().printDash(body.querySelector("#rcx-dash"), `Rondas Clínicas UBPC · ${st.anio}${st.uni !== "Todas" ? " · " + st.uni : ""}`);
    body.querySelector("#rcx-meta").onclick = () => editarMeta(box);
    comunes(body, box);
  }
  function comunes(body, box) {
    body.querySelectorAll("[data-go-new]").forEach(b => b.onclick = () => { st.editId = null; st.tab = "nueva"; render(box); });
    body.querySelectorAll("[data-go-seg]").forEach(b => b.onclick = () => { st.tab = "seguimiento"; st.sf.estado = "vencidos"; render(box); });
  }
  function editarMeta(box) {
    ui().modal({ title: "Meta anual de rondas clínicas", body: `<div class="field"><label>N° de rondas por año</label><input class="input" type="number" min="1" step="1" id="rcx-m" value="${metaAnual()}"></div><p class="lpx-note">Valor inicial sugerido: 24 (dos rondas mensuales).</p>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>Guardar</button>`,
      onMount(m) { m.querySelector("[data-ok]").onclick = () => { const v = Math.round(Number(m.querySelector("#rcx-m").value)); if (!(v >= 1)) return ui().toast("Ingresa un número válido", "danger"); S().setConfig("rondas.metaAnual", v); ui().closeModal(); ui().toast("Meta actualizada", "ok"); render(box); }; } });
  }

  /* ---------- 2. Nueva ronda / edición ---------- */
  const chips = (name, opts, sel, multi) => `<div class="rcx-chips" data-chips="${name}" data-multi="${multi ? 1 : 0}">${opts.map(o => `<button type="button" class="rcx-chip${arr(sel).includes(o) ? " is-on" : ""}${o === SIN_BAR ? " rcx-chip--none" : ""}" data-v="${esc(o)}" aria-pressed="${arr(sel).includes(o)}">${esc(o)}</button>`).join("")}</div>`;
  const otroInp = (name, val, vis) => `<input class="input rcx-otro" data-otro="${name}" placeholder="Especificar…" maxlength="120" value="${esc(val || "")}"${vis ? "" : " hidden"}>`;
  function compHTML(c, barreras, i) {
    const bOpts = [...new Set(barreras.filter(b => b !== SIN_BAR).concat(c.barrera ? [c.barrera] : []))];
    return `<div class="rcx-comp" data-cid="${esc(c.id || "")}"><div class="rcx-comp__h"><b>Compromiso ${i + 1}</b>${c.historial && c.historial.length > 1 ? `<span class="lpx-note">${c.historial.length} registro(s) en su historial</span>` : ""}<button type="button" class="btn btn--ghost btn--sm" data-rm-comp title="Quitar">✕</button></div>
      <div class="rcx-g3">
        <div class="field"><label>Barrera que requiere seguimiento *</label><select class="select" data-c="barrera"><option value="">Seleccionar…</option>${bOpts.map(b => `<option${b === c.barrera ? " selected" : ""}>${esc(b)}</option>`).join("")}</select></div>
        <div class="field rcx-span2"><label>Acción comprometida *</label><input class="input" data-c="accion" maxlength="240" value="${esc(c.accion || "")}" placeholder="Ej.: reforzar reevaluación del riesgo en cada turno"></div>
        <div class="field"><label>Responsable *</label><input class="input" data-c="responsable" list="rcx-pers" value="${esc(c.responsable || "")}"></div>
        <div class="field"><label>Fecha de seguimiento *</label><input class="input" type="date" data-c="fechaSeg" value="${esc(c.fechaSeg || masDias(14))}"></div>
        <div class="field"><label>Estado</label><select class="select" data-c="estado">${ESTADOS.map(e => `<option${e === (c.estado || "Pendiente") ? " selected" : ""}>${e}</option>`).join("")}</select></div>
        <div class="field"><label>Resultado</label><select class="select" data-c="resultado">${RESULTADOS.map(e => `<option${e === (c.resultado || "Pendiente de evaluación") ? " selected" : ""}>${e}</option>`).join("")}</select></div>
        <div class="field rcx-span2"><label>Observaciones</label><input class="input" data-c="obs" maxlength="300" value="${esc(c.obs || "")}"></div>
      </div></div>`;
  }
  function formulario(body, box) {
    const r = st.editId ? S().get(COL, st.editId) : null;
    const v = r || { programa: st.prog === "BPSO" ? "BPSO" : "NT 234", fecha: ahoraLocal(), profesional: yo(), funcionarios: "", temas: [], barreras: [], facilitadores: [], intervenciones: [], compromisos: [] };
    const reqSeg = r ? !!r.requiereSeguimiento : false;
    body.innerHTML = `<form class="card rcx-form" id="rcx-form" autocomplete="off" novalidate>
      <div class="rcx-form__h"><h3>${r ? `Editar ronda <span class="lpx-note">${esc(r.codigo || "")}</span>` : "Registrar ronda clínica"}</h3><span class="lpx-note">Campos con * obligatorios · selección rápida con botones</span></div>
      <datalist id="rcx-pers">${personas().map(p => `<option value="${esc(p)}">`).join("")}</datalist>
      <div class="rcx-sec rcx-sec--prog"><label class="rcx-lbl">Programa de la ronda *</label>${chips("programa", PROGRAMAS, [progDe(v)], false)}
        <span class="rcx-guia"${progDe(v) === "BPSO" ? "" : " hidden"}><select class="select" name="guia" aria-label="Guía BPSO"><option value="">Guía BPSO…</option>${guiasBPSO().map(g => `<option${g === v.guia ? " selected" : ""}>${esc(g)}</option>`).join("")}</select></span></div>
      <div class="rcx-g4">
        <div class="field"><label>Fecha y hora *</label><input class="input" type="datetime-local" name="fecha" value="${esc(v.fecha)}" required></div>
        <div class="field"><label>Unidad clínica *</label><select class="select" name="unidad" required><option value="">Seleccionar…</option>${unidades().concat(v.unidad && !unidades().includes(v.unidad) ? [v.unidad] : []).map(u => `<option${u === v.unidad ? " selected" : ""}>${esc(u)}</option>`).join("")}</select></div>
        <div class="field"><label>Profesional responsable *</label><input class="input" name="profesional" list="rcx-pers" value="${esc(v.profesional || "")}" required></div>
        <div class="field"><label>N° de funcionarios abordados *</label><div class="rcx-num"><button type="button" class="btn btn--ghost" data-step="-1">−</button><input class="input" type="number" min="0" max="500" name="funcionarios" value="${esc(v.funcionarios)}" inputmode="numeric" required><button type="button" class="btn btn--ghost" data-step="1">＋</button></div></div>
      </div>
      <div class="rcx-sec"><label class="rcx-lbl">1 · Motivo de la ronda *</label>${chips("motivo", MOTIVOS, v.motivo ? [v.motivo] : [], false)}${otroInp("motivo", v.motivoOtro, v.motivo === "Otro")}</div>
      <div class="rcx-sec"><label class="rcx-lbl">2 · Temas abordados * <small>selección múltiple</small></label><span id="rcx-temas">${chips("temas", progDe(v) === "BPSO" ? TEMAS_BPSO : TEMAS, v.temas, true)}</span>${otroInp("temas", v.temasOtro, arr(v.temas).includes("Otros"))}</div>
      <div class="rcx-sec rcx-sec--id"><label class="rcx-lbl">3 · Identificar · Barreras * </label>${chips("barreras", BARRERAS, v.barreras, true)}${otroInp("barreras", v.barrerasOtro, arr(v.barreras).includes("Otra"))}</div>
      <div class="rcx-sec"><label class="rcx-lbl">4 · Facilitadores identificados</label>${chips("facilitadores", FACILITADORES, v.facilitadores, true)}${otroInp("facilitadores", v.facilitadoresOtro, arr(v.facilitadores).includes("Otros"))}</div>
      <div class="rcx-sec"><label class="rcx-lbl">5 · Intervenir · Intervención realizada *</label>${chips("intervenciones", INTERV, v.intervenciones, true)}${otroInp("intervenciones", v.intervencionesOtro, arr(v.intervenciones).includes("Otra"))}</div>
      <div class="rcx-sec rcx-sec--compr"><label class="rcx-lbl">Evaluar · Comprensión del personal <small>semáforo: cómo quedó el equipo tras la ronda</small></label>${chips("comprension", COMPR, v.comprension ? [v.comprension] : [], false)}</div>
      <div class="rcx-sec"><label class="rcx-lbl">Observaciones <small>breve · no registrar datos identificables de pacientes (nombre, RUT, ficha, cama)</small></label><textarea class="textarea" name="observaciones" maxlength="500" rows="2">${esc(v.observaciones || "")}</textarea></div>
      <div class="rcx-sec rcx-sec--seg"><label class="rcx-lbl">6 · Comprometer · ¿Requiere seguimiento?</label>
        <div class="rcx-yn" data-yn><button type="button" class="rcx-chip${reqSeg ? " is-on" : ""}" data-yn-v="1">Sí</button><button type="button" class="rcx-chip${!reqSeg ? " is-on" : ""}" data-yn-v="0">No</button></div>
        <div id="rcx-comps"${reqSeg ? "" : " hidden"}><div id="rcx-comp-list">${arr(v.compromisos).map((c, i) => compHTML(c, arr(v.barreras), i)).join("")}</div>
          <button type="button" class="btn btn--ghost btn--sm" id="rcx-add-comp">＋ Agregar otro compromiso</button></div></div>
      <div class="rcx-form__f"><span class="lpx-note" id="rcx-timer"></span><div>${r ? `<button type="button" class="btn btn--ghost" id="rcx-cancel">Cancelar</button>` : ""}<button type="submit" class="btn btn--primary">💾 ${r ? "Guardar cambios" : "Registrar ronda"}</button></div></div>
    </form>`;
    const f = body.querySelector("#rcx-form"), t0 = Date.now();
    const tmr = setInterval(() => { const el = body.querySelector("#rcx-timer"); if (!el || !document.body.contains(el)) return clearInterval(tmr); const s = Math.round((Date.now() - t0) / 1000); el.textContent = `⏱ ${Math.floor(s / 60)}:${pad(s % 60)} min`; }, 1000);
    const sel = name => [...f.querySelectorAll(`[data-chips="${name}"] .rcx-chip.is-on`)].map(b => b.dataset.v);
    const barrerasSel = () => sel("barreras");
    f.querySelectorAll("[data-chips]").forEach(g => g.addEventListener("click", e => {
      const b = e.target.closest(".rcx-chip"); if (!b) return;
      const multi = g.dataset.multi === "1", name = g.dataset.chips;
      if (!multi) g.querySelectorAll(".rcx-chip").forEach(x => { if (x !== b) { x.classList.remove("is-on"); x.setAttribute("aria-pressed", "false"); } });
      b.classList.toggle("is-on"); b.setAttribute("aria-pressed", b.classList.contains("is-on"));
      // «Sin barreras identificadas» es excluyente
      if (name === "programa") {
        const pb = sel("programa")[0] === "BPSO"; f.querySelector(".rcx-guia").hidden = !pb;
        const tb = f.querySelector("#rcx-temas"), cur = sel("temas"); tb.innerHTML = chips("temas", pb ? TEMAS_BPSO : TEMAS, cur, true);
      }
      if (name === "barreras") {
        if (b.dataset.v === SIN_BAR && b.classList.contains("is-on")) g.querySelectorAll(".rcx-chip").forEach(x => { if (x !== b) x.classList.remove("is-on"); });
        else if (b.classList.contains("is-on")) g.querySelector(`[data-v="${SIN_BAR}"]`).classList.remove("is-on");
        refrescarBarreras();
      }
      const ot = f.querySelector(`[data-otro="${name}"]`);
      if (ot) { ot.hidden = !sel(name).some(x => OTRO.test(x)); if (!ot.hidden && b.classList.contains("is-on") && OTRO.test(b.dataset.v)) ot.focus(); }
    }));
    f.querySelectorAll("[data-step]").forEach(b => b.onclick = () => { const i = f.elements.funcionarios; i.value = Math.max(0, (Number(i.value) || 0) + Number(b.dataset.step)); });
    const compBox = f.querySelector("#rcx-comps"), compList = f.querySelector("#rcx-comp-list");
    const renum = () => compList.querySelectorAll(".rcx-comp").forEach((c, i) => { c.querySelector(".rcx-comp__h b").textContent = "Compromiso " + (i + 1); });
    function refrescarBarreras() {
      const bs = barrerasSel().filter(b => b !== SIN_BAR);
      compList.querySelectorAll('[data-c="barrera"]').forEach(s => { const cur = s.value; const opts = [...new Set(bs.concat(cur ? [cur] : []))]; s.innerHTML = `<option value="">Seleccionar…</option>` + opts.map(b => `<option${b === cur ? " selected" : ""}>${esc(b)}</option>`).join(""); });
    }
    const addComp = () => { const bs = barrerasSel().filter(b => b !== SIN_BAR); const used = [...compList.querySelectorAll('[data-c="barrera"]')].map(s => s.value);
      compList.insertAdjacentHTML("beforeend", compHTML({ barrera: bs.find(b => !used.includes(b)) || "", responsable: f.elements.profesional.value }, bs, compList.children.length)); };
    f.querySelectorAll("[data-yn-v]").forEach(b => b.onclick = () => {
      f.querySelectorAll("[data-yn-v]").forEach(x => x.classList.toggle("is-on", x === b));
      compBox.hidden = b.dataset.ynV !== "1";
      if (!compBox.hidden && !compList.children.length) addComp();
    });
    f.querySelector("#rcx-add-comp").onclick = addComp;
    compList.addEventListener("click", e => { if (e.target.closest("[data-rm-comp]")) { e.target.closest(".rcx-comp").remove(); renum(); } });
    const cancel = f.querySelector("#rcx-cancel"); if (cancel) cancel.onclick = () => { st.editId = null; st.tab = "historial"; render(box); };
    f.onsubmit = e => {
      e.preventDefault();
      const otro = n => { const i = f.querySelector(`[data-otro="${n}"]`); return i && !i.hidden ? i.value.trim() : ""; };
      const d = {
        programa: sel("programa")[0] || "NT 234", guia: (sel("programa")[0] === "BPSO" ? f.elements.guia.value : ""),
        fecha: f.elements.fecha.value, unidad: f.elements.unidad.value, profesional: f.elements.profesional.value.trim(),
        funcionarios: f.elements.funcionarios.value === "" ? "" : Math.max(0, Math.round(Number(f.elements.funcionarios.value))),
        motivo: sel("motivo")[0] || "", motivoOtro: otro("motivo"), temas: sel("temas"), temasOtro: otro("temas"),
        barreras: sel("barreras"), barrerasOtro: otro("barreras"), facilitadores: sel("facilitadores"), facilitadoresOtro: otro("facilitadores"),
        intervenciones: sel("intervenciones"), intervencionesOtro: otro("intervenciones"), observaciones: f.elements.observaciones.value.trim(),
        requiereSeguimiento: !compBox.hidden, comprension: sel("comprension")[0] || ""
      };
      const falta = [];
      if (d.programa === "BPSO" && !d.guia) falta.push("guía BPSO");
      if (!d.fecha) falta.push("fecha y hora"); if (!d.unidad) falta.push("unidad clínica"); if (!d.profesional) falta.push("profesional responsable");
      if (d.funcionarios === "") falta.push("N° de funcionarios"); if (!d.motivo) falta.push("motivo"); if (!d.temas.length) falta.push("temas abordados");
      if (!d.barreras.length) falta.push("barreras (o «Sin barreras identificadas»)"); if (!d.intervenciones.length) falta.push("intervención realizada");
      if (falta.length) return ui().toast("Falta completar: " + falta.join(", "), "danger");
      const textos = [d.observaciones, d.motivoOtro, d.temasOtro, d.barrerasOtro, d.facilitadoresOtro, d.intervencionesOtro].concat([...compList.querySelectorAll("input")].map(i => i.value));
      if (textos.some(t => RX_RUT.test(t || ""))) return ui().toast("Se detectó un RUT: no registres datos identificables de pacientes.", "danger");
      // Compromisos (con historial / trazabilidad)
      const prev = r ? arr(r.compromisos) : [], now = new Date().toISOString(), por = yo() || "Usuario";
      const comps = [];
      if (d.requiereSeguimiento) {
        for (const el of compList.querySelectorAll(".rcx-comp")) {
          const g = k => el.querySelector(`[data-c="${k}"]`).value.trim();
          const c = { barrera: g("barrera"), accion: g("accion"), responsable: g("responsable"), fechaSeg: g("fechaSeg"), estado: g("estado"), resultado: g("resultado"), obs: g("obs") };
          if (!c.barrera || !c.accion || !c.responsable || !c.fechaSeg) return ui().toast("Completa barrera, acción, responsable y fecha de cada compromiso.", "danger");
          const old = prev.find(p => p.id === el.dataset.cid);
          if (old) {
            const h = arr(old.historial).slice();
            if (old.estado !== c.estado || old.resultado !== c.resultado || old.fechaSeg !== c.fechaSeg || old.accion !== c.accion) h.push({ fecha: now, tipo: "Edición", estado: c.estado, resultado: c.resultado, fechaSeg: c.fechaSeg, obs: c.obs, por });
            comps.push(Object.assign({}, old, c, { historial: h, cerradoEl: c.estado === "Cerrado" ? (old.cerradoEl || now) : "" }));
          } else comps.push(Object.assign({ id: "cmp-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), creado: now, cerradoEl: c.estado === "Cerrado" ? now : "" }, c, { historial: [{ fecha: now, tipo: "Compromiso", estado: c.estado, resultado: c.resultado, fechaSeg: c.fechaSeg, obs: c.obs, por }] }));
        }
        if (!comps.length) return ui().toast("Agrega al menos un compromiso o marca «No».", "danger");
      }
      d.compromisos = comps;
      if (r) { S().update(COL, r.id, d); ui().toast("Ronda actualizada", "ok"); }
      else { const n = S().insert(COL, d, { withCode: true, year: Number(d.fecha.slice(0, 4)) }); ui().toast(`Ronda registrada (${n.codigo || ""}) en ${Math.round((Date.now() - t0) / 1000)} s`, "ok"); }
      st.editId = null; st.tab = d.requiereSeguimiento ? "seguimiento" : "historial"; st.sf.estado = "abiertos"; render(box);
    };
  }

  /* ---------- 3. Historial ---------- */
  function estadoRonda(r) {
    const cs = arr(r.compromisos);
    if (!r.requiereSeguimiento || !cs.length) return "sin";
    if (cs.some(vencido)) return "vencido";
    return cs.every(c => c.estado === "Cerrado") ? "cerrado" : "abierto";
  }
  const EST_R = { sin: ["Sin seguimiento", "neutral"], abierto: ["Seguimiento abierto", "info"], vencido: ["Seguimiento vencido", "danger"], cerrado: ["Seguimiento cerrado", "ok"] };
  function filtrar() {
    const F = st.f;
    return rondas().filter(r => (!F.desde || dia(r) >= F.desde) && (!F.hasta || dia(r) <= F.hasta) && (!F.unidad || r.unidad === F.unidad) && (!F.prof || r.profesional === F.prof)
      && (!F.tema || arr(r.temas).includes(F.tema)) && (!F.barrera || arr(r.barreras).includes(F.barrera)) && (!F.estado || estadoRonda(r) === F.estado));
  }
  const tagList = (l, o, max) => { const x = conOtro(l, o); return x.length ? x.slice(0, max || 3).map(esc).join("<br>") + (x.length > (max || 3) ? `<br><span class="lpx-note">+${x.length - (max || 3)} más</span>` : "") : "—"; };
  function historial(body, box) {
    const all = rondas(), F = st.f, list = filtrar();
    const opt = (vals, cur, lab) => `<option value="">${lab}</option>` + vals.map(x => `<option${x === cur ? " selected" : ""}>${esc(x)}</option>`).join("");
    const uniq = k => [...new Set(all.map(r => r[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    const rec = recurrentes(list);
    const now = new Date(); if (!st.rep.mes) st.rep.mes = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`; if (!st.rep.anio) st.rep.anio = String(now.getFullYear());
    const nMas = ["tema", "barrera", "estado"].filter(k => F[k]).length, nAct = ["desde", "hasta", "unidad", "prof", "tema", "barrera", "estado"].filter(k => F[k]).length;
    const sm = (k, html) => `<select class="select rcx-fs" data-f="${k}">${html}</select>`;
    body.innerHTML = `<div class="card rcx-bar no-print">
        <div class="rcx-bar__f">
          <span class="rcx-bar__t">🔎 Filtrar</span>
          ${sm("unidad", opt(uniq("unidad"), F.unidad, "Unidad: todas"))}
          ${sm("prof", opt(uniq("profesional"), F.prof, "Profesional: todos"))}
          <label class="rcx-fd">Desde <input class="input rcx-fs" type="date" data-f="desde" value="${esc(F.desde)}"></label>
          <label class="rcx-fd">Hasta <input class="input rcx-fs" type="date" data-f="hasta" value="${esc(F.hasta)}"></label>
          <button class="btn btn--ghost btn--sm" id="rcx-mas">${st.masF ? "▴" : "▾"} Más filtros${nMas ? ` (${nMas})` : ""}</button>
          ${nAct ? `<button class="btn btn--ghost btn--sm" id="rcx-clear">✕ Limpiar (${nAct})</button>` : ""}
        </div>
        ${st.masF || nMas ? `<div class="rcx-bar__f rcx-bar__f--2">
          ${sm("tema", opt(TEMAS, F.tema, "Tema: todos"))}
          ${sm("barrera", opt(BARRERAS, F.barrera, "Barrera: todas"))}
          <select class="select rcx-fs" data-f="estado"><option value="">Seguimiento: todos</option>${Object.entries(EST_R).map(([k, v]) => `<option value="${k}"${k === F.estado ? " selected" : ""}>${v[0]}</option>`).join("")}</select>
        </div>` : ""}
        <div class="rcx-bar__r">
          <span class="rcx-bar__t">📤 Reporte del período</span>
          <div class="lpx-seg"><button class="lpx-seg__b${st.rep.tipo === "mes" ? " is-on" : ""}" data-rep-t="mes">Mensual</button><button class="lpx-seg__b${st.rep.tipo === "anio" ? " is-on" : ""}" data-rep-t="anio">Anual</button></div>
          ${st.rep.tipo === "mes" ? `<input class="input rcx-fs" type="month" id="rcx-rep-m" value="${esc(st.rep.mes)}">` : `<select class="select rcx-fs" id="rcx-rep-a">${anios().map(y => `<option${y === st.rep.anio ? " selected" : ""}>${y}</option>`).join("")}</select>`}
          <button class="btn btn--ghost btn--sm" id="rcx-xls">⬇️ Excel</button><button class="btn btn--primary btn--sm" id="rcx-pdf">⬇️ PDF</button>
        </div></div>
      ${alertaVencidos(box, list)}
      <div class="rcx-hh"><h3>${nf(list.length)} ronda(s)${list.length !== all.length ? ` <span class="lpx-note">de ${nf(all.length)}</span>` : ""}</h3><button class="btn btn--primary btn--sm no-print" data-go-new>＋ Nueva ronda</button></div>
      ${list.length ? `<div class="table-wrap"><table class="tbl rcx-tbl rcx-tbl2"><colgroup><col style="width:11%"><col style="width:15%"><col style="width:20%"><col style="width:19%"><col style="width:16%"><col style="width:11%"><col style="width:8%"></colgroup>
        <thead><tr><th>Fecha</th><th>Unidad · profesional</th><th>Motivo y temas</th><th>Barreras</th><th>Intervención</th><th>Seguimiento</th><th></th></tr></thead><tbody>
        ${list.map(r => { const e = EST_R[estadoRonda(r)], bp = progDe(r) === "BPSO"; return `<tr>
          <td><b>${fd(r.fecha)}</b><div class="lpx-note">${esc((fh(r.fecha).split(" ")[1]) || "")}</div><div class="rcx-cod">${esc(r.codigo || "")}</div></td>
          <td><b>${esc(r.unidad)}</b><div><span class="rcx-ptag rcx-ptag--${bp ? "b" : "n"}">${bp ? "BPSO" + (r.guia ? " · " + esc(r.guia) : "") : "NT 234"}</span></div><div class="lpx-note">${esc(r.profesional || "—")} · ${nf(r.funcionarios)} func.</div></td>
          <td><b>${esc(conOtro([r.motivo], r.motivoOtro)[0] || "—")}</b><div class="lpx-note">${tagList(r.temas, r.temasOtro, 3)}</div></td>
          <td>${tagList(r.barreras, r.barrerasOtro)}</td><td>${tagList(r.intervenciones, r.intervencionesOtro)}</td>
          <td><span class="badge badge--${e[1]}">${e[0]}</span>${arr(r.compromisos).length ? `<div class="lpx-note">${arr(r.compromisos).length} compromiso(s)</div>` : ""}</td>
          <td class="acciones"><div class="rcx-acc"><button class="btn-icon" data-ver="${r.id}" title="Ver detalle">👁️</button><button class="btn-icon" data-print="${r.id}" title="Imprimir registro de la ronda">🖨️</button><button class="btn-icon" data-edit="${r.id}" title="Editar">✏️</button><button class="btn-icon" data-del="${r.id}" title="Eliminar">🗑️</button></div></td></tr>`; }).join("")}
        </tbody></table></div>` : ui().empty(all.length ? "Ninguna ronda coincide con los filtros." : "Aún no hay rondas registradas.", all.length ? "Ajusta o limpia los filtros." : "Registra la primera ronda en «Nueva ronda».", "🩺")}
      <div class="lpx-grid rcx-hist2">
        <div class="card lpx-ch"><div class="lpx-ch__h"><h3>Barreras recurrentes</h3><span>Misma barrera en 2 o más rondas de una unidad</span></div>
          ${rec.length ? `<table class="tbl"><thead><tr><th>Unidad</th><th>Barrera</th><th>Rondas</th><th>Última</th></tr></thead><tbody>${rec.slice(0, 12).map(x => `<tr><td>${esc(x.unidad)}</td><td>${esc(x.barrera)}</td><td class="num"><b>${x.n}</b></td><td class="mono">${fd(x.ult)}</td></tr>`).join("")}</tbody></table>` : `<p class="lpx-empty">No hay barreras recurrentes en los registros filtrados.</p>`}</div>
        <div class="card lpx-ch"><div class="lpx-ch__h"><h3>${F.unidad ? "Historial de intervenciones · " + esc(F.unidad) : "Intervenciones por unidad"}</h3><span>${F.unidad ? "Línea de tiempo de la unidad" : "Selecciona una unidad en los filtros para ver su línea de tiempo"}</span></div>
          ${F.unidad ? lineaUnidad(list) : porUnidad(list)}</div>
      </div>`;
    body.querySelectorAll("[data-f]").forEach(i => i.onchange = () => { st.f[i.dataset.f] = i.value; render(box); });
    const clr = body.querySelector("#rcx-clear"); if (clr) clr.onclick = () => { Object.keys(st.f).forEach(k => st.f[k] = ""); render(box); };
    body.querySelector("#rcx-mas").onclick = () => { st.masF = !st.masF; render(box); };
    body.querySelectorAll("[data-print]").forEach(b => b.onclick = () => imprimirRonda(b.dataset.print));
    body.querySelectorAll("[data-rep-t]").forEach(b => b.onclick = () => { st.rep.tipo = b.dataset.repT; render(box); });
    const rm = body.querySelector("#rcx-rep-m"), ra = body.querySelector("#rcx-rep-a");
    if (rm) rm.onchange = () => st.rep.mes = rm.value; if (ra) ra.onchange = () => st.rep.anio = ra.value;
    body.querySelector("#rcx-xls").onclick = () => exportarExcel(periodoRep());
    body.querySelector("#rcx-pdf").onclick = e => exportarPDF(periodoRep(), e.currentTarget);
    body.querySelectorAll("[data-ver]").forEach(b => b.onclick = () => verRonda(b.dataset.ver, box));
    body.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => { st.editId = b.dataset.edit; st.tab = "nueva"; render(box); });
    body.querySelectorAll("[data-del]").forEach(b => b.onclick = () => ui().confirmDelete("¿Eliminar esta ronda y sus compromisos de seguimiento? Esta acción no se puede deshacer.", () => { S().remove(COL, b.dataset.del); ui().toast("Ronda eliminada", "ok"); render(box); }));
    comunes(body, box);
  }
  function porUnidad(list) {
    const m = new Map();
    list.forEach(r => { const e = m.get(r.unidad) || { u: r.unidad, n: 0, f: 0, ult: "", bars: [], ab: 0 }; e.n++; e.f += Number(r.funcionarios) || 0; if (dia(r) > e.ult) e.ult = dia(r); e.bars.push(r); e.ab += arr(r.compromisos).filter(c => c.estado !== "Cerrado").length; m.set(r.unidad, e); });
    const rows = [...m.values()].sort((a, b) => b.n - a.n);
    if (!rows.length) return `<p class="lpx-empty">Sin registros.</p>`;
    return `<table class="tbl"><thead><tr><th>Unidad</th><th>Rondas</th><th>Func.</th><th>Barrera más frecuente</th><th>Abiertos</th><th>Última</th></tr></thead><tbody>${rows.map(e => { const t = contar(e.bars, "barreras", [SIN_BAR])[0];
      return `<tr><td><a href="#" data-uni="${esc(e.u)}">${esc(e.u)}</a></td><td class="num"><b>${e.n}</b></td><td class="num">${nf(e.f)}</td><td>${t ? esc(t.l) + ` <span class="lpx-note">(${t.v})</span>` : "—"}</td><td class="num">${e.ab || "—"}</td><td class="mono">${fd(e.ult)}</td></tr>`; }).join("")}</tbody></table>`;
  }
  function lineaUnidad(list) {
    if (!list.length) return `<p class="lpx-empty">Sin rondas para esta unidad.</p>`;
    return `<div class="rcx-tl">${list.map(r => `<div class="rcx-tl__i"><span class="rcx-tl__d">${fd(r.fecha)}</span><div><b>${esc(conOtro([r.motivo], r.motivoOtro)[0])}</b> · ${nf(r.funcionarios)} funcionario(s) · ${esc(r.profesional)}
      <div class="lpx-note">Barreras: ${esc(conOtro(r.barreras, r.barrerasOtro).join(", ") || "—")}</div><div class="lpx-note">Intervención: ${esc(conOtro(r.intervenciones, r.intervencionesOtro).join(", "))}</div>
      ${arr(r.compromisos).map(c => `<div class="rcx-tl__c">↳ ${esc(c.barrera)}: ${esc(c.accion)} · <span class="badge badge--${EST_B[c.estado] || "neutral"}">${esc(c.estado)}</span> <span style="color:${RES_C[c.resultado] || "#8a94a6"};font-weight:700">${esc(c.resultado)}</span></div>`).join("")}</div></div>`).join("")}</div>`;
  }
  function verRonda(id, box) {
    const r = S().get(COL, id); if (!r) return;
    const row = (l, v) => `<tr><th>${l}</th><td>${v || "—"}</td></tr>`;
    ui().modal({ title: `Ronda clínica · ${r.unidad}`, wide: true, body: `<table class="tbl rcx-ver"><tbody>
      ${row("Código", esc(r.codigo))}${row("Fecha y hora", fh(r.fecha))}${row("Unidad clínica", esc(r.unidad))}${row("Profesional responsable", esc(r.profesional))}${row("Funcionarios abordados", nf(r.funcionarios))}
      ${row("Motivo", esc(conOtro([r.motivo], r.motivoOtro)[0]))}${row("Temas abordados", esc(conOtro(r.temas, r.temasOtro).join(" · ")))}${row("Barreras", esc(conOtro(r.barreras, r.barrerasOtro).join(" · ")))}
      ${row("Facilitadores", esc(conOtro(r.facilitadores, r.facilitadoresOtro).join(" · ")))}${row("Intervención", esc(conOtro(r.intervenciones, r.intervencionesOtro).join(" · ")))}${row("Observaciones", esc(r.observaciones))}
      ${row("Requiere seguimiento", r.requiereSeguimiento ? "Sí" : "No")}</tbody></table>
      ${arr(r.compromisos).map((c, i) => `<div class="rcx-comp"><b>Compromiso ${i + 1}: ${esc(c.barrera)}</b><p>${esc(c.accion)} · Responsable: ${esc(c.responsable)} · Seguimiento: ${fd(c.fechaSeg)} · <span class="badge badge--${EST_B[c.estado] || "neutral"}">${esc(c.estado)}</span> ${esc(c.resultado)}</p>${histHTML(c)}</div>`).join("")}
      <p class="lpx-note">Creado por ${esc(r.creadoPor || "—")} el ${fh((r.fechaCreacion || "").slice(0, 16))} · Última modificación: ${esc(r.modificadoPor || "—")}, ${fh((r.fechaModificacion || "").slice(0, 16))}</p>`,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button><button class="btn btn--ghost" data-pr>🖨️ Imprimir</button><button class="btn btn--primary" data-ed>✏️ Editar</button>`,
      onMount(m) { m.querySelector("[data-pr]").onclick = () => imprimirRonda(id); m.querySelector("[data-ed]").onclick = () => { ui().closeModal(); st.editId = id; st.tab = "nueva"; render(box); }; } });
  }
  /* ---------- Registro formal de una ronda (A4, imprimible / PDF) ---------- */
  function imprimirRonda(id) {
    const r = S().get(COL, id); if (!r) return;
    const w = window.open("", "_blank"); if (!w) { ui().toast("Permite las ventanas emergentes para imprimir", "danger"); return; }
    const logo = new URL("assets/img/huap-logo.png", location.href).href;
    const L = (l, o) => conOtro(l, o);
    const lista = x => x.length ? `<ul>${x.map(v => `<li>${esc(v)}</li>`).join("")}</ul>` : `<p class="sd">No registrado.</p>`;
    const cel = (l, v) => `<td class="k">${l}</td><td>${v || "—"}</td>`;
    const cs = arr(r.compromisos), e = EST_R[estadoRonda(r)][0], bp = progDe(r) === "BPSO", compr = comprDe(r);
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<title>Registro de ronda clínica ${esc(r.codigo || "")}</title><style>
      @page{size:A4;margin:14mm 15mm}*{box-sizing:border-box}body{margin:0;font-family:Calibri,'Segoe UI',Arial,sans-serif;color:#1e2b3a;font-size:10.5pt;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .hd{display:flex;align-items:center;gap:10pt}.hd img{width:50px;height:50px}.hd b{display:block;color:#0d5044;font-size:11.5pt}.hd span{color:#5b6b7c;font-size:9.5pt}
      .ln{height:2px;background:#0f8f83;margin:8pt 0 9pt}h1{font-family:Georgia,serif;color:#0d5044;font-size:16pt;margin:0 0 7pt}
      .ficha{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:6pt}.ficha td{border:1px solid #d7e3ec;padding:4pt 7pt;vertical-align:top}
      .ficha .k{background:#eef6f4;color:#0d5044;font-weight:700;font-size:9pt;width:19%}
      h2{font-size:11pt;color:#0d5044;border-bottom:1px solid #cfe3df;padding-bottom:2pt;margin:11pt 0 4pt;text-transform:uppercase;letter-spacing:.03em}
      .g2{display:grid;grid-template-columns:1fr 1fr;gap:0 14pt}ul{margin:2pt 0 0 14pt;padding:0}li{margin:1pt 0}p{margin:2pt 0;text-align:justify;line-height:1.45}.sd{color:#8a94a6}
      table.c{width:100%;border-collapse:collapse;margin-top:3pt}table.c th{background:#0f8f83;color:#fff;font-size:9pt;padding:4pt 6pt;text-align:left}table.c td{border:1px solid #d7e3ec;padding:4pt 6pt;font-size:9.5pt;vertical-align:top}
      .firma{display:flex;justify-content:flex-end;margin-top:38pt}.firma div{width:46%;border-top:1px solid #34465a;text-align:center;padding-top:4pt;font-size:9.5pt}
      .pie{margin-top:14pt;font-size:8pt;color:#8a94a6;text-align:justify}tr,li{page-break-inside:avoid}
    </style></head><body>
      <div class="hd"><img src="${logo}" alt="HUAP"><div><b>Unidad de Buenas Prácticas Clínicas · UBPC</b><span>Hospital de Urgencia Asistencia Pública · Subdirección de Gestión del Cuidado</span></div></div>
      <div class="ln"></div>
      <h1>Registro de Ronda Clínica${bp ? " · Programa BPSO" : " · NT 234"}</h1>
      <table class="ficha"><tr>${cel("Código", esc(r.codigo))}${cel("Fecha y hora", esc(fh(r.fecha)))}</tr>
        <tr>${cel("Unidad clínica", esc(r.unidad))}${cel("Buena práctica", esc(practicaDe(r)))}</tr>
        <tr>${cel("Profesional UBPC", esc(r.profesional))}${cel("Funcionarios abordados", nf(r.funcionarios))}</tr>
        <tr>${cel("Motivo", esc(L([r.motivo], r.motivoOtro)[0]))}${cel("Comprensión del personal", esc(compr))}</tr></table>
      <div class="g2"><div><h2>Temas abordados</h2>${lista(L(r.temas, r.temasOtro))}</div><div><h2>Intervención realizada</h2>${lista(L(r.intervenciones, r.intervencionesOtro))}</div></div>
      <div class="g2"><div><h2>Barreras identificadas</h2>${lista(L(r.barreras, r.barrerasOtro))}</div><div><h2>Facilitadores</h2>${lista(L(r.facilitadores, r.facilitadoresOtro))}</div></div>
      <h2>Observaciones</h2>${r.observaciones ? `<p>${esc(r.observaciones)}</p>` : `<p class="sd">Sin observaciones.</p>`}
      <h2>Compromisos de mejora y seguimiento</h2>
      ${cs.length ? `<table class="c"><thead><tr><th style="width:5%">N°</th><th style="width:22%">Barrera</th><th>Acción comprometida</th><th style="width:17%">Responsable</th><th style="width:12%">Seguimiento</th><th style="width:12%">Estado</th></tr></thead><tbody>
        ${cs.map((c, i) => `<tr><td>${i + 1}</td><td>${esc(c.barrera)}</td><td>${esc(c.accion)}${c.resultado ? `<br><i style="color:#5b6b7c">Resultado: ${esc(c.resultado)}</i>` : ""}</td><td>${esc(c.responsable)}</td><td>${fd(c.fechaSeg)}</td><td>${esc(c.estado)}</td></tr>`).join("")}</tbody></table>
        <p style="margin-top:4pt">Estado del seguimiento de la ronda: <b>${esc(e)}</b>.</p>` : `<p class="sd">La ronda no registra compromisos de seguimiento.</p>`}
      <div class="firma"><div>Enfermero Coordinador<br>Unidad de Buenas Prácticas Clínicas</div></div>
      <p class="pie">Documento generado desde el Portal UBPC el ${fd(new Date().toISOString())}. No contiene datos identificables de pacientes.</p>
    </body></html>`;
    w.document.write(html); w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (er) {} }, 600);
  }
  function histHTML(c) {
    const h = arr(c.historial); if (!h.length) return "";
    return `<table class="tbl rcx-hist"><thead><tr><th>Fecha</th><th>Registro</th><th>Estado</th><th>Resultado</th><th>Próx. seguimiento</th><th>Observaciones</th><th>Por</th></tr></thead><tbody>${h.map(x => `<tr><td class="mono">${fh(String(x.fecha).slice(0, 16))}</td><td>${esc(x.tipo || "")}</td><td>${esc(x.estado)}</td><td style="color:${RES_C[x.resultado] || "inherit"};font-weight:600">${esc(x.resultado)}</td><td class="mono">${fd(x.fechaSeg)}</td><td>${esc(x.obs || "")}</td><td>${esc(x.por || "")}</td></tr>`).join("")}</tbody></table>`;
  }

  /* ---------- 4. Seguimiento de intervenciones ---------- */
  function seguimiento(body, box) {
    const all = compromisos(), F = st.sf;
    const unis = [...new Set(all.map(c => c.ronda.unidad))].sort();
    const fil = { abiertos: c => c.estado !== "Cerrado", vencidos: vencido, cerrados: c => c.estado === "Cerrado", todos: () => true };
    const list = all.filter(fil[F.estado] || fil.abiertos).filter(c => !F.unidad || c.ronda.unidad === F.unidad)
      .sort((a, b) => (vencido(b) - vencido(a)) || String(a.fechaSeg).localeCompare(String(b.fechaSeg)));
    const n = k => all.filter(fil[k]).length;
    body.innerHTML = `<div class="lpx-bar no-print"><div class="lpx-bar__l"><div class="lpx-seg">${[["abiertos", "Abiertos"], ["vencidos", "Vencidos"], ["cerrados", "Cerrados"], ["todos", "Todos"]].map(([k, l]) => `<button class="lpx-seg__b${F.estado === k ? " is-on" : ""}" data-sf="${k}">${l} (${n(k)})</button>`).join("")}</div>
      <select class="select lpx-sel" id="rcx-sfu"><option value="">Todas las unidades</option>${unis.map(u => `<option${u === F.unidad ? " selected" : ""}>${esc(u)}</option>`).join("")}</select></div>
      <div class="lpx-bar__r"><span class="lpx-note">Evaluar: registra cada seguimiento para mantener el historial y la trazabilidad.</span></div></div>
      ${alertaVencidos(box)}
      ${list.length ? `<div class="rcx-cards">${list.map(c => { const v = vencido(c), dd = ui().diasHasta(c.fechaSeg);
        return `<div class="card rcx-sc${v ? " is-venc" : ""}${c.estado === "Cerrado" ? " is-closed" : ""}">
          <div class="rcx-sc__h"><span class="badge badge--${EST_B[c.estado] || "neutral"}">${esc(c.estado)}</span><span class="rcx-sc__r" style="--rc:${RES_C[c.resultado] || "#8a94a6"}">${esc(c.resultado || "Pendiente de evaluación")}</span>
            ${v ? `<span class="rcx-sc__v">⏰ Vencido hace ${Math.abs(dd)} día(s)</span>` : c.estado !== "Cerrado" && dd != null ? `<span class="lpx-note">${dd === 0 ? "Vence hoy" : "En " + dd + " día(s)"}</span>` : ""}</div>
          <div class="rcx-sc__b"><b>${esc(c.barrera)}</b><p>${esc(c.accion)}</p>
            <div class="rcx-sc__m"><span>🏥 ${esc(c.ronda.unidad)}</span><span>👤 ${esc(c.responsable)}</span><span>📅 ${fd(c.fechaSeg)}</span><span>🩺 Ronda ${fd(c.ronda.fecha)}</span><span>🔁 ${arr(c.historial).length} registro(s)</span></div>
            ${c.obs ? `<p class="lpx-note">${esc(c.obs)}</p>` : ""}</div>
          <div class="rcx-sc__f no-print"><button class="btn btn--ghost btn--sm" data-hist="${c.ronda.id}|${c.id}">Historial</button><button class="btn btn--primary btn--sm" data-seg="${c.ronda.id}|${c.id}">＋ Registrar seguimiento</button></div></div>`; }).join("")}</div>`
        : ui().empty(all.length ? "No hay compromisos en esta vista." : "Aún no hay compromisos de seguimiento.", all.length ? "Cambia el filtro." : "Se crean al registrar una ronda que «Requiere seguimiento».", "🔁")}`;
    body.querySelectorAll("[data-sf]").forEach(b => b.onclick = () => { st.sf.estado = b.dataset.sf; render(box); });
    body.querySelector("#rcx-sfu").onchange = e => { st.sf.unidad = e.target.value; render(box); };
    body.querySelectorAll("[data-seg]").forEach(b => b.onclick = () => registrarSeg(...b.dataset.seg.split("|"), box));
    body.querySelectorAll("[data-hist]").forEach(b => b.onclick = () => { const [rid, cid] = b.dataset.hist.split("|"); const c = arr((S().get(COL, rid) || {}).compromisos).find(x => x.id === cid); if (c) ui().modal({ title: "Historial · " + c.barrera, wide: true, body: `<p><b>${esc(c.accion)}</b> · Responsable: ${esc(c.responsable)}</p>${histHTML(c)}` }); });
    comunes(body, box);
  }
  function registrarSeg(rid, cid, box) {
    const r = S().get(COL, rid); const c = r && arr(r.compromisos).find(x => x.id === cid); if (!c) return;
    ui().modal({ title: "Registrar seguimiento", wide: true, body: `<p><b>${esc(r.unidad)} · ${esc(c.barrera)}</b><br>${esc(c.accion)}</p>
      <div class="rcx-g3"><div class="field"><label>Fecha del seguimiento</label><input class="input" type="date" id="sg-f" value="${hoy()}"></div>
        <div class="field"><label>Estado</label><select class="select" id="sg-e">${ESTADOS.map(e => `<option${e === (c.estado === "Pendiente" ? "En proceso" : c.estado) ? " selected" : ""}>${e}</option>`).join("")}</select></div>
        <div class="field"><label>Resultado</label><select class="select" id="sg-r">${RESULTADOS.map(e => `<option${e === c.resultado ? " selected" : ""}>${e}</option>`).join("")}</select></div>
        <div class="field"><label>Próxima fecha de seguimiento</label><input class="input" type="date" id="sg-n" value="${esc(c.fechaSeg && c.fechaSeg > hoy() ? c.fechaSeg : masDias(14))}"><span class="lpx-note">No aplica si se cierra.</span></div>
        <div class="field rcx-span2"><label>Observaciones</label><input class="input" id="sg-o" maxlength="300" placeholder="Qué se observó, qué se ajustó…"></div></div>
      <h4 style="margin:.6rem 0 .3rem">Historial</h4>${histHTML(c)}`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>💾 Guardar seguimiento</button>`,
      onMount(m) {
        const e = m.querySelector("#sg-e"), n = m.querySelector("#sg-n"); const sync = () => { n.disabled = e.value === "Cerrado"; }; e.onchange = sync; sync();
        m.querySelector("[data-ok]").onclick = () => {
          const est = e.value, res = m.querySelector("#sg-r").value, obs = m.querySelector("#sg-o").value.trim(), fs = m.querySelector("#sg-f").value;
          if (RX_RUT.test(obs)) return ui().toast("Se detectó un RUT: no registres datos identificables de pacientes.", "danger");
          if (est === "Cerrado" && res === "Pendiente de evaluación") return ui().toast("Para cerrar, indica el resultado (resuelta, parcial o no resuelta).", "danger");
          if (est !== "Cerrado" && !n.value) return ui().toast("Indica la próxima fecha de seguimiento.", "danger");
          const now = new Date().toISOString(), por = yo() || "Usuario";
          const comps = arr(r.compromisos).map(x => x.id !== cid ? x : Object.assign({}, x, { estado: est, resultado: res, obs: obs || x.obs, fechaSeg: est === "Cerrado" ? x.fechaSeg : n.value, cerradoEl: est === "Cerrado" ? now : "",
            historial: arr(x.historial).concat([{ fecha: (fs || hoy()) + now.slice(10), tipo: "Seguimiento", estado: est, resultado: res, fechaSeg: est === "Cerrado" ? "" : n.value, obs, por }]) }));
          S().update(COL, rid, { compromisos: comps }); ui().closeModal(); ui().toast("Seguimiento registrado", "ok"); render(box);
        };
      } });
  }

  /* ---------- Reportes (Excel / PDF) ---------- */
  function periodoRep() {
    if (st.rep.tipo === "mes") { const m = st.rep.mes || ""; const [y, mo] = m.split("-"); return { key: m, label: mo ? `${MESES[Number(mo) - 1]} ${y}` : m, filt: r => dia(r).slice(0, 7) === m, tipo: "Mensual" }; }
    return { key: st.rep.anio, label: "Año " + st.rep.anio, filt: r => dia(r).slice(0, 4) === st.rep.anio, tipo: "Anual" };
  }
  function datosRep(P) {
    const list = rondas().filter(P.filt).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    return { P, list, E: stats(list), rec: recurrentes(list) };
  }
  function exportarExcel(P) {
    const { list, E, rec } = datosRep(P);
    if (!list.length) return ui().toast("No hay rondas en " + P.label, "danger");
    const th = h => `<th style="background:#0f8f83;color:#fff;padding:6px;border:1px solid #ccc;text-align:left">${esc(h)}</th>`;
    const td = v => `<td style="padding:5px;border:1px solid #ddd;vertical-align:top">${esc(v == null ? "" : v)}</td>`;
    const tabla = (t, hs, rows) => `<h3 style="color:#17324d">${esc(t)}</h3><table><thead><tr>${hs.map(th).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(td).join("")}</tr>`).join("")}</tbody></table><br>`;
    const freq = (t, campo, ex) => tabla(t, ["Categoría", "N° de rondas"], contar(list, campo, ex).map(x => [x.l, x.v]));
    const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}</head><body>
      <h2 style="color:#0f8f83">Rondas Clínicas UBPC · Reporte ${esc(P.tipo.toLowerCase())} · ${esc(P.label)}</h2><p>Unidad de Buenas Prácticas Clínicas · HUAP · Emitido ${esc(ui().fechaCL(new Date()))}</p>
      ${tabla("Indicadores", ["Indicador", "Valor"], [["Rondas realizadas", E.n], ...(P.tipo === "Anual" ? [["Meta anual", metaAnual()], ["Cumplimiento de la meta (%)", pct(E.n, metaAnual())]] : []), ["Funcionarios abordados", E.func], ["Unidades intervenidas", E.unis], ["Barreras identificadas", E.nBar], ["Barreras resueltas", E.res], ["Barreras evaluadas", E.ev], ["Resolución de barreras evaluadas (%)", E.pRes == null ? "" : E.pRes], ["Compromisos pendientes", E.pend], ["Seguimientos vencidos", E.venc]])}
      ${tabla("Detalle de rondas", ["Código", "Fecha y hora", "Unidad", "Profesional", "Funcionarios", "Motivo", "Temas", "Barreras", "Facilitadores", "Intervenciones", "Observaciones", "Requiere seguimiento", "Registrado por"],
        list.map(r => [r.codigo, fh(r.fecha), r.unidad, r.profesional, r.funcionarios, conOtro([r.motivo], r.motivoOtro)[0], conOtro(r.temas, r.temasOtro).join("; "), conOtro(r.barreras, r.barrerasOtro).join("; "), conOtro(r.facilitadores, r.facilitadoresOtro).join("; "), conOtro(r.intervenciones, r.intervencionesOtro).join("; "), r.observaciones, r.requiereSeguimiento ? "Sí" : "No", r.creadoPor]))}
      ${tabla("Seguimiento de intervenciones", ["Ronda", "Unidad", "Barrera", "Acción comprometida", "Responsable", "Fecha de seguimiento", "Estado", "Resultado", "Vencido", "N° registros", "Observaciones"],
        E.cs.map(c => [c.ronda.codigo, c.ronda.unidad, c.barrera, c.accion, c.responsable, fd(c.fechaSeg), c.estado, c.resultado, vencido(c) ? "Sí" : "No", arr(c.historial).length, c.obs]))}
      ${freq("Barreras identificadas", "barreras")}${freq("Facilitadores identificados", "facilitadores")}${freq("Temas abordados", "temas")}${freq("Intervenciones realizadas", "intervenciones")}
      ${tabla("Barreras recurrentes (≥ 2 rondas en la misma unidad)", ["Unidad", "Barrera", "N° de rondas", "Última"], rec.map(x => [x.unidad, x.barrera, x.n, fd(x.ult)]))}
      </body></html>`;
    ui().download(`Rondas Clinicas UBPC - ${P.tipo} ${P.key}.xls`, "\ufeff" + html, "application/vnd.ms-excel");
    ui().toast("Excel descargado", "ok");
  }
  const REP_CSS = `*{box-sizing:border-box}body{margin:0;font-family:Calibri,'Segoe UI',Arial,sans-serif;color:#1e2b3a;font-size:10.5pt}
    .rp h1{font-family:Georgia,serif;color:#17324d;font-size:19pt;margin:0 0 2px}.rp .sub{color:#5b6b7c;font-size:9.5pt;margin-bottom:10px;border-bottom:2.5px solid #0f8f83;padding-bottom:6px}
    .rp h2{font-family:Georgia,serif;color:#17324d;font-size:12.5pt;margin:14px 0 6px;border-left:4px solid #0f8f83;padding:2px 0 2px 7px;background:#f4f6f9}
    .rp .k{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.rp .k div{border:1px solid #dfe5ec;border-top:3px solid #0f8f83;border-radius:6px;padding:6px 7px}
    .rp .k b{display:block;font-family:Georgia,serif;font-size:16pt;color:#17324d}.rp .k span{font-size:8.5pt;font-weight:700;color:#33475b}
    .rp table{width:100%;border-collapse:collapse;font-size:8.8pt;margin:2px 0 6px}.rp th{background:#17324d;color:#fff;text-align:left;padding:4px 5px;font-size:8.5pt}
    .rp td{border-bottom:1px solid #e3e8ee;padding:3.5px 5px;vertical-align:top}.rp tr:nth-child(even) td{background:#f8fafc}
    .rp .two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.rp .bar{display:inline-block;height:7px;border-radius:4px;background:#0f8f83;vertical-align:middle;margin-right:5px}
    .rp .n{color:#8a94a6;font-style:italic}.rp p{text-align:justify;margin:0 0 6px}.rp .ft{font-size:8pt;color:#5b6b7c;margin-top:10px}`;
  function repHTML(D) {
    const { P, list, E, rec } = D;
    const fq = (t, campo, ex, c) => { const it = contar(list, campo, ex); const mx = Math.max(1, ...it.map(x => x.v)); return `<div><h2>${t}</h2>${it.length ? `<table><thead><tr><th>Categoría</th><th style="width:38%">Rondas</th></tr></thead><tbody>${it.map(x => `<tr><td>${esc(x.l)}</td><td style="white-space:nowrap"><span class="bar" style="width:${Math.max(4, x.v / mx * 110)}px;background:${c}"></span>${x.v}</td></tr>`).join("")}</tbody></table>` : `<p class="n">Sin registros.</p>`}</div>`; };
    const porU = new Map(); list.forEach(r => { const e = porU.get(r.unidad) || [0, 0, 0]; e[0]++; e[1] += Number(r.funcionarios) || 0; e[2] += arr(r.compromisos).length; porU.set(r.unidad, e); });
    const resItems = RESULTADOS.map(x => [x, E.cs.filter(c => (c.resultado || "Pendiente de evaluación") === x).length]);
    return `<div class="rp"><h1>Rondas Clínicas UBPC</h1><div class="sub">Reporte ${esc(P.tipo.toLowerCase())} · <b>${esc(P.label)}</b> · Unidad de Buenas Prácticas Clínicas · Hospital de Urgencia Asistencia Pública</div>
      <p>Durante ${esc(P.label)} la UBPC realizó <b>${nf(E.n)}</b> ronda(s) clínica(s) de acompañamiento en <b>${nf(E.unis)}</b> unidad(es), abordando a <b>${nf(E.func)}</b> funcionario(s). Se identificaron <b>${nf(E.nBar)}</b> barrera(s) y se comprometieron <b>${nf(E.cs.length)}</b> acción(es) de seguimiento${E.ev ? `, de las cuales ${nf(E.ev)} fueron evaluadas y ${nf(E.res)} se resolvieron (${pcs(E.pRes)})` : ""}. Registro independiente de los indicadores oficiales de cumplimiento de la NT 234.</p>
      <div class="k">${[[E.n, "Rondas realizadas"], ...(P.tipo === "Anual" ? [[pcs(pct(E.n, metaAnual())), "Cumplimiento meta (" + metaAnual() + ")"]] : []), [E.func, "Funcionarios abordados"], [E.unis, "Unidades intervenidas"], [E.nBar, "Barreras identificadas"], [E.res, "Barreras resueltas"], [pcs(E.pRes), "Resolución de evaluadas"], [E.pend, "Compromisos pendientes"], [E.venc, "Seguimientos vencidos"]].map(x => `<div><b>${typeof x[0] === "number" ? nf(x[0]) : x[0]}</b><span>${esc(x[1])}</span></div>`).join("")}</div>
      <h2>Rondas por unidad</h2><table><thead><tr><th>Unidad</th><th>Rondas</th><th>Funcionarios</th><th>Compromisos</th></tr></thead><tbody>${[...porU.entries()].sort((a, b) => b[1][0] - a[1][0]).map(([u, e]) => `<tr><td>${esc(u)}</td><td>${e[0]}</td><td>${nf(e[1])}</td><td>${e[2]}</td></tr>`).join("")}</tbody></table>
      <div class="two">${fq("Principales barreras", "barreras", [SIN_BAR], "#7a5cd0")}${fq("Facilitadores", "facilitadores", null, "#0f8f83")}</div>
      <div class="two">${fq("Temas abordados", "temas", null, "#1e6fd0")}${fq("Intervenciones realizadas", "intervenciones", null, "#e0912f")}</div>
      <h2>Estado de resolución de las barreras</h2>${E.cs.length ? `<table><thead><tr><th>Resultado</th><th>N°</th><th>%</th></tr></thead><tbody>${resItems.map(([x, v]) => `<tr><td><span class="bar" style="width:10px;background:${RES_C[x]}"></span>${esc(x)}</td><td>${v}</td><td>${pcs(pct(v, E.cs.length))}</td></tr>`).join("")}</tbody></table>` : `<p class="n">Sin compromisos de seguimiento en el período.</p>`}
      <h2>Barreras recurrentes</h2>${rec.length ? `<table><thead><tr><th>Unidad</th><th>Barrera</th><th>Rondas</th><th>Última</th></tr></thead><tbody>${rec.map(x => `<tr><td>${esc(x.unidad)}</td><td>${esc(x.barrera)}</td><td>${x.n}</td><td>${fd(x.ult)}</td></tr>`).join("")}</tbody></table>` : `<p class="n">No se registran barreras recurrentes en el período.</p>`}
      <h2>Seguimiento de intervenciones</h2>${E.cs.length ? `<table><thead><tr><th>Unidad</th><th>Barrera</th><th>Acción comprometida</th><th>Responsable</th><th>Seguimiento</th><th>Estado</th><th>Resultado</th></tr></thead><tbody>${E.cs.map(c => `<tr><td>${esc(c.ronda.unidad)}</td><td>${esc(c.barrera)}</td><td>${esc(c.accion)}</td><td>${esc(c.responsable)}</td><td>${fd(c.fechaSeg)}${vencido(c) ? ' <b style="color:#c62f3b">vencido</b>' : ""}</td><td>${esc(c.estado)}</td><td style="color:${RES_C[c.resultado]};font-weight:700">${esc(c.resultado)}</td></tr>`).join("")}</tbody></table>` : `<p class="n">Sin compromisos.</p>`}
      <h2>Detalle de rondas</h2><table><thead><tr><th>Fecha</th><th>Unidad</th><th>Profesional</th><th>Func.</th><th>Motivo</th><th>Barreras</th><th>Intervención</th></tr></thead><tbody>${list.map(r => `<tr><td>${fh(r.fecha)}</td><td>${esc(r.unidad)}</td><td>${esc(r.profesional)}</td><td>${nf(r.funcionarios)}</td><td>${esc(conOtro([r.motivo], r.motivoOtro)[0])}</td><td>${esc(conOtro(r.barreras, r.barrerasOtro).join(", "))}</td><td>${esc(conOtro(r.intervenciones, r.intervencionesOtro).join(", "))}</td></tr>`).join("")}</tbody></table>
      <p class="ft">Fuente: registros de Rondas Clínicas UBPC del Portal UBPC. No contiene datos identificables de pacientes.</p></div>`;
  }
  async function exportarPDF(P, btn) {
    const D = datosRep(P);
    if (!D.list.length) return ui().toast("No hay rondas en " + P.label, "danger");
    const eng = U.informeAnual && U.informeAnual.engine;
    if (!eng) return ui().toast("Motor PDF no disponible", "danger");
    const txt = btn ? btn.textContent : ""; if (btn) { btn.disabled = true; btn.textContent = "Generando…"; }
    let fr = null;
    try {
      await eng.cargarScript("assets/vendor/html2canvas-pro.min.js"); await eng.cargarScript("assets/vendor/jspdf.umd.min.js");
      const MM = 96 / 25.4, mx = 14, mt = 16, mb = 14, W = Math.round((210 - mx * 2) * MM), pageH = Math.floor((297 - mt - mb) * MM);
      fr = document.createElement("iframe"); fr.setAttribute("aria-hidden", "true");
      fr.style.cssText = `position:fixed;left:-12000px;top:0;width:${W}px;height:1200px;border:0;visibility:hidden`; document.body.appendChild(fr);
      const d = fr.contentDocument; d.open(); d.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<style>html,body{margin:0;background:#fff}${REP_CSS}</style></head><body><div id="rp" style="width:${W}px">${repHTML(D)}</div></body></html>`); d.close();
      await new Promise(r => setTimeout(r, 120));
      const rep = d.getElementById("rp");
      const cuts = eng.cortes(rep, pageH, fr.contentWindow);
      const h2c = typeof window.html2canvas === "function" ? window.html2canvas : window.html2canvas.html2canvas;
      const SC = 2, canvas = await h2c(rep, { scale: SC, backgroundColor: "#ffffff", logging: false, windowWidth: W });
      const { jsPDF } = window.jspdf; const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
      const k = canvas.width / rep.getBoundingClientRect().width, tot = cuts.length;
      cuts.forEach(([a, b], i) => {
        const y0 = Math.round(a * k), h = Math.max(1, Math.min(canvas.height - y0, Math.round((b - a) * k)));
        const pc = document.createElement("canvas"); pc.width = canvas.width; pc.height = h; const ctx = pc.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, pc.width, h); ctx.drawImage(canvas, 0, y0, canvas.width, h, 0, 0, canvas.width, h);
        if (i) pdf.addPage();
        pdf.addImage(pc.toDataURL("image/jpeg", 0.88), "JPEG", mx, mt, W / MM, h / k / MM, undefined, "FAST");
        pdf.setFontSize(7.5); pdf.setTextColor(91, 107, 124);
        pdf.text(`Rondas Clínicas UBPC · Reporte ${P.tipo.toLowerCase()} · ${P.label}`, mx, 9); pdf.text("UBPC · HUAP", 210 - mx, 9, { align: "right" });
        pdf.setDrawColor(15, 143, 131); pdf.setLineWidth(0.4); pdf.line(mx, 10.5, 210 - mx, 10.5);
        pdf.text(`Emitido ${ui().fechaCL(new Date())}`, mx, 297 - 7); pdf.text(`Página ${i + 1} de ${tot}`, 210 - mx, 297 - 7, { align: "right" });
      });
      pdf.save(`Rondas Clinicas UBPC - ${P.tipo} ${P.key}.pdf`);
      ui().toast("PDF descargado", "ok");
    } catch (e) { console.error(e); ui().toast("No se pudo generar el PDF", "danger"); }
    finally { if (fr) fr.remove(); if (btn) { btn.disabled = false; btn.textContent = txt; } }
  }

  /* ---------- Estilos del submódulo ---------- */
  const CSS = `.rcx .lpx-sel{width:auto;min-width:170px}.rcx .lpx-bar{padding:.2rem 0 .7rem}.rcx-hero{background:linear-gradient(120deg,#0d4f57,#17324d);color:#fff;border-radius:16px;padding:1rem 1.25rem;margin-bottom:.8rem}
    .rcx-hero__k{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#7fe0d4;font-weight:700}.rcx-hero h2{margin:.15rem 0 .25rem;color:#fff;font-family:var(--font-display,Georgia,serif);font-size:1.45rem}.rcx-hero p{margin:0;font-size:13px;color:#d5e6ee}
    .rcx-tabs{display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:.85rem}.rcx-tab{border:1px solid var(--border);background:var(--surface);color:var(--text-2);font:inherit;font-weight:700;font-size:13.5px;padding:.5rem .9rem;border-radius:10px;cursor:pointer;border-bottom:3px solid transparent}
    .rcx-tab.is-on{color:var(--tc);border-bottom-color:var(--tc);background:color-mix(in srgb,var(--tc) 8%,#fff)}.rcx-tab__b{display:inline-block;background:#c62f3b;color:#fff;border-radius:999px;font-size:11px;padding:0 .45rem;margin-left:.2rem}
    .rcx-kpis{grid-template-columns:repeat(5,minmax(0,1fr));margin-bottom:.85rem}.rcx-pb{display:block;height:6px;background:var(--surface-2);border-radius:4px;margin-top:.25rem;overflow:hidden}.rcx-pb i{display:block;height:100%;border-radius:4px}
    .rcx-alert{margin-bottom:.75rem}.rcx-alert .btn{vertical-align:middle}
    .rcx-mes{position:relative;display:grid;grid-template-columns:repeat(12,1fr);gap:.35rem;height:190px;align-items:end;padding-top:6px}
    .rcx-mes__c{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}.rcx-mes__b{width:72%;max-width:38px;display:flex;flex-direction:column-reverse;border-radius:6px 6px 0 0;overflow:hidden;min-height:0;max-height:calc(100% - 40px)}
    .rcx-mes__b i{display:block;min-height:3px}.rcx-mes__n{font-size:12px;font-weight:800;color:var(--text);height:16px}.rcx-mes__l{font-size:11.5px;color:var(--text-muted);height:20px;line-height:20px}
    .rcx-seg{display:flex;height:26px;border-radius:8px;overflow:hidden;margin:.3rem 0 .5rem}.rcx-seg i{display:flex;align-items:center;justify-content:center;color:#fff;font-style:normal;font-weight:800;font-size:12px;min-width:22px}
    .rcx-form{padding:1rem 1.1rem}.rcx-form__h{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:.4rem;margin-bottom:.6rem}.rcx-form__h h3{margin:0}
    .rcx-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.1rem .8rem}.rcx-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.1rem .8rem}.rcx-span2{grid-column:span 2}
    .rcx-num{display:flex;gap:.3rem}.rcx-num .input{text-align:center;min-width:0}.rcx-num .btn{padding:.4rem .75rem;font-weight:800}
    .rcx-sec{border-top:1px solid var(--border);padding:.7rem 0 .4rem}.rcx-lbl{display:block;font-weight:800;font-size:13.5px;color:var(--text);margin-bottom:.4rem}.rcx-lbl small{font-weight:500;color:var(--text-muted)}
    .rcx-chips,.rcx-yn{display:flex;flex-wrap:wrap;gap:.4rem}.rcx-chip{border:1.5px solid var(--border-2,#cfd8e3);background:var(--surface);color:var(--text-2);font:inherit;font-size:13px;font-weight:600;padding:.42rem .75rem;border-radius:999px;cursor:pointer;line-height:1.2;min-height:36px}
    .rcx-chip:hover{border-color:#0f8f83}.rcx-chip.is-on{background:#0f8f83;border-color:#0f8f83;color:#fff}.rcx-sec--id .rcx-chip.is-on{background:#7a5cd0;border-color:#7a5cd0}.rcx-chip--none.is-on{background:#5b6b7c!important;border-color:#5b6b7c!important}
    .rcx-yn .rcx-chip{min-width:70px;justify-content:center}.rcx-otro{margin-top:.45rem;max-width:420px}
    .rcx-comp{border:1px solid var(--border);border-left:4px solid #e0912f;border-radius:10px;padding:.6rem .75rem;margin:.6rem 0;background:var(--surface-2)}.rcx-comp__h{display:flex;align-items:center;gap:.6rem;margin-bottom:.35rem}.rcx-comp__h .btn{margin-left:auto}
    .rcx-form__f{display:flex;justify-content:space-between;align-items:center;gap:.6rem;border-top:1px solid var(--border);padding-top:.75rem;margin-top:.4rem}.rcx-form__f>div{display:flex;gap:.5rem}
    .rcx-bar{padding:.55rem .8rem;margin-bottom:.7rem;display:flex;flex-direction:column;gap:.45rem}
    .rcx-bar__f,.rcx-bar__r{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem .5rem}
    .rcx-bar__r{border-top:1px dashed #dbe6ee;padding-top:.45rem}
    .rcx-bar__t{font-size:12.5px;font-weight:800;color:#0d5044;margin-right:.2rem}
    .rcx-fs{width:auto !important;min-width:0;max-width:210px;padding:.3rem .55rem !important;font-size:12.5px !important;height:auto !important}
    .rcx-fd{display:inline-flex;align-items:center;gap:.3rem;font-size:12px;color:var(--text-muted)}
    .rcx-tbl2 td{vertical-align:top;font-size:12.5px}.rcx-cod{font-family:ui-monospace,monospace;font-size:10.5px;color:#0f8f83;margin-top:.15rem}
    .rcx-acc{display:grid;grid-template-columns:repeat(2,auto);gap:.25rem;justify-content:center}
    .rcx-filt{padding:.7rem .9rem .2rem;margin-bottom:.6rem}.rcx-filt__b{display:flex;align-items:flex-end}.rcx-exp{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;padding:.6rem .9rem;margin-bottom:.75rem}
    .rcx-hh{display:flex;justify-content:space-between;align-items:center;margin:.2rem 0 .5rem}.rcx-hh h3{margin:0}.rcx-tbl td{font-size:13px}.rcx-hist2{margin-top:.9rem}
    .rcx-tl{display:flex;flex-direction:column;gap:.55rem;max-height:420px;overflow:auto}.rcx-tl__i{display:grid;grid-template-columns:82px 1fr;gap:.5rem;font-size:13px;border-left:3px solid #0f8f83;padding-left:.55rem}.rcx-tl__d{font-weight:800;color:#17324d}.rcx-tl__c{font-size:12.5px;margin-top:.15rem}
    .rcx-ver th{width:32%;text-align:left;color:var(--text-2);background:var(--surface-2)}.rcx-hist{margin-top:.4rem;font-size:12.5px}
    .rcx-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:.7rem}.rcx-sc{padding:.75rem .85rem;border-left:5px solid #e0912f;display:flex;flex-direction:column;gap:.4rem}
    .rcx-sc.is-venc{border-left-color:#c62f3b;background:#fff7f8}.rcx-sc.is-closed{border-left-color:#1f9d57;opacity:.92}.rcx-sc__h{display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}
    .rcx-sc__r{font-size:12px;font-weight:700;color:var(--rc)}.rcx-sc__v{font-size:12px;font-weight:800;color:#c62f3b}.rcx-sc__b p{margin:.15rem 0;font-size:13.5px}
    .rcx-sc__m{display:flex;flex-wrap:wrap;gap:.25rem .7rem;font-size:12px;color:var(--text-muted)}.rcx-sc__f{display:flex;gap:.4rem;justify-content:flex-end;margin-top:auto}
    @media (max-width:980px){.rcx-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.rcx-g4{grid-template-columns:1fr 1fr}.rcx-g3{grid-template-columns:1fr 1fr}}
    @media (max-width:600px){.rcx-kpis{grid-template-columns:1fr 1fr}.rcx-g4,.rcx-g3{grid-template-columns:1fr}.rcx-span2{grid-column:auto}.rcx-chip{font-size:14px;padding:.5rem .8rem;min-height:40px}.rcx-form__f{flex-direction:column;align-items:stretch}.rcx-form__f .btn{flex:1}.rcx-mes{gap:.15rem}.rcx-tl__i{grid-template-columns:1fr}}`;
  if (!document.getElementById("rcx-css")) { const s = document.createElement("style"); s.id = "rcx-css"; s.textContent = CSS; document.head.appendChild(s); }

  U.rondas = { render, stats, recurrentes, compromisos: list => compromisos(list || rondasAll()), progDe, COL,
    // API de solo lectura para reportes (Pilar 1, consolidado e Informe Anual): una sola fuente, sin duplicar registros.
    api: { all: rondasAll, progDe, practicaDe, comprDe, COMPR, COMPR_C, vencido, evaluada, conOtro, arr, dia, fh, fd, SIN_BAR, RESULTADOS, RES_C, PROG_LBL } };
})();
