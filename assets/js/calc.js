/* ============================================================
   MOTOR DE CÁLCULO ÚNICO · UBPC
   Todas las vistas, reportes, consolidados por pilar e Informe Anual
   obtienen sus porcentajes desde aquí, con una sola metodología:

   NT 234 (ficha técnica)
   · Tres indicadores INDEPENDIENTES; nunca se suman ni promedian entre sí:
       valoracionRiesgo · indicacionMedidas (local) · ejecucionMedidas (GLOBAL NT 234).
   · Cada registro mensual por unidad trae el % y el N° aplicables (denominador,
     sin N/A). Numerador = % × N° aplicables / 100 (se redondea a casos enteros).
   · Agregado (varias unidades y/o meses) = Σ numeradores / Σ denominadores.
     Si algún registro no trae N° aplicables, no se puede ponderar: se usa el
     promedio simple de los % y el resultado lo declara (metodo = "simple").
   · Registros duplicados (misma unidad y mismo mes): cuenta solo el más
     reciente; los demás se informan, NO se borran.
   · N° aplicables = 0 → «No aplica» (fuera del cálculo). Sin % → «Sin dato».
   · Tipos de resultado, siempre rotulados:
       ultima    = mes más reciente del período (todas las unidades de ese mes)
       acumulado = Σ num / Σ den de todo el período
       promedio  = promedio de los resultados mensuales institucionales
   · Semáforo: verde ≥ meta · amarillo ≥ meta − 10 · rojo < meta − 10.

   RNAO / BPSO
   · Resultado global de una evaluación = oficial si existe; si no, promedio
     de sus indicadores (cada uno cumplen / denominador).
   · Agregado de un período = promedio de los resultados globales de la ÚLTIMA
     evaluación de cada guía·unidad (una guía·unidad cuenta una sola vez).
   · Por indicador: Σ cumplen / Σ denominador.
   · Semáforo: verde ≥ meta · amarillo ≥ meta − 15 · rojo.
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC = window.UBPC || {};
  const S = () => U.store;
  const r1 = n => Math.round(n * 10) / 10;
  const num = v => (v === "" || v == null || isNaN(Number(v))) ? null : Number(v);
  const ymDe = v => { const m = /^(\d{4})-(\d{2})/.exec(String(v || "")); if (m) return m[1] + "-" + m[2]; if (!v) return null; const d = new Date(v); return isNaN(d) ? null : d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const ymLabel = ym => { const m = /^(\d{4})-(\d{2})/.exec(ym || ""); return m ? MESES[Number(m[2]) - 1] + " " + m[1] : (ym || "—"); };
  const stamp = r => String(r.fechaModificacion || r.fechaCreacion || "") + "|" + String(r.id || "");

  // Lista de meses (YYYY-MM) entre dos meses, inclusive
  function rangoMeses(desde, hasta) {
    const out = []; if (!desde || !hasta) return out;
    let [y, m] = desde.split("-").map(Number); const [y2, m2] = hasta.split("-").map(Number);
    while (y < y2 || (y === y2 && m <= m2)) { out.push(y + "-" + String(m).padStart(2, "0")); m++; if (m > 12) { m = 1; y++; } if (out.length > 600) break; }
    return out;
  }
  // Períodos estándar a partir de una clave: "2026", "2026-S1", "2026-T3", "2026-05", "todo"
  function periodo(clave, fuenteMeses) {
    const k = String(clave || "todo");
    let m;
    if ((m = /^(\d{4})-(\d{2})$/.exec(k))) return { clave: k, tipo: "mes", meses: [k], label: ymLabel(k) };
    if ((m = /^(\d{4})-T([1-4])$/.exec(k))) { const q = Number(m[2]), a = (q - 1) * 3 + 1; return { clave: k, tipo: "trimestre", meses: rangoMeses(m[1] + "-" + String(a).padStart(2, "0"), m[1] + "-" + String(a + 2).padStart(2, "0")), label: q + "° trimestre " + m[1] }; }
    if ((m = /^(\d{4})-S([12])$/.exec(k))) { const s = Number(m[2]); return { clave: k, tipo: "semestre", meses: rangoMeses(m[1] + (s === 1 ? "-01" : "-07"), m[1] + (s === 1 ? "-06" : "-12")), label: s + "° semestre " + m[1] }; }
    if ((m = /^(\d{4})$/.exec(k))) return { clave: k, tipo: "anual", meses: rangoMeses(k + "-01", k + "-12"), label: "Año " + k };
    const ms = (fuenteMeses || []).slice().sort();
    return { clave: "todo", tipo: "todo", meses: ms, label: ms.length ? "Todo el registro (" + ymLabel(ms[0]) + " – " + ymLabel(ms[ms.length - 1]) + ")" : "Todo el registro" };
  }
  // Opciones de período disponibles según los meses con datos
  function opcionesPeriodo(meses) {
    const ms = [...new Set(meses.filter(Boolean))].sort(); const out = [];
    const anios = [...new Set(ms.map(x => x.slice(0, 4)))].sort().reverse();
    anios.forEach(y => {
      out.push({ v: y, l: "Año " + y });
      ["S2", "S1"].forEach(s => { const p = periodo(y + "-" + s); if (p.meses.some(x => ms.includes(x))) out.push({ v: p.clave, l: p.label }); });
      ["T4", "T3", "T2", "T1"].forEach(t => { const p = periodo(y + "-" + t); if (p.meses.some(x => ms.includes(x))) out.push({ v: p.clave, l: p.label }); });
      ms.filter(x => x.startsWith(y)).reverse().forEach(x => out.push({ v: x, l: ymLabel(x).replace(/^./, c => c.toUpperCase()) }));
    });
    out.push({ v: "todo", l: "Todo el registro" });
    return out;
  }

  /* ======================= NT 234 ======================= */
  const NT_K = { val: "valoracionRiesgo", loc: "indicacionMedidas", glo: "ejecucionMedidas" };
  const NT_LAB = { valoracionRiesgo: "Valoración de riesgo de LPP", indicacionMedidas: "2 medidas de prevención INDICADAS", ejecucionMedidas: "2 medidas de prevención EJECUTADAS" };
  const ntMeta = () => Number(S().getConfig("nt234.meta", 85)) || 85;
  function ntEstado(pct, meta) {
    meta = meta == null ? ntMeta() : meta;
    if (pct == null) return { k: "sd", label: "Sin datos", inter: "Sin datos", color: "var(--neutral)", hex: "#8a94a6", badge: "neutral" };
    if (pct >= meta) return { k: "verde", label: "En cumplimiento", inter: "Sin intervención", color: "var(--verde)", hex: "#1f9d57", badge: "ok" };
    if (pct >= meta - 10) return { k: "amarillo", label: "En seguimiento", inter: "Seguimiento", color: "var(--naranjo)", hex: "#e0912f", badge: "warn" };
    return { k: "rojo", label: "Intervención", inter: "Prioridad alta", color: "var(--danger)", hex: "#c62f3b", badge: "danger" };
  }
  // Valor de un indicador en un registro
  function ntValor(r, k) {
    k = k || NT_K.glo;
    let pct = num(r[k]);
    // Compatibilidad: registros antiguos que solo traen "porcentaje" (= global)
    if (pct == null && k === NT_K.glo) pct = num(r.porcentaje);
    const den = num(r[k + "_n"]);
    if (den === 0) return { pct: null, den: 0, num: 0, estado: "na" };
    if (pct == null) return { pct: null, den, num: null, estado: "sd" };
    return { pct: r1(pct), den, num: den != null ? Math.round(pct * den / 100) : null, estado: "ok" };
  }
  // Quita duplicados (misma unidad y mes): queda el registro más reciente. No borra nada.
  function ntDedup(list) {
    const m = {}; (list || []).forEach(r => { const ym = ymDe(r.periodo || r.fecha); if (!ym) return; const k = (r.unidad || "—") + "|" + ym; if (!m[k] || stamp(r) > stamp(m[k])) m[k] = r; });
    return Object.values(m);
  }
  // Registros NT 234 válidos del período (sin duplicados) + diagnóstico
  function ntRegistros(opts) {
    opts = opts || {};
    const todos = S().all("nt234");
    const set = opts.meses ? new Set(opts.meses) : null;
    const porClave = {}, dup = [];
    todos.forEach(r => {
      const ym = ymDe(r.periodo || r.fecha); if (!ym || !r.unidad) return;
      if (set && !set.has(ym)) return;
      if (opts.unidad && opts.unidad !== "Todas" && r.unidad !== opts.unidad) return;
      const key = r.unidad + "|" + ym;
      if (porClave[key]) { dup.push(key); if (stamp(r) > stamp(porClave[key])) porClave[key] = r; }
      else porClave[key] = r;
    });
    const list = Object.values(porClave).map(r => Object.assign({ _ym: ymDe(r.periodo || r.fecha) }, r));
    const dupl = {}; dup.forEach(k => dupl[k] = (dupl[k] || 1) + 1);
    return { list, duplicados: Object.keys(dupl).map(k => ({ unidad: k.split("|")[0], periodo: k.split("|")[1], registros: dupl[k] })) };
  }
  // Agregado de un indicador sobre un conjunto de registros
  function ntAgregar(list, k) {
    k = k || NT_K.glo;
    const vals = list.map(r => Object.assign({ r }, ntValor(r, k)));
    const ok = vals.filter(v => v.estado === "ok");
    const na = vals.filter(v => v.estado === "na").length, sd = vals.filter(v => v.estado === "sd");
    const base = { n: ok.length, noAplica: na, sinDato: sd.length, sinDatoUnidades: sd.map(v => v.r.unidad + " (" + ymLabel(v.r._ym || ymDe(v.r.periodo)) + ")") };
    if (!ok.length) return Object.assign(base, { pct: null, num: null, den: null, metodo: null });
    if (ok.every(v => v.den != null && v.den > 0)) {
      const sn = ok.reduce((a, v) => a + v.num, 0), sdn = ok.reduce((a, v) => a + v.den, 0);
      return Object.assign(base, { pct: r1(sn / sdn * 100), num: sn, den: sdn, metodo: "ponderado" });
    }
    return Object.assign(base, { pct: r1(ok.reduce((a, v) => a + v.pct, 0) / ok.length), num: null, den: null, metodo: "simple", sinDen: ok.filter(v => !(v.den > 0)).length });
  }
  // Resultado completo de un indicador en un período: última, acumulado y promedio, por mes y por unidad
  function ntResultado(opts) {
    opts = opts || {}; const k = opts.k || NT_K.glo;
    const R = ntRegistros(opts);
    const meses = [...new Set(R.list.map(r => r._ym))].sort();
    const mensual = {}; meses.forEach(ym => { mensual[ym] = ntAgregar(R.list.filter(r => r._ym === ym), k); });
    const conDato = meses.filter(ym => mensual[ym].pct != null);
    const ultYm = conDato[conDato.length - 1] || null;
    const acumulado = ntAgregar(R.list, k);
    const promVals = conDato.map(ym => mensual[ym].pct);
    const promedio = promVals.length ? r1(promVals.reduce((a, b) => a + b, 0) / promVals.length) : null;
    const unidades = [...new Set(R.list.map(r => r.unidad))].sort();
    const porUnidad = unidades.map(un => {
      const l = R.list.filter(r => r.unidad === un);
      const mes = {}; l.forEach(r => { mes[r._ym] = ntValor(r, k); });
      const ms = Object.keys(mes).filter(ym => mes[ym].pct != null).sort();
      const ult = ms[ms.length - 1];
      const prev = ms[ms.length - 2];
      return { unidad: un, jefatura: (l.find(r => r.jefatura) || {}).jefatura || "", acumulado: ntAgregar(l, k), mes,
        ultima: ult ? { ym: ult, pct: mes[ult].pct } : null, anterior: prev ? { ym: prev, pct: mes[prev].pct } : null, mesesConDato: ms.length };
    });
    return { k, meses, mensual, ultima: ultYm ? Object.assign({ ym: ultYm, label: ymLabel(ultYm) }, mensual[ultYm]) : null,
      acumulado, promedio, porUnidad, duplicados: R.duplicados, registros: R.list.length, meta: ntMeta() };
  }
  // Texto que explica cómo se calculó un agregado
  function metodoTxt(a) {
    if (!a || a.pct == null) return "sin datos";
    if (a.metodo === "ponderado") return `${a.num} / ${a.den} casos (Σ numeradores / Σ denominadores)`;
    return `promedio simple de ${a.n} registro(s): ${a.sinDen || a.n} sin N° aplicables`;
  }
  const ntMesesConDatos = () => [...new Set(S().all("nt234").map(r => ymDe(r.periodo || r.fecha)).filter(Boolean))].sort();

  /* ======================= RNAO / BPSO ======================= */
  function rnaoIndPct(ind) {
    const den = num(ind.denominador), c = num(ind.cumplen);
    if (den != null && den > 0 && c != null) return r1(c / den * 100);
    const p = num(ind.porcentaje); return p == null ? null : r1(p);
  }
  function rnaoGlobal(e) {
    const of = num(e.resultadoGlobalOficial); if (of != null) return r1(of);
    const v = (e.indicadores || []).map(rnaoIndPct).filter(x => x != null);
    return v.length ? r1(v.reduce((a, b) => a + b, 0) / v.length) : null;
  }
  const rnaoFecha = e => e.fecha || e.periodo || e.fechaCreacion;
  function rnaoRegistros(opts) {
    opts = opts || {}; const set = opts.meses ? new Set(opts.meses) : null;
    const l = S().all("evaluacionesRNAO").filter(e => { const ym = ymDe(rnaoFecha(e)); return (!set || set.has(ym)) && (!opts.unidad || e.unidad === opts.unidad) && (!opts.guia || e.guia === opts.guia); });
    // Última evaluación de cada guía·unidad dentro del período
    const ult = {}, cuenta = {};
    l.forEach(e => { const k = (e.guia || "—") + " · " + (e.unidad || "—"); cuenta[k] = (cuenta[k] || 0) + 1;
      const f = String(rnaoFecha(e) || "") + stamp(e); if (!ult[k] || f > ult[k].f) ult[k] = { f, e }; });
    return { todas: l, ultimas: Object.keys(ult).map(k => ({ clave: k, e: ult[k].e, evaluaciones: cuenta[k] })) };
  }
  function rnaoResultado(opts) {
    const R = rnaoRegistros(opts);
    const vals = R.ultimas.map(x => ({ x, v: rnaoGlobal(x.e) })).filter(o => o.v != null);
    const pct = vals.length ? r1(vals.reduce((a, o) => a + o.v, 0) / vals.length) : null;
    const grupo = key => { const m = {}; vals.forEach(o => { const k = o.x.e[key] || "—"; (m[k] = m[k] || []).push(o.v); });
      return Object.keys(m).map(k => ({ k, pct: r1(m[k].reduce((a, b) => a + b, 0) / m[k].length), n: m[k].length })).sort((a, b) => a.pct - b.pct); };
    return { pct, n: vals.length, evaluaciones: R.todas.length, ultimas: R.ultimas, porGuia: grupo("guia"), porUnidad: grupo("unidad"),
      metodo: "promedio de la última evaluación de cada guía·unidad" };
  }
  // Igual que rnaoResultado pero sobre una lista ya filtrada de evaluaciones
  function rnaoAgregarLista(list) {
    const ult = {}; (list || []).forEach(e => { const k = (e.guia || "—") + " · " + (e.unidad || "—"); const f = String(rnaoFecha(e) || "") + stamp(e); if (!ult[k] || f > ult[k].f) ult[k] = { f, e }; });
    const v = Object.values(ult).map(x => rnaoGlobal(x.e)).filter(x => x != null);
    return v.length ? r1(v.reduce((a, b) => a + b, 0) / v.length) : null;
  }
  function rnaoEstado(pct, meta) {
    if (pct == null) return { k: "sd", label: "Sin datos", color: "var(--text-muted)", hex: "#8a94a6" };
    if (pct >= meta) return { k: "verde", label: "En meta", color: "var(--verde)", hex: "#1f9d57" };
    if (pct >= meta - 15) return { k: "amarillo", label: "En seguimiento", color: "var(--naranjo)", hex: "#e0912f" };
    return { k: "rojo", label: "Intervención", color: "var(--danger)", hex: "#c62f3b" };
  }

  U.calc = {
    r1, ymDe, ymLabel, rangoMeses, periodo, opcionesPeriodo, metodoTxt,
    nt: { K: NT_K, LAB: NT_LAB, meta: ntMeta, estado: ntEstado, valor: ntValor, dedup: ntDedup, registros: ntRegistros, agregar: ntAgregar, resultado: ntResultado, meses: ntMesesConDatos },
    rnao: { indPct: rnaoIndPct, global: rnaoGlobal, registros: rnaoRegistros, resultado: rnaoResultado, agregarLista: rnaoAgregarLista, estado: rnaoEstado }
  };
})();
