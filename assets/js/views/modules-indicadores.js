/* ============================================================
   MÓDULO — INDICADORES UBPC (estructura · proceso · resultado · impacto)
   Ficha adaptable por tipo; semáforo, cumplimiento, gráficos, tendencia y
   alertas automáticas. EVI recomienda indicadores desde los datos del portal.
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui, CS = () => U.coordStats;

  const TIPOS = ["Estructura", "Proceso", "Resultado", "Impacto"];
  const PERIODICIDAD = ["Mensual", "Bimensual", "Trimestral", "Semestral", "Anual"];
  const SENTIDOS = ["Mayor es mejor", "Menor es mejor", "Dentro de un rango"];
  const PROGRAMAS = ["RNAO / BPSO", "NT 234 · Prevención de LPP", "Epidemiología LPP", "Capacitación y Champions", "Gestión documental", "Calidad y seguridad del paciente", "Gestión UBPC", "Otro"];
  const PROG_COLOR = { "RNAO / BPSO": "#0d6ea8", "NT 234 · Prevención de LPP": "#0f8f83", "Epidemiología LPP": "#c62f3b", "Capacitación y Champions": "#7a5cd0", "Gestión documental": "#5f7d76", "Calidad y seguridad del paciente": "#d98514", "Gestión UBPC": "#1554b8", "Otro": "#8a94a6" };
  const progColor = p => PROG_COLOR[p] || "#8a94a6";
  const UNIDADES_MEDIDA = ["Porcentaje (%)", "Tasa", "Número (conteo)", "Días", "Horas", "Otro"];
  const TIPO_COLOR = { Estructura: "#7a5cd0", Proceso: "#1e9fe0", Resultado: "#12b5a5", Impacto: "#e0912f" };
  const TIPO_ORDEN = { Estructura: 0, Proceso: 1, Resultado: 2, Impacto: 3 };
  // Orden legible: por tipo (Estructura → Proceso → Resultado → Impacto) y luego por nombre.
  function ordenados(list) {
    return list.slice().sort((a, b) =>
      (TIPO_ORDEN[a.tipo] != null ? TIPO_ORDEN[a.tipo] : 9) - (TIPO_ORDEN[b.tipo] != null ? TIPO_ORDEN[b.tipo] : 9)
      || String(a.nombre || "").localeCompare(String(b.nombre || "")));
  }

  // Indicadores RNAO / BPSO · LPP (Consolidado Nacional NQUIRE). Se cargan una vez.
  const RNAO_LPP = [
    { tipo: "Proceso", codigoNquire: "ulcerprev_pro01", nombre: "Valoración de riesgo de LPP al ingreso",
      formula: "(Usuarios con valoración de riesgo mediante escala validada ≤24 h desde el ingreso / Total de usuarios evaluados en el mes) × 100",
      numeradorDesc: "N° de usuarios con valoración del riesgo de LPP según escala validada (NSRAS, Braden Q o Braden) antes de las 24 h desde su ingreso",
      denominadorDesc: "N° total de usuarios evaluados que ingresaron al servicio clínico durante el mes de medición",
      fuenteDatos: "Ficha clínica / registro de enfermería · Pauta de cotejo", periodicidad: "Mensual", sentido: "Mayor es mejor", meta: 95 },
    { tipo: "Proceso", codigoNquire: "ulcerprev_pro02", nombre: "Reevaluación de riesgo de LPP",
      formula: "(Usuarios hospitalizados revalorados según protocolo institucional / Total de usuarios evaluados hospitalizados) × 100",
      numeradorDesc: "N° de usuarios hospitalizados que fueron revalorados acorde a lo establecido en el protocolo institucional",
      denominadorDesc: "N° total de usuarios evaluados que están hospitalizados en el servicio clínico",
      fuenteDatos: "Ficha clínica / registro de enfermería · Pauta de cotejo", periodicidad: "Mensual", sentido: "Mayor es mejor", meta: 95 },
    { tipo: "Proceso", codigoNquire: "ulcerprev_pro03", nombre: "Prevención de LPP: uso de superficie de manejo de presión",
      formula: "(Usuarios con riesgo moderado y alto que usan Superficie Especial de Manejo de Presión / Total de usuarios con riesgo moderado y alto evaluados) × 100",
      numeradorDesc: "N° total de usuarios con riesgo moderado y alto que usan una Superficie Especial de Manejo de Presión",
      denominadorDesc: "N° total de usuarios con riesgo moderado y alto evaluados",
      fuenteDatos: "Ficha clínica / registro de enfermería · Pauta de cotejo", periodicidad: "Mensual", sentido: "Mayor es mejor", meta: 90 },
    { tipo: "Proceso", codigoNquire: "ulcerprev_pro04", nombre: "Plan preventivo acorde al riesgo",
      formula: "(Usuarios en riesgo con plan preventivo acorde a su nivel de riesgo / Total de usuarios en riesgo) × 100",
      numeradorDesc: "N° de usuarios en riesgo con un plan preventivo de LPP acorde a su nivel de riesgo",
      denominadorDesc: "N° total de usuarios en riesgo de desarrollar LPP",
      fuenteDatos: "Ficha clínica / registro de enfermería · Pauta de cotejo", periodicidad: "Mensual", sentido: "Mayor es mejor", meta: 90 },
    { tipo: "Resultado", codigoNquire: "ulcermgt_out01", nombre: "Incidencia de LPP",
      formula: "(Usuarios que desarrollaron una o más LPP categoría II a IV durante el mes / Total de usuarios que egresaron del servicio clínico en el mes) × 100",
      numeradorDesc: "N° total de usuarios que desarrollaron una o más Lesiones por Presión categoría II a IV durante el mes de medición",
      denominadorDesc: "N° total de usuarios que egresaron del servicio clínico durante el mes de medición",
      fuenteDatos: "Ficha clínica / notificación de LPP intrahospitalaria", periodicidad: "Mensual", sentido: "Menor es mejor", meta: 5 }
  ];
  // Normaliza un nombre para comparar (sin tildes, minúsculas, espacios colapsados).
  const normNombre = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  const tieneDatos = i => (i.seguimientos || []).some(s => s.valor !== "" && s.valor != null);
  // Meta institucional configurada por el coordinador (por defecto 80).
  const metaInst = () => { const v = Number(S().getConfig("metaInstitucional", 80)); return (v >= 1 && v <= 100) ? v : 80; };
  const esRnaoLPP = i => i && i.guia === "Lesiones por presión" && i.sentido === "Mayor es mejor";

  // Ajusta la meta de los indicadores RNAO LPP (de proceso, "mayor es mejor")
  // a la meta institucional configurada. Una sola vez corrige los que quedaron
  // con los valores por defecto antiguos (90/95); respeta cualquier meta que el
  // usuario haya escrito a mano distinta de esos.
  function migrarMetaInst() {
    try {
      if (S().getConfig("migr.rnaoLPP.metaInst.v1", false)) return;
      const mi = metaInst();
      S().all("indicadores").forEach(i => {
        if (esRnaoLPP(i) && (Number(i.meta) === 90 || Number(i.meta) === 95)) S().update("indicadores", i.id, { meta: mi });
      });
      S().setConfig("migr.rnaoLPP.metaInst.v1", true);
    } catch (e) {}
  }

  // Colapsa indicadores duplicados (mismo nombre) a UNA sola tarjeta.
  // Conserva el que tiene más mediciones (o ficha más completa), FUSIONA en él
  // las mediciones de las copias (sin repetir período+unidad), le traspasa el
  // código NQUIRE y los datos de ficha que le falten, y elimina las copias.
  // Así no quedan tarjetas repetidas aunque ambas tengan datos.
  function dedupeIndicadores() {
    try {
      const all = S().all("indicadores");
      const grupos = {};
      all.forEach(i => { const k = normNombre(i.nombre); (grupos[k] = grupos[k] || []).push(i); });
      let quitados = 0;
      const nSeg = i => (i.seguimientos || []).filter(s => s.valor !== "" && s.valor != null).length;
      const completitud = i => Object.keys(i || {}).filter(k => i[k] !== "" && i[k] != null).length;
      const keySeg = s => (s.periodo || "") + "|" + (s.unidad || "General");
      Object.keys(grupos).forEach(k => {
        const g = grupos[k];
        if (g.length < 2) return;
        // Elegir el que se conserva: más mediciones; a igualdad, ficha más completa.
        const keep = g.slice().sort((a, b) => (nSeg(b) - nSeg(a)) || (completitud(b) - completitud(a)))[0];
        // Fusionar mediciones de todas las copias en el elegido (sin duplicar período+unidad).
        const segs = (keep.seguimientos || []).slice();
        const vistos = new Set(segs.map(keySeg));
        g.forEach(i => {
          if (i.id === keep.id) return;
          (i.seguimientos || []).forEach(s => { const kk = keySeg(s); if (!vistos.has(kk)) { vistos.add(kk); segs.push(s); } });
        });
        segs.sort((a, b) => String(a.periodo || "").localeCompare(String(b.periodo || "")));
        const patch = { seguimientos: segs };
        // Traspasar al elegido lo que le falte (código NQUIRE, meta y campos de ficha).
        const donante = g.find(i => i.id !== keep.id) || {};
        ["codigoNquire", "meta", "formula", "numeradorDesc", "denominadorDesc", "fuenteDatos", "periodicidad", "sentido", "objetivo"].forEach(campo => {
          if ((keep[campo] == null || keep[campo] === "") && donante[campo] != null && donante[campo] !== "") patch[campo] = donante[campo];
        });
        const ult = segs.filter(s => s.valor !== "" && s.valor != null).slice(-1)[0];
        if (ult) { if (ult.numerador != null) patch.numerador = ult.numerador; if (ult.denominador != null) patch.denominador = ult.denominador; }
        S().update("indicadores", keep.id, patch);
        g.forEach(i => { if (i.id !== keep.id) { S().remove("indicadores", i.id); quitados++; } });
      });
      return quitados;
    } catch (e) { return 0; }
  }

  function seedRnaoLPP() {
    try {
      // Limpia duplicados previos y alinea metas a la institucional.
      dedupeIndicadores();
      migrarMetaInst();
      if (!S().getConfig("migr.eviTrimestral", false)) {
        S().all("indicadores").filter(i => /evidencia difundida/i.test(i.nombre || "") && i.periodicidad !== "Trimestral")
          .forEach(i => S().update("indicadores", i.id, { periodicidad: "Trimestral" }));
        S().setConfig("migr.eviTrimestral", true);
      }
      if (S().getConfig("seed.rnaoLPP.v2", false)) return;
      const existentes = new Set(S().all("indicadores").map(i => i.codigoNquire).filter(Boolean));
      const nombres = new Set(S().all("indicadores").map(i => normNombre(i.nombre)));
      const mi = metaInst();
      RNAO_LPP.forEach(def => {
        // No duplicar: ni por código NQUIRE ni por nombre ya existente.
        if (existentes.has(def.codigoNquire) || nombres.has(normNombre(def.nombre))) return;
        const rec = Object.assign({
          programa: "RNAO / BPSO", guia: "Lesiones por presión",
          responsable: "Enf. Coordinador/a UBPC", fichaVersion: 1
        }, def);
        // Los indicadores de proceso siguen la meta institucional (la de incidencia se mantiene).
        if (def.sentido === "Mayor es mejor") rec.meta = mi;
        S().insert("indicadores", rec, { silent: true });
      });
      S().setConfig("seed.rnaoLPP.v2", true);
    } catch (e) {}
  }
  const SEM = {
    verde: { k: "ok", l: "En meta", c: "var(--verde)" },
    amarillo: { k: "warn", l: "En seguimiento", c: "var(--naranjo)" },
    rojo: { k: "danger", l: "Intervención", c: "var(--danger)" },
    sd: { k: "neutral", l: "Sin datos", c: "var(--neutral)" }
  };

  /* ---------- Cálculos ---------- */
  // Porcentaje conservando hasta 2 decimales (no se redondea a entero).
  // Ej.: 11/99 → 11.11  ·  39/50 → 78  (no fuerza ".00" cuando es exacto).
  const pct = (num, den) => (Number(den) > 0 ? Math.round((Number(num) / Number(den)) * 10000) / 100 : null);
  // Redondeo de apoyo para diferencias/promedios (hasta 2 decimales).
  const d2 = (n) => (n == null || n === "" ? n : Math.round(Number(n) * 100) / 100);
  /* Serie por PERÍODO (no por orden de ingreso).
     · Si en un período hay una medición General/Institucional, esa es el valor del período.
     · Si solo hay mediciones por unidad: con numerador/denominador en todas → Σnum/Σden×100;
       si no, promedio de los resultados. Con opt.unidad se toma solo esa unidad.
     · opt.hasta limita al período elegido (filtro de período). */
  const segValidos = ind => (ind.seguimientos || []).filter(s => s.valor !== "" && s.valor != null && !isNaN(Number(s.valor)));
  function seriePeriodos(ind, opt) {
    opt = opt || {};
    let segs = segValidos(ind);
    if (opt.unidad) segs = segs.filter(s => (s.unidad || "General") === opt.unidad);
    const g = {};
    segs.forEach(s => { const k = s.periodo || ""; (g[k] = g[k] || []).push(s); });
    let pers = Object.keys(g).sort();
    if (opt.hasta) pers = pers.filter(p => !p || p <= opt.hasta);
    return pers.map(per => {
      const l = g[per];
      const inst = l.filter(x => !x.unidad);
      const base = inst.length ? inst : l;
      let valor;
      if (base.length === 1) valor = Number(base[0].valor);
      else if (base.every(x => x.numerador != null && x.numerador !== "" && Number(x.denominador) > 0)) {
        const n = base.reduce((a, x) => a + Number(x.numerador), 0), d = base.reduce((a, x) => a + Number(x.denominador), 0);
        valor = pct(n, d);
      } else valor = d2(base.reduce((a, x) => a + Number(x.valor), 0) / base.length);
      const metaV = base.map(x => x.metaVigente).find(x => x != null && x !== "");
      return { periodo: per, valor, n: base.length, unidades: inst.length ? 0 : base.length, metaVigente: metaV != null ? Number(metaV) : null, fecha: base.map(x => x.fecha).filter(Boolean).sort().pop() || "" };
    });
  }
  function currentValue(ind, opt) {
    const sp = seriePeriodos(ind, opt);
    if (sp.length) return sp[sp.length - 1].valor;
    if (opt && (opt.unidad || opt.hasta)) return null;
    const den = Number(ind.denominador);
    if (den > 0 && ind.numerador !== "" && ind.numerador != null) return pct(Number(ind.numerador), den);
    if (ind.lineaBase !== "" && ind.lineaBase != null) return Number(ind.lineaBase);
    return null;
  }
  function ultimoPeriodo(ind, opt) { const sp = seriePeriodos(ind, opt); return sp.length ? sp[sp.length - 1].periodo : ""; }
  function menorMejor(ind) { return ind.sentido === "Menor es mejor"; }
  function esRango(ind) { return ind.sentido === "Dentro de un rango"; }
  // Criterio de semaforización: el de la ficha técnica (umbralSeguimiento, en puntos).
  // Si la ficha no lo define, se usa el criterio que el portal ya aplicaba (15 pts) y
  // se marca como "por defecto" para completarlo en la ficha.
  function umbralSem(ind) {
    const v = Number(ind.umbralSeguimiento);
    return (ind.umbralSeguimiento !== "" && ind.umbralSeguimiento != null && !isNaN(v)) ? { v, def: false } : { v: 15, def: true };
  }
  function semaforoDe(ind, cur, metaOverride) {
    const meta = metaOverride != null ? Number(metaOverride) : (ind.meta === "" || ind.meta == null ? null : Number(ind.meta));
    if (cur == null || meta == null || isNaN(meta)) return "sd";
    const u = umbralSem(ind).v;
    if (esRango(ind)) {
      const max = Number(ind.metaMax); if (isNaN(max) || ind.metaMax === "" || ind.metaMax == null) return "sd";
      if (cur >= meta && cur <= max) return "verde";
      const dist = cur < meta ? meta - cur : cur - max;
      return dist <= u ? "amarillo" : "rojo";
    }
    if (menorMejor(ind)) return cur <= meta ? "verde" : (cur <= meta + u ? "amarillo" : "rojo");
    return cur >= meta ? "verde" : (cur >= meta - u ? "amarillo" : "rojo");
  }
  function semaforo(ind, opt) { return semaforoDe(ind, currentValue(ind, opt)); }
  function cumplimiento(ind, opt) {
    const cur = currentValue(ind, opt); const meta = Number(ind.meta);
    if (cur == null || ind.meta === "" || ind.meta == null || isNaN(meta)) return null;
    if (esRango(ind)) { const max = Number(ind.metaMax); if (isNaN(max)) return null; return cur >= meta && cur <= max ? 100 : Math.max(0, Math.round(100 - (cur < meta ? meta - cur : cur - max))); }
    if (!meta && !menorMejor(ind)) return null;
    return Math.min(100, Math.round(menorMejor(ind) ? (cur > 0 ? meta / cur * 100 : 100) : cur / meta * 100));
  }
  function serie(ind, opt) {
    const pts = [];
    if (!(opt && opt.unidad) && ind.lineaBase !== "" && ind.lineaBase != null) pts.push({ periodo: "Línea base", valor: Number(ind.lineaBase) });
    seriePeriodos(ind, opt).forEach(p => pts.push({ periodo: p.periodo || "", valor: p.valor }));
    return pts;
  }
  // Variación respecto de la medición anterior (por período). fav = si la evolución es favorable.
  function tendencia(ind, opt) {
    const s = serie(ind, opt); if (s.length < 2) return { arrow: "→", txt: "Sin tendencia", fav: null, d: null };
    const d = d2(s[s.length - 1].valor - s[s.length - 2].valor);
    if (d === 0) return { arrow: "→", txt: "Estable", fav: null, d: 0 };
    const up = d > 0;
    let fav = menorMejor(ind) ? !up : up;
    if (esRango(ind)) { const mid = (Number(ind.meta) + Number(ind.metaMax)) / 2; fav = Math.abs(s[s.length - 1].valor - mid) < Math.abs(s[s.length - 2].valor - mid); }
    return { arrow: up ? "▲" : "▼", txt: (up ? "+" : "") + d + " pts", fav, d };
  }

  /* ============================================================
     ÍNDICE DE CAPACIDAD OPERATIVA UBPC — cálculo mensual y semáforo
     Fórmula: demanda técnica mensual ÷ horas profesionales disponibles × 100
     Semáforo: ≤85 suficiente · 86–100 tensionada · >100 superada
     ============================================================ */
  const MESES_ICO = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  function icoPeriodoLabel(p) {
    const m = String(p || "").match(/^(\d{4})-(\d{2})/);
    return m ? MESES_ICO[Number(m[2]) - 1] + " " + m[1] : (p || "—");
  }
  // El/la coordinador/a reparte su jornada: un % para trabajo técnico (por
  // defecto 80%) y el resto para coordinación. 100% = todo el tiempo TÉCNICO.
  function icoPctTec() { const v = Number(S().getConfig("ico.pctTecnico", 80)); return v > 0 && v <= 100 ? v : 80; }
  function icoCap(rec) { const h = Number(rec && rec.horas) || icoHorasBase(); return Math.round(h * icoPctTec() / 100); }
  function icoIndex(rec) {
    const h = Number(rec && rec.horas);
    const d = Number(rec && rec.demanda);
    if (!h || isNaN(d) || String(rec.demanda) === "") return null;
    return Math.round(d / icoCap(rec) * 100);
  }
  // Estado del índice ALINEADO con el veredicto de dotación (misma base: el
  // trabajo del mes en "enfermeras"). Así el número grande y la frase "¿se
  // necesita enfermera?" nunca se contradicen.
  function icoEstado(pct) {
    if (pct == null) return { k: "neutral", l: "Sin datos", c: "var(--neutral)" };
    if (pct <= 100) return { k: "ok", l: "Alcanza", c: "var(--verde)" };
    if (pct <= 130) return { k: "warn", l: "Al límite", c: "var(--naranjo)" };
    if (pct <= 200) return { k: "warn", l: "Sobrecarga · refuerzo parcial", c: "var(--naranjo)" };
    return { k: "danger", l: "Se necesita otra EU", c: "var(--danger)" };
  }
  function icoOrdenados() {
    return S().all("capacidadOperativa").slice().sort((a, b) => String(a.periodo || "").localeCompare(String(b.periodo || "")));
  }

  /* ---- Estimación de la demanda técnica desde datos del portal ---- */
  function icoHorasBase() { return Number(S().getConfig("ico.horasBase", 160)) || 160; }
  function icoHorasAudit() { const v = Number(S().getConfig("ico.horasAuditoria", 4.5)); return v > 0 ? v : 4.5; }
  function icoPilares() { const v = Number(S().getConfig("ico.pilares", 4)); return v > 0 ? v : 4; }
  function icoJornada() { return Number(S().getConfig("ico.jornadaMes", 176)) || 176; }
  // Tiempo promedio (h) por actividad, recalibrado a valores realistas y
  // documentados (incluyen preparación, ejecución y registro). Antes estaban
  // sobredimensionados y por eso la demanda casi siempre superaba las horas de
  // una sola persona (índice pegado al 100%).
  const ICO_PESOS_DEF = { solicitudes: 2, reuniones: 1.5, capacitaciones: 3, monitoreo: 4 };
  function icoPesos() {
    return {
      solicitudes: Number(S().getConfig("ico.pesoSolicitudes", ICO_PESOS_DEF.solicitudes)),
      reuniones: Number(S().getConfig("ico.pesoReuniones", ICO_PESOS_DEF.reuniones)),
      capacitaciones: Number(S().getConfig("ico.pesoCapacitaciones", ICO_PESOS_DEF.capacitaciones)),
      monitoreo: Number(S().getConfig("ico.pesoMonitoreo", ICO_PESOS_DEF.monitoreo))
    };
  }
  function enMes(fecha, periodo) {
    const m = String(fecha || "").match(/^(\d{4})-(\d{2})/);
    return !!m && (m[1] + "-" + m[2]) === periodo;
  }
  function icoConteo(periodo) {
    return {
      solicitudes: S().all("solicitudes").filter(x => enMes(x.fechaEnvio, periodo)).length,
      reuniones: S().all("reuniones").filter(x => enMes(x.fecha, periodo)).length,
      capacitaciones: S().all("actividades").filter(x => enMes(x.fecha, periodo)).length
        + S().all("capacitacionRef").filter(x => enMes(x.fecha, periodo)).length,
      monitoreo: S().all("monitoreoRef").filter(x => enMes(x.fecha, periodo)).length
    };
  }
  const icoFmt = n => (Number.isInteger(n) ? n : Math.round(n * 10) / 10);
  function icoEstimar(periodo) {
    const c = icoConteo(periodo), w = icoPesos();
    const items = [
      { ico: "📨", lab: "Solicitudes técnicas", n: c.solicitudes, w: w.solicitudes },
      { ico: "📅", lab: "Reuniones", n: c.reuniones, w: w.reuniones },
      { ico: "🎓", lab: "Capacitaciones", n: c.capacitaciones, w: w.capacitaciones },
      { ico: "📈", lab: "Monitoreo / auditorías", n: c.monitoreo, w: w.monitoreo }
    ];
    const total = items.reduce((a, i) => a + i.n * i.w, 0);
    return { items, total: icoFmt(total) };
  }
  function icoBreakdownHTML(periodo) {
    const u = ui();
    const est = icoEstimar(periodo);
    if (!est.items.some(i => i.n > 0)) {
      return `<p class="kpi__sub">No hay actividad registrada en ${u.esc(icoPeriodoLabel(periodo))} para estimar. Ajusta el mes o ingresa la demanda a mano.</p>`;
    }
    return `<div class="ico-brk">
      ${est.items.map(i => `<div class="ico-brk__row ${i.n ? "" : "is-zero"}">
        <span>${i.ico} ${i.lab}</span><em>${i.n} × ${i.w} h</em><b>${icoFmt(i.n * i.w)} h</b></div>`).join("")}
      <div class="ico-brk__total"><span>Demanda estimada · ${u.esc(icoPeriodoLabel(periodo))}</span><b>${est.total} h</b></div>
    </div>`;
  }

  // Recalcula la demanda de TODOS los meses registrados desde la actividad real
  // del portal con los tiempos vigentes (solo meses que tengan actividad).
  function icoRecalcularTodos() {
    let n = 0;
    S().all("capacidadOperativa").forEach(r => {
      const est = icoEstimar(r.periodo);
      if (est.items.some(i => i.n > 0)) { S().update("capacidadOperativa", r.id, { demanda: est.total }); n++; }
    });
    return n;
  }

  function icoParams() {
    const u = ui();
    u.modal({
      title: "Parámetros del cálculo de demanda",
      body: `<p class="card__hint">El portal cuenta la <strong>cantidad</strong> de cada actividad del mes y la multiplica por su <strong>tiempo promedio</strong> (incluye preparación, ejecución y registro). La suma es el <strong>trabajo técnico</strong> del mes. Se compara con tus <strong>horas técnicas</strong>: la parte de tu jornada que no es coordinación. 100% = todo tu tiempo técnico.</p>
        ${u.formHTML([
          { name: "horasBase", label: "Jornada mensual (horas)", type: "number", value: icoHorasBase(), hint: "Horas totales del mes (ej.: 44 h semanales ≈ 176 h)." },
          { name: "pctTecnico", label: "% de la jornada para trabajo técnico", type: "number", attrs: 'min="10" max="100" step="5"', value: icoPctTec(), hint: "El resto es coordinación y gestión. Sugerido para coordinador/a: 80% técnico · 20% coordinación." },
          { name: "pesoSolicitudes", label: "Horas por solicitud técnica / consulta", type: "number", attrs: 'step="0.5"', value: icoPesos().solicitudes, hint: "Recepción, análisis, respuesta técnica y registro. Sugerido: " + ICO_PESOS_DEF.solicitudes + " h." },
          { name: "pesoReuniones", label: "Horas por reunión / comité", type: "number", attrs: 'step="0.5"', value: icoPesos().reuniones, hint: "Preparación, reunión y acta. Sugerido: " + ICO_PESOS_DEF.reuniones + " h." },
          { name: "pesoCapacitaciones", label: "Horas por capacitación", type: "number", attrs: 'step="0.5"', value: icoPesos().capacitaciones, hint: "Preparación de material, dictado y evaluación. Sugerido: " + ICO_PESOS_DEF.capacitaciones + " h." },
          { name: "pesoMonitoreo", label: "Horas por monitoreo / auditoría", type: "number", attrs: 'step="0.5"', value: icoPesos().monitoreo, hint: "Terreno, aplicación de pauta, análisis e informe. Sugerido: " + ICO_PESOS_DEF.monitoreo + " h." },
          { name: "horasAuditoria", label: "Horas por medición RNAO/BPSO en una unidad", type: "number", attrs: 'step="0.5"', value: icoHorasAudit(), hint: "Tiempo de una medición/auditoría RNAO-BPSO por unidad (terreno + registro + análisis). Habitual: 4 a 5 h." },
          { name: "pilares", label: "Pilares / programas a cargo de la coordinación", type: "number", value: icoPilares(), hint: "Ej.: programa RNAO/BPSO + otros 3 pilares de la unidad = 4. Se menciona en el texto de justificación." }
        ], {})}
        <button type="button" class="btn btn--ghost btn--sm" id="ico-sugeridos" style="margin-top:.2rem">↩️ Restaurar tiempos sugeridos</button>
        <label class="flex" style="gap:.5rem;align-items:center;margin-top:.7rem;font-size:13px">
          <input type="checkbox" id="ico-recalc"> Recalcular la demanda de los meses ya registrados con estos tiempos
        </label>
        <p class="kpi__sub" style="margin:.2rem 0 0">Útil si cambiaste los tiempos y quieres que los meses anteriores reflejen la nueva calibración. Solo recalcula meses con actividad en el portal.</p>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar parámetros</button>`,
      onMount(m) {
        m.querySelector("#ico-sugeridos").onclick = () => {
          m.querySelector('[name="pesoSolicitudes"]').value = ICO_PESOS_DEF.solicitudes;
          m.querySelector('[name="pesoReuniones"]').value = ICO_PESOS_DEF.reuniones;
          m.querySelector('[name="pesoCapacitaciones"]').value = ICO_PESOS_DEF.capacitaciones;
          m.querySelector('[name="pesoMonitoreo"]').value = ICO_PESOS_DEF.monitoreo;
          u.toast("Tiempos sugeridos cargados. No olvides Guardar.", "ok");
        };
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          S().setConfig("ico.horasBase", Number(d.horasBase) || 160);
          S().setConfig("ico.pctTecnico", Math.min(100, Math.max(10, Number(d.pctTecnico) || 80)));
          S().setConfig("ico.pesoSolicitudes", Number(d.pesoSolicitudes) || 0);
          S().setConfig("ico.pesoReuniones", Number(d.pesoReuniones) || 0);
          S().setConfig("ico.pesoCapacitaciones", Number(d.pesoCapacitaciones) || 0);
          S().setConfig("ico.pesoMonitoreo", Number(d.pesoMonitoreo) || 0);
          S().setConfig("ico.horasAuditoria", Number(d.horasAuditoria) || 4.5);
          S().setConfig("ico.pilares", Number(d.pilares) || 4);
          let msg = "Parámetros guardados";
          if (m.querySelector("#ico-recalc").checked) { const n = icoRecalcularTodos(); msg = "Parámetros guardados · " + n + " mes(es) recalculado(s)"; }
          u.closeModal(); u.toast(msg, "ok"); renderICO();
        };
      }
    });
  }

  function icoForm(rec) {
    const u = ui(); rec = rec || {};
    const hoy = new Date();
    const mesActual = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0");
    u.modal({
      title: (rec.id ? "Editar" : "Registrar") + " mes · Capacidad Operativa",
      body: `<p class="card__hint">Índice = trabajo técnico del mes ÷ tus horas técnicas (${icoPctTec()}% de la jornada) × 100.</p>
        ${u.formHTML([
          { name: "periodo", label: "Mes", type: "month", required: true, value: rec.periodo || mesActual }
        ], {})}
        <div class="ico-estim">
          <button type="button" class="btn btn--ghost btn--sm" id="ico-estimar">🔗 Estimar demanda desde el portal</button>
          <div id="ico-breakdown" class="ico-breakdown"></div>
        </div>
        ${u.formHTML([
          { name: "demanda", label: "Trabajo técnico del mes (horas)", type: "number", required: true, value: rec.demanda != null ? rec.demanda : "", hint: "Suma de horas de trabajo técnico del mes. Estímala desde el portal o escríbela a mano." },
          { name: "horas", label: "Tu jornada mensual (horas)", type: "number", required: true, value: rec.horas != null ? rec.horas : icoHorasBase(), hint: "Jornada completa del mes. El " + icoPctTec() + "% se considera tiempo técnico y el resto coordinación (editable en Parámetros)." },
          { name: "auditPend", label: "Mediciones RNAO/BPSO que NO se alcanzaron a hacer (n° de unidades)", type: "number", value: rec.auditPend != null ? rec.auditPend : "", hint: "Unidades que debían medirse este mes y quedaron sin medir por falta de tiempo. Cada una suma " + icoHorasAudit() + " h de trabajo no realizado." },
          { name: "nota", label: "Observación (opcional)", type: "textarea", full: true, value: rec.nota || "" }
        ], {})}
        <div id="ico-preview" class="ico-preview"></div>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar mes</button>`,
      onMount(m) {
        const prev = m.querySelector("#ico-preview");
        const dI = m.querySelector('input[name="demanda"]'), hI = m.querySelector('input[name="horas"]');
        const perI = m.querySelector('input[name="periodo"]');
        const brk = m.querySelector("#ico-breakdown");
        m.querySelector("#ico-estimar").onclick = () => {
          const per = perI.value || mesActual;
          const est = icoEstimar(per);
          brk.innerHTML = icoBreakdownHTML(per);
          if (est.total > 0) { dI.value = est.total; paint(); }
        };
        function paint() {
          const pct = icoIndex({ demanda: dI.value, horas: hI.value });
          if (pct == null) { prev.innerHTML = `<span class="kpi__sub">Ingresa demanda y horas para ver el índice.</span>`; return; }
          const e = icoEstado(pct);
          prev.innerHTML = `<div class="ico-preview__row"><span>Índice calculado</span>
            <b style="color:${e.c}">${pct}%</b><span class="badge badge--${e.k}">${e.l}</span></div>`;
        }
        dI.addEventListener("input", paint); hI.addEventListener("input", paint); paint();
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          if (!d.periodo) { u.toast("Indica el mes", "danger"); return; }
          if (d.demanda === "" || d.horas === "") { u.toast("Ingresa demanda y horas", "danger"); return; }
          if (Number(d.horas) <= 0) { u.toast("Las horas disponibles deben ser mayores a 0", "danger"); return; }
          const dup = S().all("capacidadOperativa").find(x => x.periodo === d.periodo && x.id !== rec.id);
          if (dup) { u.toast("Ya existe un registro para ese mes. Edítalo en su lugar.", "danger"); return; }
          d.demanda = Number(d.demanda); d.horas = Number(d.horas);
          d.auditPend = d.auditPend === "" || d.auditPend == null ? 0 : Math.max(0, Number(d.auditPend) || 0);
          if (rec.id) S().update("capacidadOperativa", rec.id, d); else S().insert("capacidadOperativa", d);
          u.closeModal(); u.toast("Registro guardado", "ok"); renderICO();
        };
      }
    });
  }

  /* ---- Lectura en jornadas (FTE) para justificar dotación ---- */
  const fteFmt = n => (Math.round(n * 10) / 10).toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  // Decisión de dotación a partir de la carga de trabajo del mes.
  // UNA sola unidad para que se lea fácil: la ENFERMERA. "1 enfermera" = las
  // horas que una EU trabaja al mes (rec.horas). El trabajo del mes se expresa
  // como "cuántas enfermeras de dedicación" equivale (demanda ÷ horas) y se
  // compara con la dotación actual (1 = el/la coordinador/a). Todos los textos
  // usan esta función para que número y conclusión nunca se contradigan.
  function icoDecision(rec) {
    const jornada = Number(rec.horas) || icoHorasBase();
    const pctTec = icoPctTec();
    const base = icoCap(rec);                             // horas técnicas disponibles
    const coord = jornada - base;                         // horas de coordinación
    const demanda = Number(rec.demanda) || 0;
    const pct = base > 0 ? Math.round(demanda / base * 100) : null;
    const falta = Math.max(0, Math.round(demanda - base));
    const sobra = Math.max(0, Math.round(base - demanda));
    const hDia = jornada / (4.33 * 5);
    const semF = Math.round(falta / 4.33);
    const diasF = Math.round(falta / 4.33 / hDia * 10) / 10;
    const req = base > 0 ? demanda / base : 0, reqR = Math.round(req * 10) / 10, dotacion = 1, defR = Math.round((reqR - 1) * 10) / 10;
    const est = icoEstado(pct);
    const nivel = est.k === "neutral" ? "ok" : est.k;
    const requiere = pct > 130;
    const verdict = pct <= 100 ? "Tu tiempo técnico alcanza" : pct <= 130 ? "Al límite · conviene monitorear" : pct <= 200 ? "Sobrecarga: el trabajo supera tu tiempo técnico" : "Sobrecarga grave: el trabajo duplica tu tiempo técnico";
    const faltaTxt = `faltan <strong>${falta} h</strong> en el mes (≈ ${semF} h por semana, ${String(diasF).replace(".", ",")} día(s))`;
    const detalle = pct <= 100
      ? `El trabajo técnico (<strong>${demanda} h</strong>) cabe en tus <strong>${base} h técnicas</strong>: quedan ${sobra} h de holgura.`
      : `El trabajo técnico (<strong>${demanda} h</strong>) supera tus <strong>${base} h técnicas</strong>: ${faltaTxt}.`;
    return { jornada, pctTec, base, coord, demanda, pct, falta, sobra, semF, diasF, req, reqR, dispR: dotacion, dotacion, defR, nivel, verdict, requiere, detalle };
  }
  const DEC_COLOR = { ok: "var(--verde)", warn: "var(--naranjo)", danger: "var(--danger)" };
  const DEC_EMOJI = { ok: "🟢", warn: "🟡", danger: "🔴" };
  // Barra visual: cuánto del trabajo de "1 enfermera" ocupa la demanda. La mitad
  // de la barra = 100% (una enfermera); si pasa de ahí, se necesita refuerzo.
  function icoBar(pct, color) {
    const fill = Math.max(2, Math.min(100, (pct || 0) / 2));  // 200% = barra llena
    return `<div style="position:relative;height:16px;background:#eef2f1;border-radius:9px;overflow:hidden;margin:.5rem 0 .2rem">
        <div style="position:absolute;left:0;top:0;bottom:0;width:${fill}%;background:${color};border-radius:9px"></div>
        <div style="position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:#5a6b66"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#5a6b66;margin-bottom:.3rem"><span>0</span><span>1 enfermera (100%)</span><span>2</span></div>`;
  }
  function icoFTEcardHTML(rec) {
    const u = ui();
    const D = icoDecision(rec);
    const col = DEC_COLOR[D.nivel];
    return `<div class="ico-fte ${D.requiere ? "is-gap" : ""}">
      <div class="ico-fte__title">🩺 ¿Se necesita otra enfermera? · ${u.esc(icoPeriodoLabel(rec.periodo))}</div>
      <p class="kpi__sub" style="margin:.1rem 0 .5rem">El trabajo técnico del mes se compara con lo que alcanza a hacer <strong>una enfermera</strong> (${D.base} h/mes). Si lo supera, se necesita apoyo.</p>
      <div style="font-size:1.02rem;line-height:1.5;margin:.2rem 0">El trabajo de este mes equivale a
        <b style="color:${col};font-size:1.7rem;vertical-align:-2px">${fteFmt(D.reqR)}</b> enfermera(s) de dedicación
        <span class="kpi__sub">(${D.demanda} h de trabajo ÷ ${D.base} h = <strong>${D.pct}%</strong> de una enfermera)</span>.
        Hoy hay <b>${D.dotacion}</b> (el/la coordinador/a).</div>
      ${icoBar(D.pct, col)}
      <div class="ico-fte__verdict" style="margin:.4rem 0 .2rem;font-weight:800;font-size:1.05rem;color:${col}">${DEC_EMOJI[D.nivel]} ${u.esc(D.verdict)}</div>
      <p class="ico-fte__concl">${D.detalle}</p>
    </div>`;
  }
  // Conclusión en una sola línea (vista compacta del índice)
  function icoFTEline(rec) {
    const D = icoDecision(rec);
    return `${D.detalle} → <b style="color:${DEC_COLOR[D.nivel]}">${D.verdict}</b>.`;
  }

  /* ---- JUSTIFICACIÓN DE REFERENTE TÉCNICO (lectura simple en HORAS) ----
     En vez de "fracciones de enfermera", responde con 3 criterios fáciles de
     defender ante Subdirección: (1) persistencia: el trabajo supera la jornada
     de una enfermera mes tras mes; (2) magnitud: cuántas horas quedan sin
     cubrir (por mes, por semana y acumuladas en el año); (3) consecuencia:
     trabajo que queda pendiente o vencido. Con 2 de 3 se justifica. */
  const SEM_MES = 4.33;   // semanas promedio por mes
  function icoJustificacion() {
    const recs = icoOrdenados().filter(r => Number(r.demanda) >= 0 && icoCap(r) > 0);
    if (!recs.length) return null;
    const hA = icoHorasAudit();
    const noHecho = r => (Number(r.auditPend) || 0) * hA;           // trabajo que quedó sin hacer
    const gap = r => Math.max(0, Number(r.demanda) + noHecho(r) - icoCap(r));
    const last = recs[recs.length - 1];
    const base = icoCap(last);                         // horas técnicas disponibles
    const jornada = Number(last.horas) || icoHorasBase();
    const hDia = jornada / (SEM_MES * 5);              // horas de una jornada diaria
    const ult6 = recs.slice(-6), ult12 = recs.slice(-12);
    const sobre = ult6.filter(r => gap(r) > 0).length;
    const gapMes = Math.round(gap(last));
    const gapProm = Math.round(ult6.reduce((a, r) => a + gap(r), 0) / ult6.length);
    const acum = Math.round(ult12.reduce((a, r) => a + gap(r), 0));
    const acumMeses = Math.round(acum / jornada * 10) / 10;
    const semProm = Math.round(gapProm / SEM_MES);       // horas semanales sin cubrir (promedio)
    const diasProm = Math.round(gapProm / SEM_MES / hDia * 10) / 10;
    const ev = icoEvidenciaData();
    const pendientes = ev.pend + ev.venc;
    const umbralMag = Math.round(jornada / 5);           // = 1 día por semana sin cubrir, al mes
    const c1 = ult6.length >= 3 ? sobre >= Math.ceil(ult6.length / 2) : gap(last) > 0;
    const c2 = gapProm >= umbralMag;
    const audPendMes = Number(last.auditPend) || 0;
    const audPend12 = ult12.reduce((a, r) => a + (Number(r.auditPend) || 0), 0);
    const c3 = pendientes > 0 || audPend12 > 0;
    const cumple = [c1, c2, c3].filter(Boolean).length;
    const jornadaSem = Math.round(jornada / SEM_MES);
    const modalidad = semProm >= jornadaSem * 0.8 ? `un/a Referente Técnico a <strong>jornada completa</strong> (${jornadaSem} h semanales)`
      : semProm > 0 ? `un/a Referente Técnico con <strong>${semProm} horas semanales protegidas</strong> (≈ ${String(diasProm).replace(".", ",")} día(s) por semana)`
      : "";
    const nivel = cumple >= 2 ? "danger" : cumple === 1 ? "warn" : "ok";
    const verdict = cumple >= 2 ? "Se justifica un/a Referente Técnico" : cumple === 1 ? "Señales de sobrecarga · aún no basta para justificar" : "Por ahora no se justifica";
    return { recs, last, base, jornada, pctTec: icoPctTec(), n6: ult6.length, n12: ult12.length, sobre, gapMes, gapProm, acum, acumMeses, semProm, diasProm,
      pend: ev.pend, venc: ev.venc, pendientes, hA, audPendMes, audPend12, audHoras12: Math.round(audPend12 * hA), pilares: icoPilares(), umbralMag, c1, c2, c3, cumple, modalidad, nivel, verdict };
  }
  // Fundamento corto: una idea por línea (se muestra como lista y se copia igual).
  function icoJustTexto(J) {
    if (!J) return "";
    const L = [];
    L.push(`La UBPC tiene ${J.pilares} pilares/programas a cargo de una sola enfermera, que dispone de ${J.base} h al mes para trabajo técnico (${J.pctTec}% de su jornada; el resto es coordinación).`);
    L.push(`En ${J.sobre} de los últimos ${J.n6} meses el trabajo técnico superó ese tiempo${J.gapProm ? `, faltando en promedio ${J.gapProm} h al mes` : ""}.`);
    const pend = [];
    if (J.audPend12) pend.push(`${J.audPend12} medición(es) RNAO/BPSO`);
    if (J.pend) pend.push(`${J.pend} solicitud(es) técnica(s)`);
    if (J.venc) pend.push(`${J.venc} compromiso(s) vencido(s)`);
    if (pend.length) L.push(`Por falta de tiempo quedaron pendientes: ${pend.join(", ")}.`);
    L.push(J.cumple >= 2 ? "Por lo tanto, se justifica la incorporación de un/a Referente Técnico."
      : J.cumple === 1 ? "Por ahora no se justifica un/a Referente Técnico; se mantendrá el monitoreo mensual."
      : "No se justifica un/a Referente Técnico.");
    return L.join("\n");
  }

  // Vista en 2 columnas: izquierda "tu tiempo vs. el trabajo" (barras), derecha la decisión.
  function icoJustHTML(J) {
    const u = ui();
    if (!J) return "";
    const col = DEC_COLOR[J.nivel];
    const si = J.cumple >= 2;
    const it = (ok, t) => `<li class="${ok ? "is-ok" : ""}"><span>${ok ? "✔" : "—"}</span>${t}</li>`;
    return `<div class="icx-dec" style="--ic:${col}">
      <div class="icx-dec__q">¿Se justifica un/a Referente Técnico?</div>
      <div class="icx-dec__a">${si ? "SÍ" : J.cumple === 1 ? "AÚN NO" : "NO"}</div>
      <div class="icx-dec__s">${J.cumple} de 3 criterios</div>
      <ul class="icx-dec__l">
        ${it(J.c1, `Sobrecarga en ${J.sobre} de ${J.n6} meses`)}
        ${it(J.c2, `Faltan ${J.gapProm} h al mes`)}
        ${it(J.c3, `${J.audPend12 + J.pendientes} tarea(s) sin hacer`)}
      </ul>
      <button class="btn btn--ghost btn--sm" id="ico-copy" title="Copia el texto de justificación para el oficio">📋 Copiar texto para oficio</button>
      <p id="ico-just-txt" hidden>${u.esc(icoJustTexto(J))}</p>
    </div>`;
  }

  function icoHeroHTML(last) {
    const u = ui();
    const D = icoDecision(last);
    const col = DEC_COLOR[D.nivel];
    const max = Math.max(D.demanda, D.base) || 1;
    const wCap = D.base / max * 100, wDem = D.demanda / max * 100;
    const okPart = Math.min(D.demanda, D.base) / max * 100, overPart = Math.max(0, D.demanda - D.base) / max * 100;
    return `<div class="icx-time" style="--ic:${col}">
      <div class="icx-time__h">Tu tiempo técnico en ${u.esc(icoPeriodoLabel(last.periodo))}</div>
      <div class="icx-row"><span class="icx-row__l">Tienes</span>
        <div class="icx-row__t"><div class="icx-b icx-b--cap" style="width:${wCap}%">${D.base} h</div></div></div>
      <div class="icx-row"><span class="icx-row__l">Trabajo</span>
        <div class="icx-row__t"><div class="icx-b icx-b--ok" style="width:${okPart}%">${D.demanda} h</div>${overPart ? `<div class="icx-b icx-b--over" style="width:${overPart}%">+${D.falta} h</div>` : ""}</div></div>
      <div class="icx-time__res">${D.falta ? `Faltan <b>${D.falta} h</b> este mes` : `Sobran <b>${D.sobra} h</b> este mes`}<span>${D.pct}% de tu tiempo técnico</span></div>
      <div class="icx-time__f">Jornada ${D.jornada} h = <b>${D.base} h técnicas (${D.pctTec}%)</b> + ${D.coord} h coordinación (${100 - D.pctTec}%)</div>
    </div>`;
  }

  /* ---- Evidencia de saturación con datos reales del portal (sin horas) ---- */
  function icoActividadMes(ym) {
    const s = S();
    return s.all("solicitudes").filter(x => enMes(x.fechaEnvio, ym)).length
      + s.all("reuniones").filter(x => enMes(x.fecha, ym)).length
      + s.all("actividades").filter(x => enMes(x.fecha, ym)).length
      + s.all("capacitacionRef").filter(x => enMes(x.fecha, ym)).length
      + s.all("monitoreoRef").filter(x => enMes(x.fecha, ym)).length;
  }
  function icoEvidenciaData() {
    const s = S();
    const now = new Date();
    const ym = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
    const prevD = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const ymPrev = prevD.getFullYear() + "-" + String(prevD.getMonth() + 1).padStart(2, "0");

    const sols = s.all("solicitudes");
    const pend = sols.filter(x => !/cerrad/i.test(x.estado || "")).length;
    const cerr = sols.filter(x => x.fechaCierre && x.fechaEnvio);
    const avgResp = cerr.length
      ? Math.round(cerr.reduce((a, x) => a + (new Date(x.fechaCierre) - new Date(x.fechaEnvio)) / 86400000, 0) / cerr.length)
      : null;

    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const venc = s.all("kanban").filter(k => k.columna !== "Completado" && k.fechaLimite && new Date(k.fechaLimite) < hoy).length
      + s.all("accionesRNAO").filter(a => (a.estado || "") !== "Completado" && a.fechaComprometida && new Date(a.fechaComprometida) < hoy).length;

    const cob = new Set();
    const addU = (coll, cf, cu) => s.all(coll).forEach(r => { if (enMes(r[cf], ym) && r[cu]) cob.add(r[cu]); });
    addU("solicitudes", "fechaEnvio", "unidad"); addU("reuniones", "fecha", "unidad");
    addU("actividades", "fecha", "unidadResp"); addU("monitoreoRef", "fecha", "unidad");
    addU("capacitacionRef", "fecha", "unidad");
    const totalUn = ((U.data.CAT && U.data.CAT.unidades) || []).filter(x => x && !/todas/i.test(x)).length || 23;

    const actNow = icoActividadMes(ym), actPrev = icoActividadMes(ymPrev);
    return { pend, avgResp, venc, cob: cob.size, totalUn, actNow, actPrev, dAct: actNow - actPrev };
  }
  function icoEvidenciaHTML() {
    const u = ui();
    const d = icoEvidenciaData();
    const tendTxt = d.actPrev === 0 ? (d.actNow ? "Primer mes con actividad" : "Sin actividad")
      : (d.dAct > 0 ? `▲ +${d.dAct} vs mes anterior` : d.dAct < 0 ? `▼ ${d.dAct} vs mes anterior` : "→ igual que el mes anterior");
    const card = (ico, val, lab, sub, kind) => `<div class="card kpi ${kind ? "kpi--" + kind : ""}">
      <div class="kpi__top"><div class="kpi__label">${lab}</div><span class="kpi__ico kpi__ico--${kind || "info"}">${ico}</span></div>
      <div class="kpi__value">${val}</div><div class="kpi__sub">${u.esc(sub)}</div></div>`;

    return `<div class="ico-evi">
      <div class="section__head"><div><h4 style="margin:0">Evidencia de saturación operativa</h4>
        <p class="kpi__sub" style="margin:.15rem 0 0">Datos en vivo del portal — no requieren registrar horas.</p></div></div>
      <div class="grid grid--kpi">
        ${card("📨", d.pend, "Solicitudes pendientes", d.avgResp != null ? "Respuesta prom.: " + d.avgResp + " días" : "Sin cierres registrados aún", d.pend ? "warn" : "ok")}
        ${card("⏱️", d.venc, "Tareas / acciones vencidas", d.venc ? "Compromisos fuera de plazo" : "Todo dentro de plazo", d.venc ? "danger" : "ok")}
        ${card("🏥", d.cob + " / " + d.totalUn, "Cobertura de unidades", "Con actividad este mes", d.cob >= d.totalUn * 0.6 ? "ok" : "warn")}
        ${card("📈", d.actNow, "Actividad del mes", tendTxt, "info")}
      </div>
    </div>`;
  }

  /* ---- Observación y recomendación (lectura automática + nota editable) ---- */
  function icoAutoRecom() {
    const u = ui();
    const recs = icoOrdenados();
    const d = icoEvidenciaData();
    if (!recs.length) {
      return `Aún no hay registros mensuales del índice. Registra al menos un mes (o estímalo desde el portal) para generar la lectura automática. ` +
        (d.pend || d.venc ? `De todas formas, ya se observan señales de carga: ${d.pend} solicitud(es) pendiente(s) y ${d.venc} compromiso(s) vencido(s).` : "");
    }
    const last = recs[recs.length - 1];
    const pct = icoIndex(last), est = icoEstado(pct);
    const D = icoDecision(last);
    const tend = d.actPrev === 0 ? "" : (d.dAct > 0 ? " La actividad va en aumento respecto al mes anterior, lo que proyecta una brecha creciente." : d.dAct < 0 ? " La actividad disminuyó respecto al mes anterior." : "");
    const parte1 = `En <strong>${u.esc(icoPeriodoLabel(last.periodo))}</strong> el trabajo técnico de la UBPC fue de <strong>${D.demanda} h</strong>, frente a <strong>${D.base} h técnicas</strong> disponibles del/de la coordinador/a (${D.pctTec}% de una jornada de ${D.jornada} h; el ${100 - D.pctTec}% restante es coordinación). Es decir, ocupó el <strong>${pct}%</strong> del tiempo técnico.`;
    const evid = ` Como respaldo operativo se registran <strong>${d.pend}</strong> solicitud(es) pendiente(s)${d.avgResp != null ? ` (respuesta promedio ${d.avgResp} días)` : ""}, <strong>${d.venc}</strong> compromiso(s) vencido(s) y una cobertura de <strong>${d.cob}/${d.totalUn}</strong> unidades en el mes.`;
    const reco = D.requiere
      ? ` <strong>Recomendación:</strong> ${D.detalle} Se recomienda gestionar ante la Subdirección de Gestión del Cuidado la incorporación de un/a <strong>enfermero/a referente</strong> para asegurar la continuidad técnica y la cobertura de las unidades.`
      : ` <strong>Recomendación:</strong> ${D.detalle} Se recomienda mantener el monitoreo mensual y reevaluar si la tendencia continúa al alza.`;
    return parte1 + evid + tend + reco;
  }
  function icoRecomendacionHTML() {
    const u = ui();
    const auto = icoAutoRecom();
    const nota = S().getConfig("ico.observacion", "");
    return `<div class="ico-recom">
      <div class="section__head"><div><h4 style="margin:0">Observación y recomendación</h4>
        <p class="kpi__sub" style="margin:.15rem 0 0">Lectura automática de los datos + tu observación.</p></div></div>
      <div class="ico-recom__auto">${auto}</div>
      <label class="ico-recom__lbl" for="ico-obs">✍️ Observación del Coordinador/a (opcional)</label>
      <textarea class="input" id="ico-obs" rows="3" placeholder="Agrega tu análisis, contexto o gestión realizada. Se guarda automáticamente.">${u.esc(nota)}</textarea>
    </div>`;
  }
  function bindObs() {
    const t = document.getElementById("ico-obs");
    if (t) t.onblur = () => { S().setConfig("ico.observacion", t.value); ui().toast("Observación guardada", "ok"); };
  }

  /* ---- Informe imprimible A4 (una página) para Subdirección ---- */
  const ICR_CSS = `
    .icr{ max-width:180mm; margin:0 auto; text-align:left; color:#22303a; }
    .icr__head{ display:flex; align-items:center; gap:12px; border-bottom:3px solid #7a5cd0; padding-bottom:10px; margin-bottom:14px; }
    .icr__logo{ width:54px; height:54px; object-fit:contain; flex:none; }
    .icr__eb{ font-size:10px; letter-spacing:.12em; text-transform:uppercase; color:#7a5cd0; font-weight:800; }
    .icr__title{ font-family:'Fraunces',serif; font-size:19px; margin:2px 0 0; }
    .icr__meta{ font-size:10.5px; color:#5a6b66; margin-top:2px; }
    .icr__lbl{ font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:.05em; color:#7a5cd0; }
    .icr__grid2{ display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:12px 0; }
    .icr__box{ border:1px solid #e2e9f0; border-radius:10px; padding:10px 12px; }
    .icr__big{ font-family:'Fraunces',serif; font-size:34px; line-height:1; margin:3px 0; }
    .icr__badge{ display:inline-block; padding:3px 11px; border-radius:999px; font-size:11px; font-weight:800; }
    .icr__fte{ display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin:6px 0 4px; }
    .icr__fteb{ text-align:center; border:1px solid #e2e9f0; border-radius:8px; padding:6px 4px; }
    .icr__fteb b{ font-family:'Fraunces',serif; font-size:22px; display:block; }
    .icr__fteb span{ font-size:9.5px; color:#5a6b66; }
    .icr__evi{ display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin:5px 0 0; }
    .icr__evib{ border:1px solid #e2e9f0; border-radius:8px; padding:8px 6px; text-align:center; }
    .icr__evib b{ font-size:19px; display:block; font-family:'Fraunces',serif; }
    .icr__evib span{ font-size:9.5px; color:#5a6b66; }
    .icr__reco{ border:1px solid #e2e9f0; border-left:4px solid #7a5cd0; border-radius:8px; padding:10px 12px; font-size:11.5px; line-height:1.55; margin-top:5px; }
    .icr__firmas{ display:grid; grid-template-columns:1fr 1fr; gap:34px; margin-top:40px; }
    .icr__firma{ text-align:center; font-size:10.5px; color:#40536f; }
    .icr__firma .line{ border-top:1px solid #22303a; margin:0 6px 5px; padding-top:5px; font-weight:700; color:#22303a; }
    .icr__foot{ margin-top:16px; font-size:9.5px; color:#98a4ac; text-align:center; border-top:1px solid #e6ecf0; padding-top:6px; }
    .icr-h{ font-family:'Fraunces',serif; font-size:14px; font-weight:700; color:#0d5044; border-bottom:2px solid #e2e9f0; padding-bottom:3px; margin:14px 0 8px; }
    .icr-grid{ display:grid; grid-template-columns:1fr 62mm; gap:10px; }
    .icr-box{ border:1px solid #e2e9f0; border-radius:10px; padding:10px 12px; }
    .icr-row{ display:flex; align-items:center; gap:8px; margin:6px 0; }
    .icr-row>span{ width:52px; font-size:11.5px; font-weight:700; color:#40536f; }
    .icr-t{ flex:1; display:flex; height:26px; }
    .icr-b{ display:flex; align-items:center; padding:0 8px; color:#fff; font-weight:800; font-size:12px; white-space:nowrap; border-radius:6px; min-width:42px; }
    .icr-b + .icr-b{ border-radius:0 6px 6px 0; }
    .icr-b--ov{ background:repeating-linear-gradient(45deg,#c62f3b,#c62f3b 6px,#d9505b 6px,#d9505b 12px); justify-content:center; }
    .icr-res{ font-size:15px; font-weight:700; margin-top:8px; } .icr-res b{ font-family:'Fraunces',serif; font-size:20px; } .icr-res span{ font-size:11px; color:#5a6b66; font-weight:600; }
    .icr-jor{ font-size:10.5px; color:#5a6b66; border-top:1px solid #edf1f5; margin-top:8px; padding-top:6px; }
    .icr-dec{ border:1px solid #e2e9f0; border-top:5px solid; border-radius:10px; padding:8px 10px; text-align:center; }
    .icr-dec__q{ font-size:11px; font-weight:700; color:#40536f; }
    .icr-dec__a{ font-family:'Fraunces',serif; font-size:30px; font-weight:800; line-height:1.1; }
    .icr-dec__s{ font-size:10px; color:#5a6b66; margin-bottom:4px; }
    .icr-dec ul{ list-style:none; padding:0; margin:0; text-align:left; font-size:10.5px; }
    .icr-dec li{ padding:3px 0; border-top:1px solid #f0f3f6; }
    .icr-dec__r{ margin-top:5px; font-size:11px; background:#fbe6ea; border-radius:6px; padding:4px 6px; }
    .icr-tbl{ width:100%; border-collapse:collapse; font-size:11px; }
    .icr-tbl th{ background:#0f8f83; color:#fff; padding:5px 6px; font-weight:700; text-align:center; }
    .icr-tbl td{ padding:4px 6px; border-bottom:1px solid #e2e9f0; text-align:center; }
    .icr-tbl td:first-child,.icr-tbl th:first-child{ text-align:left; }
    .icr-p{ font-size:11px; line-height:1.55; text-align:justify; margin:0; }
    .icr-obs{ border:1px solid #cdd9e5; border-radius:8px; padding:6px 12px 10px; font-size:11px; line-height:1.5; }
    .icr-obs p{ margin:4px 0 2px; }
    .icr-obs__l{ border-bottom:1px solid #d6dee7; height:22px; }
    .b-ok{ background:#e4f6ec; color:#1c7a4c; } .b-warn{ background:#fbf1de; color:#b06f14; }
    .b-danger{ background:#fbe6ea; color:#c62f3b; } .b-neutral{ background:#eef2f1; color:#5a6b66; }`;

  function informeICOInner() {
    const u = ui();
    const recs = icoOrdenados();
    const last = recs.length ? recs[recs.length - 1] : null;
    const D = last ? icoDecision(last) : null;
    const J = icoJustificacion();
    const nota = S().getConfig("ico.observacion", "");
    const me = U.auth.current();
    const logo = new URL("assets/img/huap-logo.png", document.baseURI).href;
    const hoy = u.fechaCL(new Date().toISOString());
    const HEX = { ok: "#2f8a3e", warn: "#d98514", danger: "#c62f3b" };
    const col = D ? HEX[D.nivel] : "#5a6b84";
    const jcol = J ? HEX[J.nivel] : "#5a6b84";
    let barras = "<p>Sin registros mensuales.</p>";
    if (D) {
      const max = Math.max(D.demanda, D.base) || 1;
      const okP = Math.min(D.demanda, D.base) / max * 100, ovP = Math.max(0, D.demanda - D.base) / max * 100;
      barras = `<div class="icr-row"><span>Tienes</span><div class="icr-t"><div class="icr-b" style="width:${D.base / max * 100}%;background:#12b5a5">${D.base} h</div></div></div>
        <div class="icr-row"><span>Trabajo</span><div class="icr-t"><div class="icr-b" style="width:${okP}%;background:#5d7fa8">${D.demanda} h</div>${ovP ? `<div class="icr-b icr-b--ov" style="width:${ovP}%">+${D.falta} h</div>` : ""}</div></div>
        <div class="icr-res" style="color:${col}">${D.falta ? `Faltan <b>${D.falta} h</b> en el mes` : `Sobran <b>${D.sobra} h</b> en el mes`} <span>· ${D.pct}% del tiempo técnico${D.falta ? ` · ≈ ${D.semF} h por semana` : ""}</span></div>
        <div class="icr-jor">Jornada ${D.jornada} h = <b>${D.base} h técnicas (${D.pctTec}%)</b> + ${D.coord} h coordinación (${100 - D.pctTec}%)</div>`;
    }
    const ult = recs.slice(-6);
    const tabla = ult.length ? `<table class="icr-tbl"><thead><tr><th>Mes</th><th>Trabajo técnico</th><th>Horas técnicas</th><th>Diferencia</th><th>% del tiempo técnico</th></tr></thead><tbody>
      ${ult.map(r => { const d = icoDecision(r); return `<tr><td>${u.esc(icoPeriodoLabel(r.periodo))}</td><td>${d.demanda} h</td><td>${d.base} h</td>
        <td style="color:${d.falta ? "#c62f3b" : "#2f8a3e"};font-weight:700">${d.falta ? "Faltan " + d.falta + " h" : "Sobran " + d.sobra + " h"}</td><td style="font-weight:700;color:${HEX[d.nivel]}">${d.pct}%</td></tr>`; }).join("")}</tbody></table>` : "";
    const it = (ok, t) => `<li><b style="color:${ok ? jcol : "#a3afbe"}">${ok ? "✔" : "—"}</b> ${t}</li>`;
    const decision = J ? `<div class="icr-dec" style="border-top-color:${jcol}">
        <div class="icr-dec__q">¿Se justifica un/a Referente Técnico?</div>
        <div class="icr-dec__a" style="color:${jcol}">${J.cumple >= 2 ? "SÍ" : J.cumple === 1 ? "AÚN NO" : "NO"}</div>
        <div class="icr-dec__s">${J.cumple} de 3 criterios</div>
        <ul>${it(J.c1, `Sobrecarga en ${J.sobre} de ${J.n6} meses`)}${it(J.c2, `Faltan ${J.gapProm} h al mes (prom.)`)}${it(J.c3, `${J.audPend12 + J.pendientes} tarea(s) sin hacer`)}</ul>
      </div>` : "";
    return `<div class="icr">
      <div class="icr__head">
        <img class="icr__logo" src="${logo}" alt="">
        <div style="flex:1">
          <div class="icr__eb">Unidad de Buenas Prácticas Clínicas · HUAP</div>
          <h1 class="icr__title">Informe · Índice de Capacidad Operativa UBPC</h1>
          <div class="icr__meta">Período: <strong>${last ? u.esc(icoPeriodoLabel(last.periodo)) : "—"}</strong> · Emitido: ${hoy} · Dirigido a: <strong>Subdirección de Gestión del Cuidado</strong></div>
        </div>
      </div>

      <div class="icr-h">1. Resultado del mes</div>
      <div class="icr-grid"><div class="icr-box">${barras}</div>${decision}</div>

      ${tabla ? `<div class="icr-h">2. Evolución de los últimos meses</div>${tabla}` : ""}

      ${J ? `<div class="icr-h">3. Fundamento</div><p class="icr-p" style="white-space:pre-line">${u.esc(icoJustTexto(J))}</p>` : ""}

      <div class="icr-h">${J ? 4 : 3}. Observaciones y recomendaciones</div>
      <div class="icr-obs">${nota ? `<p>${u.esc(nota).replace(/\r?\n/g, "<br>")}</p>` : ""}${Array.from({ length: nota ? 3 : 6 }).map(() => '<div class="icr-obs__l"></div>').join("")}</div>

      <div class="icr__firmas">
        <div class="icr__firma"><div class="line">${me ? u.esc(me.nombre) : "&nbsp;"}</div>Coordinador/a UBPC · Responsable del indicador</div>
        <div class="icr__firma"><div class="line">&nbsp;</div>Subdirección de Gestión del Cuidado</div>
      </div>
      <div class="icr__foot">Cálculo: trabajo técnico del mes ÷ horas técnicas (${icoPctTec()}% de la jornada) × 100 · Portal de Gestión Operativa UBPC · HUAP · ${hoy}</div>
    </div>`;
  }

  function printInformeICO() {
    const u = ui();
    const w = window.open("", "_blank");
    if (!w) { u.toast("Permite las ventanas emergentes para imprimir", "danger"); return; }
    const fr = new URL("assets/fonts/fraunces.woff2", document.baseURI).href;
    const ns = new URL("assets/fonts/nunitosans.woff2", document.baseURI).href;
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe · Índice de Capacidad Operativa UBPC</title><style>
      @font-face{font-family:'Fraunces';src:url('${fr}') format('woff2');font-weight:100 900;font-display:swap}
      @font-face{font-family:'Nunito Sans';src:url('${ns}') format('woff2');font-weight:200 900;font-display:swap}
      @page{size:A4;margin:0}
      *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      html,body{margin:0}
      body{font-family:'Nunito Sans',system-ui,Arial,sans-serif;color:#22303a}
      .sheet{padding:0 14mm}
      ${ICR_CSS}
    </style></head><body>${u.printPaged(`<div class="sheet">${informeICOInner()}</div>`, 14)}</body></html>`);
    w.document.close();
    const go = () => { try { w.focus(); w.print(); } catch (e) {} };
    if (w.document.fonts && w.document.fonts.ready) { w.document.fonts.ready.then(() => setTimeout(go, 150)); setTimeout(go, 1400); }
    else setTimeout(go, 500);
  }

  function renderICO() {
    const u = ui();
    ensureIndCSS();
    const box = document.getElementById("ico-data");
    if (!box) return;
    const recs = icoOrdenados();
    const addBtn = `<div class="btn-row"><button class="btn btn--ghost btn--sm" id="ico-print" title="Abrir el informe en Reportes">📄 Ver en Reportes</button><button class="btn btn--ghost btn--sm" id="ico-params" title="Parámetros de estimación">⚙️ Parámetros</button><button class="btn btn--primary btn--sm" id="ico-add">+ Registrar mes</button></div>`;
    if (!recs.length) {
      box.innerHTML = `<div class="ico-data__head"><h4 class="ico-sec-title">📊 Resultado del mes</h4>${addBtn}</div>
        ${u.empty("Aún sin registros mensuales.", "Ingresa el primer mes o estímalo desde el portal para calcular el índice.", "🗓️")}
        ${icoEvidenciaHTML()}
        ${icoRecomendacionHTML()}`;
      const b = document.getElementById("ico-add"); if (b) b.onclick = () => icoForm(null);
      const pb = document.getElementById("ico-params"); if (pb) pb.onclick = () => icoParams();
      const prb = document.getElementById("ico-print"); if (prb) prb.onclick = () => { location.hash = "#/coord/reportes?rep=ico"; };
      bindObs();
      return;
    }
    const last = recs[recs.length - 1], prev = recs[recs.length - 2];
    const lp = icoIndex(last), pp = prev ? icoIndex(prev) : null;
    const est = icoEstado(lp);
    let vari = "";
    if (lp != null && pp != null) {
      const dd = lp - pp; // menor es mejor
      vari = dd < 0 ? `<span class="ico-var ico-var--good">↘ ${dd} pts · mejora la holgura</span>`
        : dd > 0 ? `<span class="ico-var ico-var--bad">↗ +${dd} pts · más tensión</span>`
        : `<span class="ico-var">→ se mantiene</span>`;
    }
    const labels = recs.map(r => icoPeriodoLabel(r.periodo));
    // Gráfico orientado a la decisión: cuántas ENFERMERAS de trabajo genera cada
    // mes (demanda ÷ horas de 1 enfermera) frente a la dotación actual (1). Cuando
    // la línea roja (trabajo) supera la verde (dotación=1), se necesita refuerzo.
    // En HORAS (no en fracciones de enfermera): así la distancia entre el trabajo
    // y lo que alcanza a hacer una enfermera se ve tal cual es.
    const reqVals = recs.map(r => Math.round(Number(r.demanda) || 0));
    const dispVals = recs.map(r => icoCap(r));
    const maxY = Math.ceil(Math.max.apply(null, reqVals.concat(dispVals)) * 1.15 / 50) * 50;
    const chart = recs.length > 1
      ? U.charts.lineChart({ labels, valueSuffix: "", maxY, series: [
          { name: "Horas de trabajo del mes", color: "var(--danger)", values: reqVals },
          { name: "Tus horas técnicas (" + icoPctTec() + "% de la jornada)", color: "#12b5a5", values: dispVals }
        ] })
      : `<p class="kpi__sub">Registra al menos dos meses para ver la tendencia.</p>`;

    const rows = recs.slice().reverse().map(r => {
      const pct = icoIndex(r), e = icoEstado(pct);
      return `<tr>
        <td><strong>${u.esc(icoPeriodoLabel(r.periodo))}</strong></td>
        <td class="right">${r.demanda != null ? u.esc(r.demanda) : "—"}</td>
        <td class="right">${r.horas != null ? icoCap(r) + ' <span class="kpi__sub">de ' + u.esc(r.horas) + "</span>" : "—"}</td>
        <td class="right">${Number(r.auditPend) ? u.esc(r.auditPend) + " <span class=\"kpi__sub\">(" + Math.round(Number(r.auditPend) * icoHorasAudit()) + " h)</span>" : "—"}</td>
        <td class="right" style="font-weight:800;color:${e.c}">${pct == null ? "—" : pct + "%"}</td>
        <td><span class="badge badge--${e.k}">${e.l}</span></td>
        <td class="acciones"><div class="btn-row">
          <button class="btn-icon" data-icoedit="${r.id}" title="Editar">✏️</button>
          <button class="btn-icon" data-icodel="${r.id}" title="Eliminar">🗑️</button></div></td></tr>`;
    }).join("");

    box.innerHTML = `<div class="ico-data__head"><h4 class="ico-sec-title">📊 Resultado del mes</h4>${addBtn}</div>
      <div class="icx">${icoHeroHTML(last)}${icoJustHTML(icoJustificacion())}</div>

      <details class="ico-mas">
        <summary class="ico-mas__sum">📈 Ver detalle: cálculo, evolución, evidencia y recomendación</summary>
        <div style="margin-top:.6rem">
          <h4 class="ico-sec-title" style="margin:.4rem 0 .1rem">🧮 Cómo se calcula la demanda · ${u.esc(icoPeriodoLabel(last.periodo))}</h4>
          <p class="kpi__sub" style="margin:.1rem 0 .4rem">El trabajo (demanda) es la <strong>suma del tiempo de cada actividad</strong> del mes (cantidad × tiempo promedio). Se divide por tus <strong>horas técnicas</strong> (${icoCap(last)} h = ${icoPctTec()}% de ${u.esc(last.horas)} h; el resto es coordinación): <strong>bajo 100%</strong> alcanza; <strong>sobre 100%</strong> el trabajo supera tu tiempo técnico. Ajusta los tiempos en <strong>⚙️ Parámetros</strong> si no reflejan tu realidad.</p>
          ${icoBreakdownHTML(last.periodo)}
          <div class="btn-row" style="margin:.4rem 0 .2rem"><button class="btn btn--ghost btn--sm" id="ico-recalc-last">🔗 Recalcular ${u.esc(icoPeriodoLabel(last.periodo))} con la actividad del portal</button></div>
          <h4 class="ico-sec-title" style="margin:1.1rem 0 .1rem">📈 Trabajo técnico vs. tus horas técnicas, mes a mes</h4>
          <p class="kpi__sub" style="margin:.1rem 0 .3rem">La línea <strong>roja</strong> son las horas de trabajo técnico de cada mes; la <strong>verde</strong>, tus horas técnicas disponibles. <strong>La distancia entre ambas son las horas que quedan sin cubrir.</strong></p>
          <div style="margin:.4rem 0">${chart}</div>
          <div class="table-wrap"><table class="tbl"><thead><tr>
            <th>Mes</th><th class="right">Demanda (h)</th><th class="right">Horas técnicas (h)</th><th class="right">RNAO no medidas</th><th class="right">Índice</th><th>Estado</th><th></th>
          </tr></thead><tbody>${rows}</tbody></table></div>
          ${icoEvidenciaHTML()}
          ${icoRecomendacionHTML()}
        </div>
      </details>`;

    document.getElementById("ico-add").onclick = () => icoForm(null);
    document.getElementById("ico-params").onclick = () => icoParams();
    document.getElementById("ico-print").onclick = () => { location.hash = "#/coord/reportes?rep=ico"; };
    const cpy = document.getElementById("ico-copy");
    if (cpy) cpy.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation();
      const t = (document.getElementById("ico-just-txt") || {}).innerText || "";
      const done = () => u.toast("Texto copiado", "ok");
      try { navigator.clipboard.writeText(t).then(done, () => u.toast("No se pudo copiar; selecciónalo manualmente", "warn")); }
      catch (e) { u.toast("No se pudo copiar; selecciónalo manualmente", "warn"); }
    };
    const rcl = document.getElementById("ico-recalc-last");
    if (rcl) rcl.onclick = () => {
      const est = icoEstimar(last.periodo);
      if (!est.items.some(i => i.n > 0)) { u.toast("No hay actividad registrada en " + icoPeriodoLabel(last.periodo) + " para recalcular.", "warn"); return; }
      u.modal({
        title: "Recalcular demanda · " + icoPeriodoLabel(last.periodo),
        body: `<p class="narrativo">Se recalculará la demanda de <strong>${u.esc(icoPeriodoLabel(last.periodo))}</strong> a <strong>${est.total} h</strong> con la actividad real del portal y los tiempos vigentes (reemplaza el valor actual de ${u.esc(last.demanda)} h).</p>`,
        footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>Recalcular</button>`,
        onMount(mm) { mm.querySelector("[data-ok]").onclick = () => { S().update("capacidadOperativa", last.id, { demanda: est.total }); u.closeModal(); u.toast("Demanda recalculada: " + est.total + " h", "ok"); renderICO(); }; }
      });
    };
    bindObs();
    box.querySelectorAll("[data-icoedit]").forEach(b => b.onclick = () => icoForm(S().get("capacidadOperativa", b.dataset.icoedit)));
    box.querySelectorAll("[data-icodel]").forEach(b => b.onclick = () =>
      u.confirmDelete("¿Eliminar este registro mensual?", () => { S().remove("capacidadOperativa", b.dataset.icodel); renderICO(); }));
  }

  /* ---------- Ficha técnica destacada: Índice de Capacidad Operativa UBPC ---------- */
  function fichaCapacidadOperativa() {
    const acc = TIPO_COLOR.Estructura; // morado (indicador de estructura)
    const clase = [
      ["Tipo", "Estructura"],
      ["Dimensión", "Capacidad operativa"],
      ["Subdimensión", "Disponibilidad de recurso humano"],
      ["Periodicidad", "Mensual"],
      ["Responsable", "Coordinador UBPC"]
    ];
    const bandas = [
      ["ok", "≤ 100%", "Tu tiempo técnico alcanza"],
      ["warn", "101 – 130%", "Al límite · monitorear"],
      ["warn", "131 – 200%", "Refuerzo parcial de EU"],
      ["danger", "> 200%", "Se necesita otra EU"]
    ];
    return `<div class="card ico-ficha ico-ficha--flat" style="--acc:${acc}">
        <div class="ico-ficha__head">
          <span class="ico-ficha__badge">Estructura</span>
          <div class="ico-ficha__id">
            <span class="ico-ficha__eb">Indicador UBPC</span>
            <h3 class="ico-ficha__title">Índice de Capacidad Operativa UBPC</h3>
          </div>
          <span class="ico-ficha__soon ico-ficha__soon--live">🗓️ Actualización mensual</span>
        </div>

        <div id="ico-data" class="ico-data"></div>

        <details class="ico-tecnica">
          <summary class="ico-tecnica__sum">📋 Ficha técnica — qué mide y cómo se lee</summary>
          <div class="ico-grid" style="margin-top:.6rem">
            <div class="ico-block">
              <span class="ico-lbl">Objetivo</span>
              <p class="narrativo" style="margin:.2rem 0 0">Determinar si las horas profesionales disponibles del Coordinador UBPC son suficientes para responder a la demanda técnica y fundamentar la necesidad de un/a enfermero/a referente.</p>
            </div>
            <div class="ico-block">
              <span class="ico-lbl">Fórmula</span>
              <div class="ico-formula">
                <div class="ico-frac">
                  <span class="ico-frac__num">Demanda técnica mensual</span>
                  <span class="ico-frac__bar"></span>
                  <span class="ico-frac__den">Horas técnicas disponibles (80% de la jornada)</span>
                </div>
                <span class="ico-frac__x">× 100</span>
              </div>
            </div>
          </div>
          <div class="ico-block" style="margin-top:.7rem">
            <span class="ico-lbl">Cómo leer el resultado (semáforo)</span>
            <div class="ico-sem">
              ${bandas.map(b => `<div class="ico-sem__band ico-sem__band--${b[0]}">
                <b>${b[1]}</b><span>${b[2]}</span></div>`).join("")}
            </div>
            <p class="kpi__sub" style="margin:.5rem 0 0">A menor índice, mayor holgura: un valor sobre 100% indica que el trabajo técnico supera las horas técnicas disponibles (la jornada menos el tiempo de coordinación).</p>
          </div>
          <div class="ico-class" style="margin-top:.7rem">
            ${clase.map(c => `<div class="ico-cl"><span>${c[0]}</span><b>${c[1]}</b></div>`).join("")}
          </div>
        </details>
      </div>`;
  }

  /* ============================================================
     VISTA · TABLERO DE CONTROL DE INDICADORES (pestañas)
     Principio: registrar una vez, vincular, actualizar solo y decidir.
     ============================================================ */
  const TABS_IND = [
    { key: "resumen", label: "Resumen ejecutivo" },
    { key: "registrados", label: "Indicadores registrados" },
    { key: "rnao", label: "RNAO / BPSO" },
    { key: "nt234", label: "NT 234" },
    { key: "epi", label: "Epidemiología LPP" },
    { key: "capacidad", label: "Capacidad Operativa" },
    { key: "fichas", label: "Fichas técnicas" },
    { key: "evi", label: "Recomendaciones de EVI" }
  ];
  let _box = null, _tab = "resumen";
  const F = { per: "", prog: "", guia: "", unidad: "", tipo: "", estado: "", fuente: "" };
  let _vista = "tarjetas", _gran = "mensual";
  function indicadores(params) {
    let tab = (params && params.tab) || "resumen";
    if (tab === "matriz") tab = "fichas";
    return `<div class="page-head"><h1>Indicadores UBPC</h1>
      <p>Tablero de control institucional: indicadores registrados y conectados, con ficha técnica, semáforo, tendencias, brechas y acciones.</p></div>
      ${U.components.resource.tabsBar("coord", "indicadores", TABS_IND, tab)}
      <div id="ind-body"></div>`;
  }
  function indBind(main, params) {
    _tab = (params && params.tab) || "resumen";
    if (_tab === "matriz") _tab = "fichas";
    _box = document.getElementById("ind-body");
    seedRnaoLPP();
    renderTab();
  }
  function renderTab() {
    if (!_box) return;
    ensureIndCSS();
    const r = { resumen: renderResumen, registrados: renderRegistrados, rnao: renderRnao, nt234: renderNT, epi: renderEpiTab, capacidad: renderCapacidad, fichas: renderFichas, evi: renderEviTab }[_tab] || renderResumen;
    try { r(_box); } catch (e) { _box.innerHTML = ui().empty("No se pudo mostrar esta sección.", String(e && e.message || e), "⚠️"); }
  }
  // Encabezado uniforme: título + subtítulo breve; la explicación queda en ⓘ (desplegable).
  const SH = (ico, t, sub) => `<div class="ixx-h"><h3>${ico} ${ui().esc(t)}</h3>${sub ? `<span>${ui().esc(sub)}</span>` : ""}</div>`;
  const intro = (t) => `<details class="ixx-info"><summary title="Cómo se lee">ⓘ Cómo se lee</summary><div>${t}</div></details>`;
  const head = (ico, t, sub, info, right) => `<div class="ixx-head"><div class="ixx-head__t"><h3>${ico} ${ui().esc(t)}</h3>${sub ? `<span>${ui().esc(sub)}</span>` : ""}</div>${info ? intro(info) : ""}${right ? `<div class="ixx-head__r">${right}</div>` : ""}</div>`;

  /* ---------- Filtros ---------- */
  const optsDe = arr => [...new Set(arr.filter(x => x != null && String(x).trim() !== ""))].sort();
  function periodosTodos() { const s0 = new Set(); S().all("indicadores").forEach(i => segValidos(i).forEach(x => x.periodo && s0.add(x.periodo))); return [...s0].sort().reverse(); }
  const optUnidad = () => F.unidad || F.per ? { unidad: F.unidad || "", hasta: F.per || "" } : undefined;
  function aplicarFiltros(list) {
    const o = optUnidad();
    return list.filter(i => (!F.prog || (i.programa || "Sin programa") === F.prog)
      && (!F.guia || (i.guia || "General") === F.guia)
      && (!F.tipo || i.tipo === F.tipo)
      && (!F.fuente || (i.fuenteDatos || "Sin fuente") === F.fuente)
      && (!F.unidad || segValidos(i).some(x => (x.unidad || "General") === F.unidad))
      && (!F.estado || semaforo(i, o) === F.estado));
  }
  function filtrosHTML(campos) {
    const all = S().all("indicadores"); const u = ui();
    const sel = (k, lab, opts, fmt) => `<select class="select ixx-f" data-f="${k}" aria-label="${lab}"><option value="">${lab}: todos</option>${opts.map(o => `<option value="${u.esc(o)}"${F[k] === o ? " selected" : ""}>${u.esc(fmt ? fmt(o) : o)}</option>`).join("")}</select>`;
    const def = {
      per: () => sel("per", "Período", periodosTodos()),
      prog: () => sel("prog", "Programa", optsDe(all.map(i => i.programa || "Sin programa"))),
      guia: () => sel("guia", "Guía", optsDe(all.map(i => i.guia || "General"))),
      unidad: () => sel("unidad", "Unidad", optsDe([].concat(...all.map(i => segValidos(i).map(x => x.unidad || "General"))))),
      tipo: () => sel("tipo", "Tipo", TIPOS),
      estado: () => sel("estado", "Estado", ["verde", "amarillo", "rojo", "sd"], k => SEM[k].l),
      fuente: () => sel("fuente", "Fuente", optsDe(all.map(i => i.fuenteDatos || "Sin fuente")))
    };
    const activos = Object.keys(F).filter(k => F[k]).length;
    return `<div class="ixx-filters">${campos.map(c => def[c]()).join("")}${activos ? `<button type="button" class="btn btn--ghost btn--sm" id="ixx-clear">✖ Limpiar filtros</button>` : ""}</div>`;
  }
  function bindFiltros(root) {
    root.querySelectorAll("[data-f]").forEach(s0 => s0.onchange = () => { F[s0.dataset.f] = s0.value; renderTab(); });
    const c = root.querySelector("#ixx-clear"); if (c) c.onclick = () => { Object.keys(F).forEach(k => F[k] = ""); renderTab(); };
  }

  /* ---------- Indicadores CONECTADOS (se calculan desde su módulo de origen) ---------- */
  const fmtFecha = d => d ? ui().fechaCL(d) : "—";
  const maxFecha = recs => recs.map(r => r.fechaModificacion || r.fechaCreacion || r.fecha || "").filter(Boolean).sort().pop() || "";
  function conectados() {
    const out = []; const CSx = U.coordStats || {}; const NT = U.ntUtil || {};
    // RNAO/BPSO: cumplimiento global por guía (promedio de la última evaluación de cada unidad)
    const evals = S().all("evaluacionesRNAO");
    const metaR = CSx.metaInstitucional ? CSx.metaInstitucional() : null;
    optsDe(evals.map(e => e.guia)).forEach(g => {
      const eg = evals.filter(e => e.guia === g);
      const porPer = {};
      eg.forEach(e => { const v = CSx.globalCumplimiento ? CSx.globalCumplimiento(e) : null; if (v == null) return; const k = e.periodo || String(e.fecha || "").slice(0, 7); (porPer[k] = porPer[k] || []).push(v); });
      const pers = Object.keys(porPer).sort(); if (!pers.length) return;
      const serieC = pers.map(k => ({ periodo: k, valor: d2(porPer[k].reduce((a, b) => a + b, 0) / porPer[k].length) }));
      out.push({ key: "rnao:" + g, nombre: "Cumplimiento global RNAO · " + g, programa: "RNAO / BPSO", tipo: "Proceso", fuente: "Evaluaciones RNAO/BPSO", ruta: "#/coord/m3?tab=evaluaciones",
        sentido: "Mayor es mejor", meta: metaR, serie: serieC, fecha: maxFecha(eg), nota: eg.length + " evaluación(es) · promedio de unidades del período" });
    });
    // NT 234: Indicador Global institucional (2 medidas ejecutadas) por período
    const meds = S().all("nt234");
    if (meds.length && NT.globalNT) {
      const pers = NT.periodosNT ? NT.periodosNT(meds) : optsDe(meds.map(m => m.periodo));
      const serieC = pers.map(per => { const l = meds.filter(m => m.periodo === per).map(NT.globalNT).filter(v => v != null); return l.length ? { periodo: per, valor: d2(l.reduce((a, b) => a + b, 0) / l.length) } : null; }).filter(Boolean);
      if (serieC.length) out.push({ key: "nt234:global", nombre: "Indicador Global NT 234 (2 medidas ejecutadas)", programa: "NT 234 · Prevención de LPP", tipo: "Proceso", fuente: "Seguimiento NT 234", ruta: "#/coord/m1?tab=nt234&sub=seguimiento",
        sentido: "Mayor es mejor", meta: NT.meta234 ? NT.meta234() : null, serie: serieC, fecha: maxFecha(meds), nota: "Promedio de unidades del período" });
    }
    // Epidemiología LPP (institucional, por mes)
    // Solo resultados validados (consolidados) del registro de vigilancia LPP
    const epi = S().all("epiLPP").filter(r => !U.lppEpi || U.lppEpi.esValidado(r));
    if (epi.length && NT.epiMes) {
      const pers = optsDe(epi.map(r => r.periodo));
      const meses = pers.map(p => NT.epiMes(epi, p, () => true));
      [["inc", "Incidencia de LPP intrahospitalaria", "Menor es mejor", "Resultado"], ["prev", "Prevalencia de LPP", "Menor es mejor", "Resultado"], ["lib", "Pacientes libres de LPP intrahospitalaria", "Mayor es mejor", "Resultado"]].forEach(([k, n, sen, t]) => {
        const serieC = meses.filter(m => m[k] != null).map(m => ({ periodo: m.per, valor: d2(m[k]) }));
        if (!serieC.length) return;
        const indDef = (NT.EPI_IND || []).find(x => x.k === k);
        out.push({ key: "epi:" + k, nombre: n, programa: "Epidemiología LPP", tipo: t, fuente: "Epidemiología LPP", ruta: "#/coord/m1?tab=nt234&sub=epi",
          sentido: sen, meta: indDef && NT.epiMeta ? NT.epiMeta(indDef) : null, serie: serieC, fecha: maxFecha(epi), nota: "Conteos del mes; denominador validado" });
      });
    }
    // Red Champion: % de Champions activos con participación en los últimos 60 días
    const ch = S().all("redChampion").filter(c => c.estado === "Activo");
    if (ch.length && U.rnaoChamp && U.rnaoChamp.stats) {
      const act = ch.filter(c => U.rnaoChamp.stats(c.id).nivel === "activo").length;
      out.push({ key: "champ:activos", nombre: "Champions con participación reciente (60 días)", programa: "Capacitación y Champions", tipo: "Estructura", fuente: "Red de Champions", ruta: "#/coord/m3?tab=champion",
        sentido: "Mayor es mejor", meta: null, serie: [{ periodo: "Actual", valor: pct(act, ch.length) }], fecha: maxFecha(S().all("participacionChampion").concat(S().all("convocatoriaChampion"))), nota: act + " de " + ch.length + " Champions activos" });
    }
    // Capacitación: cobertura (personas capacitadas / población objetivo), solo si hay denominador
    const acts = S().all("actividades");
    const po = acts.reduce((n, a) => n + (parseInt(a.poblacionObjetivo) || 0), 0), pc = acts.reduce((n, a) => n + (parseInt(a.personasCapacitadas) || 0), 0);
    if (acts.length && po > 0) out.push({ key: "cap:cobertura", nombre: "Cobertura de capacitación", programa: "Capacitación y Champions", tipo: "Proceso", fuente: "Capacitaciones", ruta: "#/coord/m4",
      sentido: "Mayor es mejor", meta: null, serie: [{ periodo: "Acumulado", valor: pct(pc, po) }], fecha: maxFecha(acts), nota: pc + " capacitados / " + po + " población objetivo" });
    // Gestión documental
    const docs = S().all("documentos");
    if (docs.length) {
      const vig = docs.filter(d => /vigente/i.test(d.estado || "")).length, vb = docs.filter(d => /s[íi]/i.test(d.revisadoUBP || "")).length;
      out.push({ key: "doc:vigentes", nombre: "Documentos institucionales vigentes", programa: "Gestión documental", tipo: "Estructura", fuente: "Gestión documental", ruta: "#/coord/m2?tab=documentos",
        sentido: "Mayor es mejor", meta: null, serie: [{ periodo: "Actual", valor: pct(vig, docs.length) }], fecha: maxFecha(docs), nota: vig + " de " + docs.length + " documentos" });
      out.push({ key: "doc:vb", nombre: "Documentos con V°B° UBPC", programa: "Gestión documental", tipo: "Proceso", fuente: "Gestión documental", ruta: "#/coord/m2?tab=documentos",
        sentido: "Mayor es mejor", meta: null, serie: [{ periodo: "Actual", valor: pct(vb, docs.length) }], fecha: maxFecha(docs), nota: vb + " de " + docs.length + " revisados" });
    }
    // Auditorías / monitoreo del Referente
    const mon = S().all("monitoreoRef");
    if (mon.length) { const c = mon.filter(m => /complet|realiz|cerr/i.test(m.estado || "")).length;
      out.push({ key: "aud:monitoreo", nombre: "Auditorías / monitoreos completados", programa: "Calidad y seguridad del paciente", tipo: "Proceso", fuente: "Monitoreo del Referente", ruta: "#/ref/home",
        sentido: "Mayor es mejor", meta: null, serie: [{ periodo: "Acumulado", valor: pct(c, mon.length) }], fecha: maxFecha(mon), nota: c + " de " + mon.length + " registros" }); }
    // Articulación: acuerdos cumplidos
    const acu = S().all("acuerdos");
    if (acu.length) { const c = acu.filter(a => /cumpl|complet|cerr|finaliz/i.test(a.estado || "")).length;
      out.push({ key: "acu:cumplidos", nombre: "Acuerdos cumplidos", programa: "Gestión UBPC", tipo: "Proceso", fuente: "Articulación y respaldo", ruta: "#/coord/m5?tab=acuerdos",
        sentido: "Mayor es mejor", meta: null, serie: [{ periodo: "Acumulado", valor: pct(c, acu.length) }], fecha: maxFecha(acu), nota: c + " de " + acu.length + " acuerdos" }); }
    // Valor, estado y variación (mismo criterio que los registrados)
    const oficiales = S().all("indicadores");
    out.forEach(c => {
      const pseudo = { sentido: c.sentido, meta: c.meta == null ? "" : c.meta };
      c.valor = c.serie.length ? c.serie[c.serie.length - 1].valor : null;
      c.periodo = c.serie.length ? c.serie[c.serie.length - 1].periodo : "";
      c.sem = c.valor == null ? "sd" : semaforoDe(pseudo, c.valor);
      c.variacion = c.serie.length > 1 ? d2(c.valor - c.serie[c.serie.length - 2].valor) : null;
      c.fav = c.variacion == null || c.variacion === 0 ? null : (c.sentido === "Menor es mejor" ? c.variacion < 0 : c.variacion > 0);
      // ¿Ya está incorporado al registro oficial? (por clave de origen o por nombre) → no se cuenta dos veces
      c.oficial = oficiales.find(i => i.origenConectado === c.key || normNombre(i.nombre) === normNombre(c.nombre)) || null;
    });
    return out;
  }

  /* ---------- Componentes estándar ---------- */
  const fmtV = (v, ind) => v == null ? "—" : (String(v).replace(".", ",") + ((ind && ind.unidadMedida && !/porcentaje/i.test(ind.unidadMedida)) ? "" : "%"));
  const metaTxt = (ind) => {
    if (ind.meta === "" || ind.meta == null) return "Sin meta establecida";
    if (esRango(ind)) return "Rango " + ind.meta + "–" + (ind.metaMax != null && ind.metaMax !== "" ? ind.metaMax : "?");
    return (menorMejor(ind) ? "≤ " : "≥ ") + ind.meta + "%";
  };
  // Ficha técnica: campos, completitud y valores derivados (sin inventar)
  const FICHA_DEF = [
    ["nombre", "Nombre del indicador", true], ["objetivo", "Objetivo", true], ["justificacion", "Justificación", true],
    ["tipo", "Tipo de indicador", true], ["programa", "Programa o línea de trabajo", true], ["formula", "Fórmula de cálculo", "noEstr"],
    ["numeradorDesc", "Numerador", "noEstr"], ["denominadorDesc", "Denominador", "noEstr"], ["factor", "Factor de amplificación", false],
    ["unidadMedida", "Unidad de medida", true], ["criteriosInclusion", "Criterios de inclusión", false], ["criteriosExclusion", "Criterios de exclusión", false],
    ["fuenteDatos", "Fuente de información", true], ["periodicidad", "Periodicidad", true], ["meta", "Meta", true],
    ["umbralSeguimiento", "Criterios de semaforización", true], ["sentido", "Sentido esperado", true], ["responsable", "Responsable de la medición", true],
    ["metodologia", "Metodología de medición", true], ["interpretacion", "Interpretación del resultado", true], ["referencia", "Referencia normativa o bibliográfica", false]
  ];
  function fichaValor(ind, k) {
    const v = ind[k];
    if (ind.tipo === "Estructura" && ["formula", "numeradorDesc", "denominadorDesc", "factor", "criteriosInclusion", "criteriosExclusion"].includes(k) && (v == null || v === "")) return "No aplica (indicador de estructura)";
    if (k === "factor") return (v != null && v !== "") ? v : (ind.tipo !== "Estructura" && /×\s*100\b/.test(ind.formula || "") ? "100 (según la fórmula)" : "");
    if (k === "unidadMedida") return v || (ind.tipo !== "Estructura" && /×\s*100\b/.test(ind.formula || "") ? "Porcentaje (%) · según la fórmula" : "");
    if (k === "meta") return (v === "" || v == null) ? "" : metaTxt(ind);
    if (k === "umbralSeguimiento") { const us = umbralSem(ind); return us.def ? "" : `Verde: en meta · Amarillo: hasta ${us.v} pts fuera de la meta · Rojo: más de ${us.v} pts`; }
    if (k === "sentido") return v ? ({ "Mayor es mejor": "Aumentar (mayor es mejor)", "Menor es mejor": "Disminuir (menor es mejor)", "Dentro de un rango": "Mantenerse dentro de un rango" }[v] || v) : "";
    if (k === "referencia") return v || (ind.codigoNquire ? "Consolidado Nacional NQUIRE · RNAO (código " + ind.codigoNquire + ")" : "");
    return v == null ? "" : String(v);
  }
  function fichaFaltantes(ind) {
    return FICHA_DEF.filter(([k, , req]) => (req === true || (req === "noEstr" && ind.tipo !== "Estructura")) && !String(fichaValor(ind, k) || "").trim()).map(([, l]) => l);
  }
  function fichaCompletitud(ind) {
    const req = FICHA_DEF.filter(([, , r]) => r === true || (r === "noEstr" && ind.tipo !== "Estructura")).length;
    return Math.round((req - fichaFaltantes(ind).length) / req * 100);
  }
  function chipProg(p) { const c = progColor(p); return p ? `<span class="ixx-prog" style="--pc:${c}">${ui().esc(p)}</span>` : `<span class="ixx-prog" style="--pc:#b7c1cc">Sin programa</span>`; }
  function chipTipo(t) { const c = TIPO_COLOR[t] || "#8a94a6"; return `<span class="ixx-tipo" style="--tc:${c}">${ui().esc(t || "—")}</span>`; }
  function semBadge(k) { const sm = SEM[k]; return `<span class="ixx-sem ixx-sem--${k}">${sm.l}</span>`; }

  // Tarjeta estándar de indicador registrado
  function indCard(ind) {
    const u = ui(); const o = optUnidad();
    const semK = semaforo(ind, o); const sm = SEM[semK];
    const cur = currentValue(ind, o); const t = tendencia(ind, o); const s0 = serie(ind, o);
    const per = ultimoPeriodo(ind, o);
    const spark = s0.length > 2 ? U.charts.sparkline(s0.map(x => x.valor), { color: sm.c, meta: Number(ind.meta) }) : "";
    const pi = proximaInfo(ind);
    const pend = pi && pi.overdue ? `<div class="ixx-alert">⏰ Medición pendiente desde ${u.esc(pi.label)}</div>` : (!segValidos(ind).length ? `<div class="ixx-alert ixx-alert--g">📭 Sin mediciones registradas</div>` : "");
    const comp = fichaCompletitud(ind);
    const tcol = t.fav == null ? "var(--text-muted)" : (t.fav ? "#1f9d57" : "#c62f3b");
    return `<article class="ixx-card ixx-card--${semK}">
      <div class="ixx-card__top">${chipTipo(ind.tipo)}${chipProg(ind.programa)}${semBadge(semK)}</div>
      <h4 class="ixx-card__n">${u.esc(ind.nombre || "Indicador")}</h4>
      <div class="ixx-card__g">${u.esc(ind.guia || "General")}${F.unidad ? " · " + u.esc(F.unidad) : ""}</div>
      <div class="ixx-card__fig">
        <div class="ixx-card__v" style="color:${sm.c}">${fmtV(cur, ind)}</div>
        <div class="ixx-card__m"><span>${u.esc(metaTxt(ind))}</span><span>${per ? "Período " + u.esc(perLabel(ind, per)) : "Sin período"}</span></div>
        <div class="ixx-card__t" style="color:${tcol}" title="Variación respecto de la medición anterior">${t.d == null ? "—" : t.arrow + " " + u.esc(t.txt)}<small>${t.fav == null ? "tendencia" : t.fav ? "favorable" : "desfavorable"}</small></div>
      </div>
      ${spark ? `<div class="ixx-card__sp">${spark}</div>` : ""}
      ${pend}
      <div class="ixx-card__act">
        <button class="btn btn--ghost btn--sm" data-ificha="${ind.id}" title="Ficha técnica (${comp}% completa)">📋 Ficha <span class="ixx-comp ${comp < 100 ? "is-low" : ""}">${comp}%</span></button>
        <button class="btn btn--ghost btn--sm" data-idet="${ind.id}">📈 Historial</button>
        <button class="btn btn--primary btn--sm" data-iseg="${ind.id}">+ Medición</button>
        <span style="flex:1"></span>
        <button class="btn-icon" data-ied="${ind.id}" title="Editar">✏️</button>
        <button class="btn-icon" data-idel="${ind.id}" title="Eliminar">🗑️</button>
      </div></article>`;
  }
  function indTabla(list) {
    const u = ui(); const o = optUnidad();
    return `<div class="table-wrap"><table class="tbl tbl--compact ixx-tbl"><thead><tr><th>Indicador</th><th class="c">Tipo</th><th class="c">Programa</th><th class="c">Resultado</th><th class="c">Período</th><th class="c">Meta</th><th class="c">Estado</th><th class="c">Variación</th><th class="c">Ficha</th><th class="c">Acciones</th></tr></thead><tbody>
      ${list.map(i => { const k = semaforo(i, o), t = tendencia(i, o), pi = proximaInfo(i), comp = fichaCompletitud(i);
        return `<tr><td class="l"><b>${u.esc(i.nombre)}</b><div class="kpi__sub">${u.esc(i.guia || "General")}${pi && pi.overdue ? ` · <span style="color:#c62f3b;font-weight:700">⏰ pendiente</span>` : ""}</div></td>
          <td class="c">${chipTipo(i.tipo)}</td><td class="c">${chipProg(i.programa)}</td>
          <td class="c"><b class="ixx-res" style="color:${SEM[k].c}">${fmtV(currentValue(i, o), i)}</b></td><td class="c">${u.esc(perLabel(i, ultimoPeriodo(i, o)) || "—")}</td><td class="c">${u.esc(metaTxt(i))}</td>
          <td class="c">${semBadge(k)}</td><td class="c" style="color:${t.fav == null ? "inherit" : t.fav ? "#1f9d57" : "#c62f3b"};font-weight:700">${t.d == null ? "—" : t.arrow + " " + u.esc(t.txt)}</td>
          <td class="c"><button class="btn btn--ghost btn--sm" data-ificha="${i.id}">📋 ${comp}%</button></td>
          <td class="c"><div class="btn-row" style="justify-content:center;flex-wrap:nowrap"><button class="btn btn--ghost btn--sm" data-idet="${i.id}">Historial</button><button class="btn btn--primary btn--sm" data-iseg="${i.id}">+ Medición</button><button class="btn-icon" data-ied="${i.id}">✏️</button><button class="btn-icon" data-idel="${i.id}">🗑️</button></div></td></tr>`; }).join("")}
      </tbody></table></div>`;
  }
  function bindIndActions(root) {
    const u = ui();
    root.querySelectorAll("[data-idet]").forEach(b => b.onclick = () => detalle(S().get("indicadores", b.dataset.idet)));
    root.querySelectorAll("[data-ied]").forEach(b => b.onclick = () => ficha(S().get("indicadores", b.dataset.ied)));
    root.querySelectorAll("[data-iseg]").forEach(b => b.onclick = () => addSeguimiento(S().get("indicadores", b.dataset.iseg)));
    root.querySelectorAll("[data-ificha]").forEach(b => b.onclick = () => fichaView(S().get("indicadores", b.dataset.ificha)));
    root.querySelectorAll("[data-idel]").forEach(b => b.onclick = () => u.confirmDelete("¿Eliminar este indicador y su ficha técnica? Se pierden sus mediciones.", () => { S().remove("indicadores", b.dataset.idel); renderTab(); }));
    root.querySelectorAll("[data-icon]").forEach(b => b.onclick = () => incorporarConectado(b.dataset.icon));
  }
  // Tarjeta de indicador conectado (solo lectura; fuente y fecha visibles)
  function conCard(c) {
    const u = ui(); const sm = SEM[c.sem];
    const spark = c.serie.length > 2 ? U.charts.sparkline(c.serie.map(x => x.valor), { color: sm.c, meta: c.meta }) : "";
    const tcol = c.fav == null ? "var(--text-muted)" : (c.fav ? "#1f9d57" : "#c62f3b");
    return `<article class="ixx-card ixx-card--con ixx-card--${c.sem}">
      <div class="ixx-card__top">${chipTipo(c.tipo)}${chipProg(c.programa)}${semBadge(c.sem)}</div>
      <h4 class="ixx-card__n">${u.esc(c.nombre)}</h4>
      <div class="ixx-card__g"><span class="ixx-tag-src" title="Calculado automáticamente desde ${u.esc(c.fuente)}">📡 ${u.esc(c.fuente)}</span> act. ${fmtFecha(c.fecha)}</div>
      <div class="ixx-card__fig"><div class="ixx-card__v" style="color:${sm.c}">${c.valor == null ? "—" : String(c.valor).replace(".", ",") + "%"}</div>
        <div class="ixx-card__m"><span>${c.meta == null || c.meta === "" ? "Sin meta establecida" : (c.sentido === "Menor es mejor" ? "≤ " : "≥ ") + c.meta + "%"}</span><span>${u.esc(c.periodo || "")}</span></div>
        <div class="ixx-card__t" style="color:${tcol}">${c.variacion == null ? "—" : (c.variacion > 0 ? "▲ +" : c.variacion < 0 ? "▼ " : "→ ") + String(c.variacion).replace(".", ",") + " pts"}<small>${c.fav == null ? "tendencia" : c.fav ? "favorable" : "desfavorable"}</small></div></div>
      ${spark ? `<div class="ixx-card__sp">${spark}</div>` : ""}
      <details class="ixx-more ixx-more--card"><summary>Cálculo</summary><div>${u.esc(c.nota || "")}</div></details>
      <div class="ixx-card__act"><a class="btn btn--ghost btn--sm" href="${c.ruta}">↗ Ir al módulo de origen</a><span style="flex:1"></span>
        ${c.oficial ? `<button class="btn btn--ghost btn--sm" data-ificha="${c.oficial.id}">📋 Ficha (oficial)</button>` : `<button class="btn btn--ghost btn--sm" data-icon="${u.esc(c.key)}" title="Agregar al registro oficial con su ficha técnica">＋ Incorporar como oficial</button>`}</div>
    </article>`;
  }
  // Incorporar un conectado al registro oficial: abre la ficha prellenada con lo que YA existe (sin inventar meta)
  function incorporarConectado(key) {
    const c = conectados().find(x => x.key === key); if (!c) return;
    ficha(null, { nombre: c.nombre, tipo: c.tipo, programa: c.programa, fuenteDatos: c.fuente, sentido: c.sentido, meta: c.meta == null ? "" : c.meta, origenConectado: c.key,
      seguimientos: c.serie.filter(x => /^\d{4}-\d{2}/.test(x.periodo)).map(x => ({ periodo: x.periodo, valor: x.valor, fase: "Seguimiento" })) });
  }

  /* ---------- Gráficos compactos ---------- */
  function barrasEstado(grupos) {
    const u = ui();
    if (!grupos.length) return `<p class="dash-empty">Sin indicadores.</p>`;
    const max = Math.max.apply(null, grupos.map(g => g.total).concat([1]));
    const col = { verde: "#1f9d57", amarillo: "#e0912f", rojo: "#c62f3b", sd: "#b7c1cc" };
    return `<div class="ixx-sb">${grupos.map(g => `<div class="ixx-sb__r"><span class="ixx-sb__l" title="${u.esc(g.l)}">${u.esc(g.l)}</span>
      <span class="ixx-sb__t" style="width:${Math.max(6, g.total / max * 100)}%">${["verde", "amarillo", "rojo", "sd"].map(k => g[k] ? `<i style="flex:${g[k]};background:${col[k]}" title="${SEM[k].l}: ${g[k]}">${g[k]}</i>` : "").join("")}</span><b>${g.total}</b></div>`).join("")}</div>`;
  }
  const agrupar = (per, gran) => { const m = String(per).match(/^(\d{4})-(\d{2})/); if (!m) return per; if (gran === "anual") return m[1]; if (gran === "trimestral") return m[1] + "-T" + Math.ceil(Number(m[2]) / 3); return m[1] + "-" + m[2]; };
  function evolucionMeta(list, gran) {
    // % de indicadores en meta por período (con la META VIGENTE de cada medición)
    const pts = {};
    list.forEach(i => seriePeriodos(i).forEach(p => { if (!/^\d{4}-\d{2}/.test(p.periodo)) return;
      const k = agrupar(p.periodo, gran); const sm = semaforoDe(i, p.valor, p.metaVigente);
      if (sm === "sd") return; (pts[k] = pts[k] || {})[i.id] = sm; }));
    const keys = Object.keys(pts).sort().slice(-12);
    if (keys.length < 2) return `<p class="dash-empty">Se necesitan mediciones en al menos dos períodos para ver la evolución.</p>`;
    const vals = keys.map(k => { const v = Object.values(pts[k]); return { k, en: v.filter(x => x === "verde").length, n: v.length }; });
    return U.charts.lineChart({ labels: keys, series: [{ name: "Logro global de metas (% de indicadores en meta)", color: "#0f8f83", values: vals.map(v => Math.round(v.en / v.n * 100)) }], height: 190 })
      + `<details class="ixx-more ixx-more--in"><summary>Indicadores medidos por período</summary><div class="kpi__sub">${vals.map(v => v.k + ": " + v.en + " de " + v.n + " en meta").join(" · ")}</div></details>`;
  }

  /* ---------- Análisis y acciones (reglas, sin inventar causas) ---------- */
  function analizar(list, con) {
    const o = optUnidad();
    const conNoDup = con.filter(c => !c.oficial);
    const est = i => semaforo(i, o);
    const rojos = list.filter(i => est(i) === "rojo"), amar = list.filter(i => est(i) === "amarillo"), verdes = list.filter(i => est(i) === "verde");
    const sinMed = list.filter(i => !segValidos(i).length && currentValue(i, o) == null);
    const pend = list.filter(i => { const pi = proximaInfo(i); return pi && pi.overdue; });
    const incompletas = list.filter(i => fichaFaltantes(i).length);
    const sostenido = (i, k) => { const sp = seriePeriodos(i, o); return sp.length >= 2 && sp.slice(-2).every(p => semaforoDe(i, p.valor, p.metaVigente) === k); };
    const brecha = i => { const v = currentValue(i, o), m = Number(i.meta); if (v == null || isNaN(m)) return null; return menorMejor(i) ? d2(v - m) : d2(m - v); };
    const brechas = rojos.concat(amar).map(i => ({ i, b: brecha(i), t: tendencia(i, o) })).filter(x => x.b != null && x.b > 0).sort((a, b) => b.b - a.b);
    const conRojos = conNoDup.filter(c => c.sem === "rojo" || c.sem === "amarillo");
    const fav = list.filter(i => tendencia(i, o).fav === true).length, desf = list.filter(i => tendencia(i, o).fav === false).length;
    const acciones = [];
    brechas.filter(x => sostenido(x.i, "rojo")).slice(0, 2).forEach(x => acciones.push({ p: 1, t: `Auditoría focalizada y seguimiento del plan de mejora en «${x.i.nombre}»`, d: "Fuera de meta en las dos últimas mediciones (" + fmtV(currentValue(x.i, o), x.i) + " vs " + metaTxt(x.i) + ")." }));
    brechas.filter(x => !sostenido(x.i, "rojo")).slice(0, 2).forEach(x => acciones.push({ p: 2, t: `Retroalimentar a los equipos y revisar registros de «${x.i.nombre}»`, d: "Brecha de " + String(x.b).replace(".", ",") + " pts respecto de la meta" + (x.t.fav === true ? " (evolución favorable, aún fuera de meta)." : ".") }));
    if (conRojos.some(c => /NT 234/.test(c.programa))) acciones.push({ p: 2, t: "Revisar planes de mejora NT 234 de las unidades con alerta", d: "El Indicador Global NT 234 está bajo la meta.", r: "#/coord/m1?tab=nt234&sub=alertas" });
    if (con.some(c => c.key === "champ:activos" && c.valor != null && c.valor < 50)) acciones.push({ p: 3, t: "Activar el apoyo de la Red de Champions", d: "Menos de la mitad de los Champions tiene participación reciente.", r: "#/coord/m3?tab=champion" });
    if (pend.length) acciones.push({ p: 2, t: `Registrar ${pend.length} medición(es) pendiente(s)`, d: pend.slice(0, 3).map(i => i.nombre).join(" · ") + (pend.length > 3 ? "…" : "") });
    if (incompletas.length) acciones.push({ p: 3, t: `Completar ${incompletas.length} ficha(s) técnica(s)`, d: "Faltan antecedentes como meta, semaforización o metodología.", tab: "fichas" });
    const verdesSost = verdes.filter(i => sostenido(i, "verde"));
    if (verdesSost.length) acciones.push({ p: 4, t: "Mantener y difundir las buenas prácticas", d: verdesSost.slice(0, 3).map(i => i.nombre).join(" · ") + " se mantienen en meta." });
    acciones.sort((a, b) => a.p - b.p);
    const medidos = list.length - sinMed.length;
    const lineas = [
      ["¿Cómo estamos?", list.length ? `${verdes.length} de ${medidos} indicador(es) con medición están en meta; ${amar.length} en seguimiento y ${rojos.length} requieren intervención${sinMed.length ? `; ${sinMed.length} sin medición` : ""}.` : "Aún no hay indicadores registrados."],
      ["¿Cómo hemos evolucionado?", (fav + desf) ? `Respecto de la medición anterior, ${fav} indicador(es) evolucionan favorablemente y ${desf} desfavorablemente.` : "Aún no hay dos mediciones comparables."],
      ["¿Qué presenta brechas?", brechas.length ? brechas.slice(0, 3).map(x => `${x.i.nombre} (${String(x.b).replace(".", ",")} pts)`).join(" · ") : "Sin brechas respecto de las metas definidas."],
      ["¿Dónde intervenir?", (() => { const un = {}; list.forEach(i => { seriePeriodos(i).length && segValidos(i).filter(x => x.unidad).forEach(x => { const sm = semaforoDe(i, Number(x.valor), x.metaVigente); if (sm === "rojo") un[x.unidad] = (un[x.unidad] || 0) + 1; }); });
        const top = Object.keys(un).sort((a, b) => un[b] - un[a]).slice(0, 3); return top.length ? top.map(x => x + " (" + un[x] + ")").join(" · ") : (rojos.length ? "En los indicadores en rojo (sin desglose por unidad)." : "No hay unidades con resultados en rojo."); })()],
      ["¿Qué hacer?", acciones.length ? acciones[0].t + "." : "Mantener la medición según la periodicidad de cada ficha."]
    ];
    return { rojos, amar, verdes, sinMed, pend, incompletas, brechas, acciones, lineas, conNoDup };
  }

  /* ---------- Pestaña: Resumen ejecutivo ---------- */
  function renderResumen(box) {
    const u = ui();
    const all = S().all("indicadores"); const list = aplicarFiltros(all); const con = conectados();
    const A = analizar(list, con);
    const conAct = A.conNoDup;
    const k = (l, v, sub, kind, ic) => kpi(l, v, sub, kind, ic);
    const porProg = optsDe(list.map(i => i.programa || "Sin programa")).map(pp => { const l = list.filter(i => (i.programa || "Sin programa") === pp), g = { l: pp, total: l.length, verde: 0, amarillo: 0, rojo: 0, sd: 0 }; l.forEach(i => g[semaforo(i, optUnidad())]++); return g; });
    const porTipo = TIPOS.map(t => { const l = list.filter(i => i.tipo === t), g = { l: t, total: l.length, verde: 0, amarillo: 0, rojo: 0, sd: 0 }; l.forEach(i => g[semaforo(i, optUnidad())]++); return g; }).filter(g => g.total);
    const conG = [{ l: "Conectados (no duplicados)", total: conAct.length, verde: conAct.filter(c => c.sem === "verde").length, amarillo: conAct.filter(c => c.sem === "amarillo").length, rojo: conAct.filter(c => c.sem === "rojo").length, sd: conAct.filter(c => c.sem === "sd").length }];
    // Resultado vs meta: barra del último valor, marca de la meta y tendencia (protagonismo visual)
    const o = optUnidad();
    const medidos = list.filter(i => currentValue(i, o) != null).sort((a, b) => ({ rojo: 0, amarillo: 1, sd: 2, verde: 3 }[semaforo(a, o)] - { rojo: 0, amarillo: 1, sd: 2, verde: 3 }[semaforo(b, o)]));
    const rvm = medidos.length ? `<div class="ixx-rvm">${medidos.map(i => { const v = currentValue(i, o), m = Number(i.meta), kk = semaforo(i, o), t = tendencia(i, o);
        const esc100 = Math.max(100, v || 0, isNaN(m) ? 0 : m);
        return `<button type="button" class="ixx-rvm__r" data-idet="${i.id}"><span class="ixx-rvm__n" title="${u.esc(i.nombre)}">${u.esc(i.nombre)}</span>
          <span class="ixx-rvm__b"><i style="width:${Math.max(1, v / esc100 * 100)}%;background:${SEM[kk].c}"></i>${isNaN(m) || i.meta === "" || i.meta == null ? "" : `<em style="left:${m / esc100 * 100}%" title="Meta ${u.esc(metaTxt(i))}"></em>`}</span>
          <b style="color:${SEM[kk].c}">${fmtV(v, i)}</b><small>${u.esc(metaTxt(i).replace("Sin meta establecida", "sin meta"))}</small>
          <span class="ixx-rvm__t" style="color:${t.fav == null ? "var(--text-muted)" : t.fav ? "#1f9d57" : "#c62f3b"}">${t.d == null ? "·" : t.arrow}</span></button>`; }).join("")}</div>
      <div class="ixx-leg"><span><i style="background:#1f9d57"></i>En meta</span><span><i style="background:#e0912f"></i>Seguimiento</span><span><i style="background:#c62f3b"></i>Intervención</span><span><em></em>Meta</span><span>▲▼ tendencia</span></div>`
      : `<p class="dash-empty">Sin mediciones registradas.</p>`;
    const donut = (() => { const tot = list.length || 1, segs = [["verde", A.verdes.length], ["amarillo", A.amar.length], ["rojo", A.rojos.length], ["sd", list.length - A.verdes.length - A.amar.length - A.rojos.length]];
      let acc = 0; const R = 42, C = 2 * Math.PI * R; const col = { verde: "#1f9d57", amarillo: "#e0912f", rojo: "#c62f3b", sd: "#c9d1da" };
      const arcs = segs.filter(x => x[1]).map(([k2, n]) => { const len = n / tot * C, arc = `<circle cx="55" cy="55" r="${R}" fill="none" stroke="${col[k2]}" stroke-width="14" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-acc}" transform="rotate(-90 55 55)"><title>${SEM[k2].l}: ${n}</title></circle>`; acc += len; return arc; }).join("");
      return `<div class="ixx-donut"><svg viewBox="0 0 110 110">${arcs || `<circle cx="55" cy="55" r="${R}" fill="none" stroke="#e3e8ee" stroke-width="14"/>`}<text x="55" y="53" text-anchor="middle" font-size="22" font-weight="800" fill="var(--text,#17263d)">${list.length ? Math.round(A.verdes.length / list.length * 100) + "%" : "—"}</text><text x="55" y="70" text-anchor="middle" font-size="9" fill="var(--text-muted,#6b7a90)">en meta</text></svg>
        <div class="ixx-donut__l">${segs.map(([k2, n]) => `<span><i style="background:${col[k2]}"></i>${SEM[k2].l}<b>${n}</b></span>`).join("")}</div></div>`; })();
    const b0 = A.brechas[0];
    const ana3 = [
      ["Situación actual", list.length ? `${A.verdes.length} de ${list.length} en meta · ${A.amar.length} en seguimiento · ${A.rojos.length} en intervención.` : "Sin indicadores registrados."],
      ["Principal brecha", b0 ? `${b0.i.nombre}: ${String(b0.b).replace(".", ",")} pts de la meta${b0.t.fav === true ? " (mejorando)" : b0.t.fav === false ? " (empeorando)" : ""}.` : "Sin brechas respecto de las metas definidas."],
      ["Acción recomendada", A.acciones.length ? A.acciones[0].t + "." : "Mantener la medición según la periodicidad de cada ficha."]
    ];
    box.innerHTML = `
      ${head("📊", "Resumen ejecutivo", "Estado, brechas y acciones", "Los indicadores <b>oficiales</b> (registrados, con ficha) y los <b>conectados</b> (calculados desde otros módulos) se cuentan por separado y sin duplicar. Estado = cumplimiento de la meta de la ficha; tendencia = variación respecto de la medición anterior (se leen por separado).", `<button class="btn btn--primary btn--sm" id="ixx-inf">📄 Ver en Reportes</button>`)}
      ${filtrosHTML(["per", "prog", "guia", "unidad", "tipo", "fuente"])}
      <div class="grid grid--kpi ixx-kpis4">
        ${k("Indicadores oficiales", list.length, conAct.length + " conectados aparte", "info", "📏")}
        ${k("En meta", A.verdes.length, list.length ? Math.round(A.verdes.length / list.length * 100) + "% del total" : "—", "ok", "🟢")}
        ${k("En seguimiento", A.amar.length, "Cerca de la meta", "warn", "🟡")}
        ${k("Requieren intervención", A.rojos.length, "Fuera del margen", "danger", "🔴")}
      </div>
      <details class="ixx-more"><summary>Más indicadores del resumen <span>${conAct.length} conectados · ${A.sinMed.length} sin medición · ${A.pend.length} pendientes · ${A.incompletas.length} fichas incompletas</span></summary>
        <div class="grid grid--kpi ixx-kpis4">
          ${k("Conectados", conAct.length, "Desde otros módulos", "info", "📡")}
          ${k("Sin medición", A.sinMed.length, "Sin datos", "info", "⚪")}
          ${k("Mediciones pendientes", A.pend.length, "Según periodicidad", A.pend.length ? "danger" : "ok", "⏰")}
          ${k("Fichas incompletas", A.incompletas.length, "Antecedentes pendientes", A.incompletas.length ? "warn" : "ok", "📋")}
        </div></details>
      <div class="ixx-dash">
        <div class="ixx-dash__side">
        <div class="dash-card ixx-dash__main"><div class="dash-card__h"><h4>🎯 Resultado vs meta</h4><span>Último período · toca para ver el historial</span></div>${rvm}</div>
        <div class="dash-card ixx-evo"><div class="dash-card__h"><h4 title="De los indicadores oficiales medidos en cada período, qué porcentaje cumplió su meta (con la meta vigente en ese momento).">📈 Logro global de metas <small class="ixx-h4sub">% de indicadores oficiales que cumplieron su meta en cada período</small></h4>
          <span><select class="select ixx-gran" id="ixx-gran">${["mensual", "trimestral", "anual"].map(g => `<option value="${g}"${_gran === g ? " selected" : ""}>${g[0].toUpperCase() + g.slice(1)}</option>`).join("")}</select></span></div>${evolucionMeta(list, _gran)}</div>
        </div>
        <div class="ixx-dash__side">
          <div class="dash-card"><div class="dash-card__h"><h4>🧭 Análisis</h4></div><div class="ixx-ana3">${ana3.map(([q, t], n) => `<div><span class="ixx-ana3__n">${n + 1}</span><div><b>${q}</b><p>${u.esc(t)}</p></div></div>`).join("")}</div>
            ${A.acciones.length > 1 ? `<details class="ixx-more ixx-more--in"><summary>Ver todas las acciones (${A.acciones.length})</summary><ol class="ixx-acc">${A.acciones.map(a => `<li><b>${u.esc(a.t)}</b><span>${u.esc(a.d)}</span>${a.r ? `<a href="${a.r}">↗ ir</a>` : a.tab ? `<a href="#/coord/indicadores?tab=${a.tab}">↗ ir</a>` : ""}</li>`).join("")}</ol></details>` : ""}</div>
          <div class="dash-card"><div class="dash-card__h"><h4>🟢 Estado general</h4></div>${donut}</div>
          <div class="dash-card"><div class="dash-card__h"><h4>🏷️ Estado por programa</h4></div>${barrasEstado(porProg.concat(conAct.length ? conG : []))}
            <details class="ixx-more ixx-more--in"><summary>Por tipo de indicador</summary>${barrasEstado(porTipo)}</details></div>
        </div>
      </div>`;
    bindFiltros(box); bindIndActions(box);
    const g = box.querySelector("#ixx-gran"); if (g) g.onchange = () => { _gran = g.value; renderTab(); };
    box.querySelector("#ixx-inf").onclick = () => { location.hash = "#/coord/reportes?rep=indicadores"; };
  }

  /* ---------- Pestaña: Indicadores registrados ---------- */
  function renderRegistrados(box) {
    const u = ui();
    const list = aplicarFiltros(ordenados(S().all("indicadores")));
    const o = optUnidad();
    const semRank = { rojo: 0, amarillo: 1, sd: 2, verde: 3 };
    const worst = (a, b) => (semRank[semaforo(a, o)] - semRank[semaforo(b, o)]) || String(a.nombre || "").localeCompare(String(b.nombre || ""));
    const prio = list.filter(i => ["rojo", "amarillo"].includes(semaforo(i, o))).sort(worst);
    const grupos = optsDe(list.map(i => i.programa || "Sin programa"));
    box.innerHTML = `
      ${head("📏", "Indicadores registrados", "Oficiales, con ficha técnica", "Cada tarjeta muestra el último resultado por período, la meta de su ficha, el estado y la variación respecto de la medición anterior. <b>Estado (meta) y tendencia se leen por separado:</b> un indicador puede mejorar y seguir fuera de la meta.")}
      ${filtrosHTML(["per", "prog", "guia", "unidad", "tipo", "estado", "fuente"])}
      <div class="ixx-bar"><div class="agx-views"><button type="button" class="agx-vb${_vista === "tarjetas" ? " is-on" : ""}" data-vis="tarjetas">▦ Tarjetas</button><button type="button" class="agx-vb${_vista === "tabla" ? " is-on" : ""}" data-vis="tabla">☰ Tabla</button></div>
        <span class="kpi__sub">${list.length} indicador(es)</span><span style="flex:1"></span>
        <button class="btn btn--ghost btn--sm" id="ixx-inf">📄 Ver en Reportes</button><button class="btn btn--primary btn--sm" id="ind-new">+ Nuevo indicador</button></div>
      ${prio.length ? `<div class="ind-prio"><span class="ind-prio__t">⚠️ Dónde intervenir</span>${prio.map(i => `<span class="ind-prio__chip" data-idet="${i.id}" style="--pc:${SEM[semaforo(i, o)].c}">${u.esc(i.nombre)} <b>${fmtV(currentValue(i, o), i)}</b></span>`).join("")}</div>` : ""}
      ${!list.length ? u.empty("No hay indicadores con estos filtros.", "Crea uno o revisa las recomendaciones de EVI.", "📏")
        : _vista === "tabla" ? indTabla(list.slice().sort(worst))
        : `<div class="ixx-legprog">${grupos.map(gp => `<span>${chipProg(gp === "Sin programa" ? "" : gp)} ${list.filter(i => (i.programa || "Sin programa") === gp).length}</span>`).join("")}</div>
          <div class="ixx-grid">${list.slice().sort((a, b) => String(a.programa || "~").localeCompare(String(b.programa || "~")) || worst(a, b)).map(indCard).join("")}</div>`}`;
    bindFiltros(box); bindIndActions(box);
    box.querySelectorAll("[data-vis]").forEach(b => b.onclick = () => { _vista = b.dataset.vis; renderTab(); });
    box.querySelector("#ind-new").onclick = () => ficha(null);
    box.querySelector("#ixx-inf").onclick = () => { location.hash = "#/coord/reportes?rep=indicadores"; };
  }

  /* ---------- Pestañas conectadas ---------- */
  function seccionConectada(box, cfg) {
    const u = ui(); const con = conectados().filter(cfg.filtro);
    const ofi = aplicarFiltros(ordenados(S().all("indicadores"))).filter(cfg.filtroOficial);
    const fecha = con.map(c => c.fecha).filter(Boolean).sort().pop();
    box.innerHTML = `
      ${head(cfg.ico, cfg.titulo, cfg.sub, cfg.intro, `<a class="ixx-origen" href="${cfg.ruta}" title="Ir al módulo de origen">📡 ${u.esc(cfg.fuente)}${fecha ? " · " + fmtFecha(fecha) : ""} ↗</a>`)}
      ${con.length ? (con.length <= 2 && cfg.porUnidad
          ? `<div class="ixx-side2"><div class="ixx-side2__c">${con.map(conCard).join("")}</div>${porUnidadHTML(cfg.porUnidad())}</div>`
          : `<div class="ixx-grid ixx-grid--con">${con.map(conCard).join("")}</div>${cfg.porUnidad ? porUnidadHTML(cfg.porUnidad()) : ""}`) : `<p class="dash-empty">Aún no hay datos en el módulo de origen.</p>`}
      <div class="ixx-h ixx-h--sub"><h4>📏 Indicadores oficiales de esta línea</h4><span>${ofi.length}</span></div>
      ${filtrosHTML(["per", "unidad", "tipo", "estado"])}
      ${ofi.length ? `<div class="ixx-grid">${ofi.map(indCard).join("")}</div>` : `<p class="dash-empty">No hay indicadores oficiales en esta línea con los filtros elegidos.</p>`}`;
    bindFiltros(box); bindIndActions(box);
  }
  // Detalle por unidad (último período de cada unidad, con variación)
  function porUnidadHTML(d) {
    const u = ui(); if (!d || !d.rows.length) return "";
    return `<div class="dash-card ixx-pu"><div class="dash-card__h"><h4>🏥 ${u.esc(d.titulo)}</h4><span>${u.esc(d.sub || "Último período de cada unidad")}</span></div>
      <div class="table-wrap"><table class="tbl tbl--compact ixx-tbl"><thead><tr><th>${u.esc(d.col || "Unidad")}</th><th class="c">Resultado</th><th class="c">Período</th><th class="c">Estado</th><th class="c">Variación</th></tr></thead><tbody>
      ${d.rows.sort((a, b) => (a.v == null) - (b.v == null) || (d.menor ? b.v - a.v : a.v - b.v)).map(r => { const k = r.v == null ? "sd" : semaforoDe({ sentido: d.menor ? "Menor es mejor" : "Mayor es mejor", meta: d.meta == null ? "" : d.meta }, r.v);
        const fav = r.dv == null || r.dv === 0 ? null : (d.menor ? r.dv < 0 : r.dv > 0);
        return `<tr><td class="l"><b>${u.esc(r.l)}</b></td><td class="c"><b class="ixx-res" style="color:${SEM[k].c}">${r.v == null ? "—" : String(r.v).replace(".", ",") + "%"}</b></td><td class="c">${u.esc(r.p || "")}</td><td class="c">${semBadge(k)}</td>
          <td class="c" style="color:${fav == null ? "inherit" : fav ? "#1f9d57" : "#c62f3b"}">${r.dv == null ? "—" : (r.dv > 0 ? "+" : "") + String(r.dv).replace(".", ",") + " pts"}</td></tr>`; }).join("")}
      </tbody></table></div>${d.meta == null ? `<p class="kpi__sub" style="margin:.3rem 0 0">Sin meta en el módulo de origen (estado en gris).</p>` : ""}</div>`;
  }
  const ultimos2 = pts => { pts.sort((a, b) => String(a.p).localeCompare(String(b.p))); const l = pts[pts.length - 1], p0 = pts[pts.length - 2]; return { v: l ? l.v : null, p: l ? l.p : "", dv: l && p0 ? d2(l.v - p0.v) : null }; };
  function renderRnao(box) {
    seccionConectada(box, { ico: "🧭", titulo: "Indicadores RNAO / BPSO", sub: "Guías de buenas prácticas: cumplimiento por guía y unidad",
      intro: "Cumplimiento global de las evaluaciones RNAO/BPSO por guía (promedio de unidades del período) y los indicadores oficiales NQUIRE de cada guía.",
      fuente: "Programa RNAO / BPSO", ruta: "#/coord/m3?tab=evaluaciones", filtro: c => c.programa === "RNAO / BPSO", filtroOficial: i => /rnao|bpso/i.test(i.programa || ""),
      porUnidad: () => { const CSx = U.coordStats || {}; const g = {}; S().all("evaluacionesRNAO").forEach(e => { const v = CSx.globalCumplimiento ? CSx.globalCumplimiento(e) : null; if (v == null) return; const k = (e.guia || "—") + " · " + (e.unidad || "—"); (g[k] = g[k] || []).push({ p: e.periodo || String(e.fecha || "").slice(0, 7), v }); });
        return { titulo: "Cumplimiento por guía y unidad", col: "Guía · unidad", meta: CSx.metaInstitucional ? CSx.metaInstitucional() : null, rows: Object.keys(g).map(k => Object.assign({ l: k }, ultimos2(g[k]))) }; } });
  }
  function renderNT(box) {
    seccionConectada(box, { ico: "🛡️", titulo: "Indicadores NT 234", sub: "Prevención de LPP · Norma Técnica 234",
      intro: "Indicador Global NT 234 (2 medidas de prevención ejecutadas) desde el seguimiento por unidad. La auditoría de 8 medidas y los planes de mejora se gestionan en su módulo.",
      fuente: "Norma Técnica 234", ruta: "#/coord/m1?tab=nt234&sub=seguimiento", filtro: c => /NT 234/.test(c.programa), filtroOficial: i => /nt\s*234/i.test(i.programa || ""),
      porUnidad: () => { const NT = U.ntUtil || {}; const g = {}; S().all("nt234").forEach(m => { const v = NT.globalNT ? NT.globalNT(m) : null; if (v == null) return; (g[m.unidad || "—"] = g[m.unidad || "—"] || []).push({ p: m.periodo, v }); });
        return { titulo: "Indicador Global NT 234 por unidad", meta: NT.meta234 ? NT.meta234() : null, rows: Object.keys(g).map(k => Object.assign({ l: k }, ultimos2(g[k]))) }; } });
  }
  function renderEpiTab(box) {
    seccionConectada(box, { ico: "🩹", titulo: "Epidemiología LPP", sub: "Incidencia, prevalencia y pacientes libres de LPP intrahospitalaria",
      intro: "Resultados mensuales institucionales calculados desde los conteos de pacientes (sin acumular pacientes entre meses). Las metas son las definidas en el módulo de Epidemiología.",
      fuente: "Epidemiología LPP", ruta: "#/coord/m1?tab=nt234&sub=epi", filtro: c => c.programa === "Epidemiología LPP", filtroOficial: i => /epidemiolog/i.test(i.programa || ""),
      porUnidad: () => { const NT = U.ntUtil || {}; const recs = S().all("epiLPP"); const uns = optsDe(recs.map(r => r.unidad));
        const def = (NT.EPI_IND || []).find(x => x.k === "inc");
        return { titulo: "Incidencia intrahospitalaria por unidad", menor: true, meta: def && NT.epiMeta ? NT.epiMeta(def) : null,
          rows: uns.map(un => { const pts = optsDe(recs.filter(r => r.unidad === un).map(r => r.periodo)).map(p => { const m = NT.epiMes ? NT.epiMes(recs, p, r => r.unidad === un) : null; return m && m.inc != null ? { p, v: d2(m.inc) } : null; }).filter(Boolean); return Object.assign({ l: un }, ultimos2(pts)); }) }; } });
  }
  function renderCapacidad(box) {
    box.innerHTML = `${head("🧮", "Capacidad Operativa UBPC", "Gestión institucional · recurso humano", "Va aparte de los indicadores clínicos porque mide la <b>carga de trabajo de la Unidad</b>, no un resultado asistencial. Despliega «Ver evolución, cálculo, evidencia y recomendación» para el análisis completo.")}
      <div class="ixx-cap">${fichaCapacidadOperativa()}</div>`;
    renderICO();
  }

  /* ---------- Pestaña: Fichas técnicas (matriz consolidada) ---------- */
  function renderFichas(box) {
    const u = ui(); const list = aplicarFiltros(ordenados(S().all("indicadores")));
    const inc = list.filter(i => fichaFaltantes(i).length).length;
    box.innerHTML = `
      ${head("📋", "Fichas técnicas", "Matriz consolidada", "Cada indicador registrado <b>es</b> su ficha técnica: al crear o editar un indicador se actualiza aquí. Los cambios de fórmula, meta o semaforización generan una versión nueva y las mediciones históricas conservan la meta vigente al medir.")}
      ${filtrosHTML(["prog", "guia", "tipo"])}
      <div class="ixx-bar"><span class="kpi__sub">${list.length} ficha(s) · <b style="color:${inc ? "#c86a1f" : "#1f9d57"}">${inc} incompleta(s)</b></span><span style="flex:1"></span>
        <button class="btn btn--ghost btn--sm" id="fx-csv">⬇️ Exportar matriz (CSV)</button><button class="btn btn--ghost btn--sm" id="fx-print">🖨️ Imprimir todas</button><button class="btn btn--primary btn--sm" id="mtx-new">+ Nuevo indicador</button></div>
      ${list.length ? `<div class="table-wrap"><table class="tbl tbl--compact ixx-tbl"><thead><tr><th>Indicador</th><th class="c">Tipo</th><th class="c">Programa</th><th class="c">Meta</th><th class="c">Periodicidad</th><th class="c">Versión</th><th class="c">Completitud</th><th class="c">Acciones</th></tr></thead><tbody>
        ${list.map(i => { const falt = fichaFaltantes(i), c = fichaCompletitud(i);
          return `<tr><td class="l"><b>${u.esc(i.nombre)}</b>${falt.length ? `<details class="ixx-more ixx-more--row"><summary>${falt.length} antecedente(s) pendiente(s)</summary><div>${u.esc(falt.join(", "))}</div></details>` : ""}</td>
            <td class="c">${chipTipo(i.tipo)}</td><td class="c">${chipProg(i.programa)}</td>
            <td class="c">${u.esc(metaTxt(i))}</td><td class="c">${u.esc(i.periodicidad || "—")}</td><td class="c">v${i.fichaVersion || 1}</td>
            <td class="c"><div class="ixx-cbar"><i style="width:${c}%;background:${c === 100 ? "#1f9d57" : c >= 70 ? "#e0912f" : "#c62f3b"}"></i></div><small>${c}%</small></td>
            <td class="c"><div class="btn-row" style="justify-content:center;flex-wrap:nowrap"><button class="btn btn--ghost btn--sm" data-ificha="${i.id}">📋 Ver</button><button class="btn-icon" data-ied="${i.id}" title="Editar">✏️</button><button class="btn-icon" data-fprint="${i.id}" title="Imprimir / PDF">🖨️</button><button class="btn-icon" data-mtxver="${i.id}" title="Versiones">🕘</button></div></td></tr>`; }).join("")}
        </tbody></table></div>` : u.empty("Aún no hay fichas técnicas.", "Crea un indicador para generar su ficha.", "🗂️")}`;
    bindFiltros(box); bindIndActions(box);
    box.querySelector("#mtx-new").onclick = () => ficha(null);
    box.querySelector("#fx-csv").onclick = () => exportarMatriz(list);
    box.querySelector("#fx-print").onclick = () => imprimirFichas(list);
    box.querySelectorAll("[data-fprint]").forEach(b => b.onclick = () => imprimirFichas([S().get("indicadores", b.dataset.fprint)]));
    box.querySelectorAll("[data-mtxver]").forEach(b => b.onclick = () => verVersiones(S().get("indicadores", b.dataset.mtxver)));
  }
  function exportarMatriz(list) {
    const rows = list.map(i => { const o = {}; FICHA_DEF.forEach(([k, l]) => o[l] = fichaValor(i, k) || ""); o["Versión"] = i.fichaVersion || 1; o["Completitud (%)"] = fichaCompletitud(i); o["Pendiente"] = fichaFaltantes(i).join("; "); return o; });
    ui().exportCSV("fichas-tecnicas-indicadores-ubpc", rows, FICHA_DEF.map(x => x[1]).concat(["Versión", "Completitud (%)", "Pendiente"]));
  }
  function fichaHTMLPrint(i) {
    const u = ui();
    return `<section class="fp"><div class="fp-h"><div class="fp-eb">Ficha técnica de indicador · UBPC HUAP</div><h2>${u.esc(i.nombre || "")}</h2>
      <div class="fp-m">Versión ${i.fichaVersion || 1} · Completitud ${fichaCompletitud(i)}% · Emitida ${u.fechaCL(new Date())}</div></div>
      <table class="fp-t">${FICHA_DEF.map(([k, l]) => { const v = fichaValor(i, k); return `<tr><th>${l}</th><td>${v ? (k === "metodologia" ? `<ol>${String(v).split(/\r?\n/).filter(x => x.trim()).map(x => `<li>${u.esc(x)}</li>`).join("")}</ol>` : u.esc(v)) : `<span class="fp-p">Pendiente</span>`}</td></tr>`; }).join("")}</table></section>`;
  }
  function imprimirFichas(list) {
    const u = ui(); const w = window.open("", "_blank");
    if (!w) { u.toast("Permite las ventanas emergentes para imprimir", "danger"); return; }
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Fichas técnicas · Indicadores UBPC</title><style>
      @page{size:A4;margin:0} *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact} body{margin:0;padding:0 14mm;font-family:Arial,system-ui,sans-serif;color:#22303a;font-size:11px}
      .fp{break-after:page;page-break-after:always} .fp:last-child{break-after:auto}
      .fp-h{border-bottom:3px solid #0f8f83;padding-bottom:6px;margin-bottom:8px} .fp-eb{font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:#0f8f83;font-weight:800}
      h2{margin:3px 0;font-size:16px;color:#0d5044} .fp-m{color:#5a6b84;font-size:10px}
      .fp-t{width:100%;border-collapse:collapse} .fp-t th{width:30%;text-align:left;background:#eef6f4;padding:5px 7px;border:1px solid #d6e6e1;vertical-align:top}
      .fp-t td{padding:5px 7px;border:1px solid #d6e6e1;vertical-align:top} .fp-t ol{margin:0;padding-left:16px} .fp-p{color:#c86a1f;font-style:italic}
    </style></head><body>${u.printPaged(list.map(fichaHTMLPrint).join(""))}</body></html>`);
    w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 400);
  }
  // Ficha técnica (consulta) desde cualquier indicador
  function fichaView(ind) {
    const u = ui(); if (!ind) return;
    const falt = fichaFaltantes(ind), comp = fichaCompletitud(ind);
    u.modal({
      title: "Ficha técnica · " + (ind.nombre || ""), wide: true,
      body: `<div class="ixx-fv-top">${chipTipo(ind.tipo)}${chipProg(ind.programa)}<span class="kpi__sub">Versión ${ind.fichaVersion || 1}</span>
          <span class="ixx-fv-comp" style="--cc:${comp === 100 ? "#1f9d57" : comp >= 70 ? "#e0912f" : "#c62f3b"}">${comp}% completa</span></div>
        ${falt.length ? `<div class="ixx-alert">📋 Antecedentes pendientes: ${u.esc(falt.join(", "))}. Complétalos con «Editar ficha»; el portal no los rellena por ti.</div>` : ""}
        <table class="ixx-fv">${FICHA_DEF.map(([k, l]) => { const v = fichaValor(ind, k); return `<tr><th>${l}</th><td>${v ? (k === "metodologia" ? `<ol class="mtx-crit">${String(v).split(/\r?\n/).filter(x => x.trim()).map(x => `<li>${u.esc(x)}</li>`).join("")}</ol>` : u.esc(v)) : `<span class="ixx-pend">Pendiente</span>`}</td></tr>`; }).join("")}</table>`,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button><button class="btn btn--ghost" id="fv-ver">🕘 Versiones</button><button class="btn btn--ghost" id="fv-print">🖨️ Imprimir / PDF</button><button class="btn btn--ghost" id="fv-csv">⬇️ Descargar</button><button class="btn btn--primary" id="fv-ed">✏️ Editar ficha</button>`,
      onMount(m) {
        m.querySelector("#fv-ed").onclick = () => { u.closeModal(); ficha(ind); };
        m.querySelector("#fv-print").onclick = () => imprimirFichas([ind]);
        m.querySelector("#fv-csv").onclick = () => exportarMatriz([ind]);
        m.querySelector("#fv-ver").onclick = () => { u.closeModal(); verVersiones(ind); };
      }
    });
  }

  /* ---------- Pestaña: Recomendaciones de EVI ---------- */
  function renderEviTab(box) {
    const u = ui(); const all = S().all("indicadores"); const con = conectados(); const A = analizar(all, con);
    const existentes = new Set(all.map(i => normNombre(i.nombre)));
    // Sin duplicar: las sugerencias que ya cubre un indicador conectado se ofrecen solo como conectadas.
    const cubre = { "RNAO": con.some(c => c.programa === "RNAO / BPSO"), "NT 234": con.some(c => /NT 234/.test(c.programa)), "Gestión Documental": con.some(c => c.programa === "Gestión documental"), "Capacitaciones": con.some(c => c.key === "cap:cobertura") };
    const sugeridos = recomendaciones().filter(r => !existentes.has(normNombre(r.nombre)) && !cubre[r.fuente]);
    const conSug = con.filter(c => !c.oficial);
    box.innerHTML = `
      ${head("💡", "Recomendaciones de EVI", "Apoyo a la gestión · no oficiales", "EVI revisa los datos del portal y sugiere indicadores y acciones. Ninguna sugerencia se convierte en indicador oficial ni fija metas sin tu aprobación: «Revisar y aceptar» abre la ficha para que la completes.", `<img class="ixx-evi-mini" src="assets/img/evi-agenda.webp" alt="EVI">`)}
      <div class="dash-grid">
        <div class="dash-card" style="grid-column:span 2"><div class="dash-card__h"><h4>➕ Indicadores sugeridos</h4><span>Desde los datos de otros módulos</span></div>
          ${sugeridos.length || conSug.length ? `<div class="ixx-sug">${sugeridos.map((r, i) => `<div class="ixx-sug__r">${chipTipo(r.tipo)}<span>${u.esc(r.nombre)}<small>Fuente: ${u.esc(r.fuente)}</small></span><button class="btn btn--ghost btn--sm" data-rec="${i}">Revisar y aceptar</button></div>`).join("")}
            ${conSug.map(c => `<div class="ixx-sug__r">${chipTipo(c.tipo)}<span>${u.esc(c.nombre)}<small>Conectado · ${u.esc(c.fuente)}</small></span><button class="btn btn--ghost btn--sm" data-icon="${u.esc(c.key)}">Revisar y aceptar</button></div>`).join("")}</div>` : `<p class="dash-empty">Sin sugerencias nuevas: los datos disponibles ya están cubiertos.</p>`}</div>
        <div class="dash-card" style="grid-column:span 2"><div class="dash-card__h"><h4>✅ Acciones de mejora recomendadas</h4><span>Según resultados disponibles</span></div>
          ${A.acciones.length ? `<ol class="ixx-acc">${A.acciones.map(a => `<li><b>${u.esc(a.t)}</b><span>${u.esc(a.d)}</span></li>`).join("")}</ol>` : `<p class="dash-empty">Sin acciones con los datos actuales.</p>`}</div>
        <div class="dash-card" style="grid-column:span 2"><div class="dash-card__h"><h4>📉 Brechas identificadas</h4><span>${A.brechas.length} indicador(es)</span></div>
          ${A.brechas.length ? `<div class="ixx-list">${A.brechas.map(x => `<button type="button" class="ixx-li" data-idet="${x.i.id}">${semBadge(semaforo(x.i))}<span>${u.esc(x.i.nombre)}</span><b>${String(x.b).replace(".", ",")} pts</b></button>`).join("")}</div>` : `<p class="dash-empty">Sin brechas respecto de las metas definidas.</p>`}</div>
        <div class="dash-card"><div class="dash-card__h"><h4>⏰ Mediciones pendientes</h4><span>${A.pend.length}</span></div>
          ${A.pend.length ? `<div class="ixx-list">${A.pend.map(i => `<button type="button" class="ixx-li" data-iseg="${i.id}"><span>${u.esc(i.nombre)}</span><b>${u.esc(proximaInfo(i).label)}</b></button>`).join("")}</div>` : `<p class="dash-empty">Al día.</p>`}</div>
        <div class="dash-card"><div class="dash-card__h"><h4>📋 Fichas incompletas</h4><span>${A.incompletas.length}</span></div>
          ${A.incompletas.length ? `<div class="ixx-list">${A.incompletas.map(i => `<button type="button" class="ixx-li" data-ificha="${i.id}"><span>${u.esc(i.nombre)}</span><b>${fichaCompletitud(i)}%</b></button>`).join("")}</div>` : `<p class="dash-empty">Todas completas.</p>`}</div>
      </div>`;
    bindIndActions(box);
    box.querySelectorAll("[data-rec]").forEach(b => b.onclick = () => ficha(null, sugeridos[Number(b.dataset.rec)].prefill));
  }

  /* ---------- Informe configurable ---------- */
  function informeModal() {
    const u = ui(); const all = ordenados(S().all("indicadores"));
    u.modal({
      title: "Generar informe de indicadores", wide: true,
      body: `<p class="card__hint">Elige qué incluir. El informe usa solo los datos registrados en el portal.</p>
        <div class="form-grid">
          <div class="field"><label>Período evaluado (hasta)</label><select class="select" id="if-per"><option value="">Último disponible</option>${periodosTodos().map(p => `<option>${u.esc(p)}</option>`).join("")}</select></div>
          <div class="field"><label>Programa o línea</label><select class="select" id="if-prog"><option value="">Todos</option>${optsDe(all.map(i => i.programa || "Sin programa")).map(p => `<option>${u.esc(p)}</option>`).join("")}</select></div>
          <div class="field"><label>Unidad clínica</label><select class="select" id="if-un"><option value="">Institucional</option>${optsDe([].concat(...all.map(i => segValidos(i).map(x => x.unidad).filter(Boolean)))).map(p => `<option>${u.esc(p)}</option>`).join("")}</select></div>
          <div class="field"><label>Secciones</label><div class="ixx-chks">${[["res", "Resultados y tendencias", 1], ["bre", "Principales brechas", 1], ["acc", "Acciones de mejora", 1], ["con", "Indicadores conectados", 1], ["fic", "Fichas técnicas", 0]].map(([k, l, on]) => `<label><input type="checkbox" data-sec="${k}"${on ? " checked" : ""}> ${l}</label>`).join("")}</div></div>
        </div>
        <div class="field" style="margin-top:.6rem"><label>Indicadores <button type="button" class="btn btn--ghost btn--sm" id="if-all">Todos / ninguno</button></label>
          <div class="ixx-chks ixx-chks--list">${all.map(i => `<label><input type="checkbox" data-ii="${i.id}" checked> ${u.esc(i.nombre)}</label>`).join("")}</div></div>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--ghost" id="if-old">Informe clásico</button><button class="btn btn--primary" id="if-go">🖨️ Generar</button>`,
      onMount(m) {
        m.querySelector("#if-all").onclick = () => { const cbs = [...m.querySelectorAll("[data-ii]")]; const on = !cbs.every(c => c.checked); cbs.forEach(c => c.checked = on); };
        m.querySelector("#if-old").onclick = () => { u.closeModal(); U.router.go("#/coord/reportes?rep=indicadores"); };
        m.querySelector("#if-go").onclick = () => {
          const per = m.querySelector("#if-per").value, prog = m.querySelector("#if-prog").value, un = m.querySelector("#if-un").value;
          const sec = {}; m.querySelectorAll("[data-sec]").forEach(c => sec[c.dataset.sec] = c.checked);
          const ids = new Set([...m.querySelectorAll("[data-ii]")].filter(c => c.checked).map(c => c.dataset.ii));
          const list = all.filter(i => ids.has(i.id) && (!prog || (i.programa || "Sin programa") === prog));
          imprimirInforme(list, { per, prog, un, sec });
        };
      }
    });
  }
  function imprimirInforme(list, cfg) {
    const u = ui(); const o = (cfg.per || cfg.un) ? { hasta: cfg.per, unidad: cfg.un } : undefined;
    const saveF = Object.assign({}, F); F.per = cfg.per || ""; F.unidad = cfg.un || "";
    const A = analizar(list, conectados()); Object.assign(F, saveF);
    const w = window.open("", "_blank"); if (!w) { u.toast("Permite las ventanas emergentes para imprimir", "danger"); return; }
    const me = U.auth.current();
    const filas = list.map(i => { const k = semaforo(i, o), t = tendencia(i, o);
      return `<tr><td><b>${u.esc(i.nombre)}</b><br><small>${u.esc(i.tipo || "")} · ${u.esc(i.programa || "Sin programa")}</small></td><td class="c">${fmtV(currentValue(i, o), i)}</td><td class="c">${u.esc(perLabel(i, ultimoPeriodo(i, o)) || "—")}</td><td class="c">${u.esc(metaTxt(i))}</td>
        <td class="c"><span class="b b-${k}">${SEM[k].l}</span></td><td class="c">${t.d == null ? "—" : u.esc(t.txt) + (t.fav == null ? "" : t.fav ? " ▲" : " ▼")}</td></tr>`; }).join("");
    const con = conectados().filter(c => !c.oficial);
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Informe de indicadores · UBPC</title><style>
      @page{size:A4;margin:0} *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact} body{margin:0;padding:0 14mm;font-family:Arial,system-ui,sans-serif;color:#22303a;font-size:11px}
      h1{font-size:18px;color:#0d5044;margin:0} h2{font-size:13px;color:#0f8f83;border-bottom:2px solid #cfe8e1;padding-bottom:3px;margin:14px 0 6px}
      .eb{font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:#0f8f83;font-weight:800} .m{color:#5a6b84;font-size:10px;margin-top:2px}
      table{width:100%;border-collapse:collapse} th{background:#0f8f83;color:#fff;padding:5px;font-size:10px;text-align:left} td{padding:4px 5px;border-bottom:1px solid #e2e9f0;vertical-align:top} .c{text-align:center;white-space:nowrap}
      .b{font-weight:800;font-size:9.5px;padding:1px 7px;border-radius:999px} .b-verde{background:#dcf2e4;color:#1f7d48} .b-amarillo{background:#fbeed6;color:#a5620f} .b-rojo{background:#fbe1e5;color:#b02a3a} .b-sd{background:#eceff3;color:#5a6b84}
      .ana div{margin:3px 0} ol{margin:0;padding-left:16px} li{margin:3px 0} .k{display:flex;gap:8px;margin:8px 0} .k div{flex:1;border:1px solid #d6e6e1;border-radius:8px;padding:6px;text-align:center} .k b{display:block;font-size:16px}
      .fp{break-before:page} .fp-t{width:100%;border-collapse:collapse} .fp-t th{width:30%;background:#eef6f4;color:#22303a;border:1px solid #d6e6e1} .fp-t td{border:1px solid #d6e6e1} .fp-p{color:#c86a1f;font-style:italic} .fp-eb{font-size:9px;color:#0f8f83;font-weight:800;text-transform:uppercase} .fp h2{border:0}
      .firm{display:flex;gap:40px;margin-top:30px} .firm div{flex:1;text-align:center;border-top:1px solid #22303a;padding-top:4px;font-size:10px}
    </style></head><body>${u.printPaged(`
      <div class="eb">Unidad de Buenas Prácticas Clínicas · HUAP</div><h1>Informe de indicadores UBPC</h1>
      <div class="m">Período: <b>${u.esc(cfg.per || "último disponible")}</b> · Programa: <b>${u.esc(cfg.prog || "Todos")}</b> · Unidad: <b>${u.esc(cfg.un || "Institucional")}</b> · Emitido ${u.fechaCL(new Date())}</div>
      <div class="k"><div><b>${list.length}</b>Indicadores</div><div><b style="color:#1f7d48">${A.verdes.length}</b>En meta</div><div><b style="color:#a5620f">${A.amar.length}</b>En seguimiento</div><div><b style="color:#b02a3a">${A.rojos.length}</b>Intervención</div><div><b>${A.sinMed.length}</b>Sin medición</div></div>
      <h2>Análisis</h2><div class="ana">${A.lineas.map(([q, t]) => `<div><b>${q}</b> ${u.esc(t)}</div>`).join("")}</div>
      ${cfg.sec.res ? `<h2>Resultados y tendencias</h2><table><thead><tr><th>Indicador</th><th>Resultado</th><th>Período</th><th>Meta</th><th>Estado</th><th>Variación</th></tr></thead><tbody>${filas}</tbody></table>` : ""}
      ${cfg.sec.bre ? `<h2>Principales brechas</h2>${A.brechas.length ? `<ol>${A.brechas.slice(0, 8).map(x => `<li><b>${u.esc(x.i.nombre)}</b>: ${String(x.b).replace(".", ",")} pts respecto de la meta (${u.esc(metaTxt(x.i))}).</li>`).join("")}</ol>` : "<p>Sin brechas respecto de las metas definidas.</p>"}` : ""}
      ${cfg.sec.acc ? `<h2>Acciones de mejora</h2>${A.acciones.length ? `<ol>${A.acciones.map(a => `<li><b>${u.esc(a.t)}.</b> ${u.esc(a.d)}</li>`).join("")}</ol>` : "<p>Sin acciones prioritarias con los datos actuales.</p>"}` : ""}
      ${cfg.sec.con && con.length ? `<h2>Indicadores conectados (desde otros módulos)</h2><table><thead><tr><th>Indicador</th><th>Resultado</th><th>Período</th><th>Meta</th><th>Fuente · actualización</th></tr></thead><tbody>${con.map(c => `<tr><td>${u.esc(c.nombre)}</td><td class="c">${c.valor == null ? "—" : String(c.valor).replace(".", ",") + "%"}</td><td class="c">${u.esc(c.periodo || "")}</td><td class="c">${c.meta == null ? "Sin meta" : c.meta + "%"}</td><td>${u.esc(c.fuente)} · ${fmtFecha(c.fecha)}</td></tr>`).join("")}</tbody></table>` : ""}
      <div class="firm"><div>${u.esc(me ? me.nombre : "Coordinador/a UBPC")}<br>Coordinador/a UBPC</div><div>Subdirección de Gestión del Cuidado</div></div>
      ${cfg.sec.fic ? list.map(i => `<div class="fp">${fichaHTMLPrint(i)}</div>`).join("") : ""}`)}
    </body></html>`);
    w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 400);
  }

  /* ---------- Estándar de cumplimiento legible ---------- */
  function estandarTxt(ind) {
    if (ind.meta == null || ind.meta === "") return "—";
    return (menorMejor(ind) ? "≤ " : "≥ ") + ind.meta + "%";
  }

  /* ---------- Próxima medición según periodicidad ---------- */
  const PERIOD_MESES = { "Mensual": 1, "Bimensual": 2, "Trimestral": 3, "Semestral": 6, "Anual": 12 };
  function anclaMedicion(ind) {
    const raw = ind.fechaMedicion || ind.fechaCreacion;
    if (!raw) return null;
    const d = new Date(raw); return isNaN(d) ? null : d;
  }
  function proximaMedicion(ind) {
    const off = PERIOD_MESES[ind.periodicidad]; if (!off) return null;
    const base = anclaMedicion(ind); if (!base) return null;
    const d = new Date(base); d.setMonth(d.getMonth() + off); d.setHours(0, 0, 0, 0); return d;
  }
  function proxLabel(d) { return d ? MESES_ICO[d.getMonth()] + " " + d.getFullYear() : "—"; }
  function proximaInfo(ind) {
    const d = proximaMedicion(ind); if (!d) return null;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dias = Math.round((d - today) / 86400000);
    return { d, label: proxLabel(d), dias, overdue: dias < 0, soon: dias >= 0 && dias <= 15 };
  }
  function proximaChip(ind) {
    const pi = proximaInfo(ind); if (!pi) return "";
    const color = pi.overdue ? "var(--danger)" : pi.soon ? "var(--naranjo)" : "inherit";
    const txt = pi.overdue ? "Medición pendiente (" + pi.label + ")" : "Próx. medición: " + pi.label;
    return `<div class="kpi__sub" style="color:${color}">📏 ${txt}</div>`;
  }

  function verVersiones(ind) {
    const u = ui();
    const h = (ind.fichaHist && ind.fichaHist.length ? ind.fichaHist : [{ version: ind.fichaVersion || 1, fecha: ind.fechaCreacion, por: "—", cambio: "Versión inicial" }]).slice().reverse();
    u.modal({
      title: "Versiones de la ficha · " + (ind.nombre || ""),
      body: `<p class="card__hint">Los cambios de fórmula, meta o semaforización quedan aquí con su valor anterior. Las mediciones previas conservan la meta vigente al momento de medir.</p>
        <ul class="feed">${h.map(x => `<li><span class="feed__ico">🏷️</span><div><strong>Versión ${x.version}</strong>${x.cambio ? " · " + u.esc(x.cambio) : ""}
        ${x.anterior && Object.keys(x.anterior).length ? `<div class="kpi__sub">Antes: ${Object.keys(x.anterior).map(k => u.esc(k) + " = «" + u.esc(String(x.anterior[k] === "" ? "vacío" : x.anterior[k])) + "»").join(" · ")}</div>` : ""}
        <div class="feed__meta">${u.esc(x.por || "—")} · ${x.fecha ? u.fechaHoraCL(x.fecha) : "—"}</div></div></li>`).join("")}</ul>`,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button>`
    });
  }

  function kpi(label, value, sub, kind, icon) {
    const u = ui();
    return `<div class="card kpi ${kind ? "kpi--" + kind : ""}"><div class="kpi__top"><div class="kpi__label">${u.esc(label)}</div>
      <span class="kpi__ico kpi__ico--${kind}">${icon}</span></div>
      <div class="kpi__value">${value}</div><div class="kpi__sub">${u.esc(sub)}</div></div>`;
  }



  // Estilos del nuevo listado de indicadores (tarjetas por guía). Se inyectan
  // una sola vez.
  function ensureIndCSS() {
    if (document.getElementById("ind-cards-css")) return;
    const st = document.createElement("style"); st.id = "ind-cards-css";
    st.textContent = `
      .ind-grid{ display:grid; grid-template-columns:repeat(auto-fill,minmax(290px,1fr)); gap:1rem; }
      .ind-c{ background:var(--surface,#fff); border:1px solid var(--border,#e6ecf0); border-radius:16px; padding:.9rem 1rem 1rem; display:flex; flex-direction:column; gap:.55rem; border-top:5px solid var(--sc,#12b5a5); box-shadow:0 2px 10px rgba(20,40,60,.05); transition:box-shadow .15s ease, transform .15s ease; }
      .ind-c:hover{ box-shadow:0 10px 24px rgba(20,40,60,.12); transform:translateY(-3px); }
      .ind-c__top{ display:flex; align-items:center; gap:.35rem; flex-wrap:wrap; }
      .ind-c__name{ font-weight:800; font-size:1.02rem; line-height:1.25; color:var(--text,#22303a); }
      .ind-c__figs{ display:flex; align-items:flex-end; justify-content:space-between; gap:.5rem; margin-top:.1rem; }
      .ind-c__val{ font-family:var(--font-disp,serif); font-weight:800; font-size:2.1rem; line-height:.95; }
      .ind-c__meta{ font-size:11.5px; color:var(--text-muted,#5a6b66); flex:1; margin-left:.5rem; line-height:1.35; }
      .ind-c__trend{ font-weight:800; font-size:13px; text-align:right; line-height:1.15; white-space:nowrap; }
      .ind-c__trend small{ display:block; font-size:10.5px; font-weight:700; opacity:.9; }
      .ind-c__bar{ height:7px; background:#eef2f1; border-radius:5px; overflow:hidden; }
      .ind-c__bar span{ display:block; height:100%; border-radius:5px; }
      .ind-c__spark{ margin:0 -.2rem; }
      .ind-c__foot{ font-size:11px; min-height:1em; }
      .ind-c__pend{ color:var(--danger); font-weight:700; } .ind-c__soon{ color:var(--naranjo); font-weight:700; }
      .ind-c__act{ display:flex; align-items:center; gap:.35rem; margin-top:auto; padding-top:.2rem; }
      .ind-guia{ margin:0 0 1.4rem; }
      .ind-guia__hd{ display:flex; align-items:center; gap:.55rem; margin:0 0 .7rem; padding:.45rem .8rem; border-radius:12px; border-left:5px solid var(--sc,#12b5a5); }
      .ind-guia__hd b{ font-size:1.06rem; color:var(--text,#22303a); }
      .ind-guia__dots{ margin-left:auto; display:flex; gap:.45rem; font-size:12.5px; font-weight:800; }
      .ind-prio{ display:flex; flex-wrap:wrap; gap:.45rem; align-items:center; padding:.7rem .9rem; border-radius:14px; background:linear-gradient(90deg,#fff5f5,#fff9f0); border:1px solid #f3d9d9; margin-bottom:1.3rem; }
      .ind-prio__t{ font-weight:800; color:#b4432f; margin-right:.2rem; }
      .ind-prio__chip{ cursor:pointer; border:1px solid var(--pc,#ddd); background:#fff; border-radius:999px; padding:.2rem .7rem; font-size:12.5px; font-weight:700; color:#30424f; display:inline-flex; gap:.35rem; align-items:center; }
      .ind-prio__chip:hover{ background:#f6f8fa; border-color:var(--pc,#ccc); }
      .ind-prio__chip b{ color:var(--pc); }
      .ico-ficha--flat{ border:1px solid var(--border,#e6ecf0); border-top:5px solid var(--acc,#7a5cd0); border-radius:16px; box-shadow:0 2px 10px rgba(20,40,60,.05); }
      .ico-result{ display:flex; flex-wrap:wrap; align-items:center; gap:.6rem 1.3rem; padding:.2rem 0 .4rem; }
      .ico-result__num{ font-family:var(--font-disp,serif); font-weight:800; font-size:2.7rem; line-height:.9; }
      .ico-result__mid{ display:flex; flex-direction:column; align-items:flex-start; gap:.25rem; min-width:150px; max-width:420px; }
      .ico-result__read{ flex:1 1 300px; border-left:3px solid var(--rc,#e2e9f0); padding-left:.85rem; font-size:.95rem; line-height:1.4; color:var(--text,#22303a); }
      @media (max-width:560px){ .ind-grid{ grid-template-columns:1fr; } .ico-result__read{ border-left:none; padding-left:0; } }`;
    document.head.appendChild(st);
  }





  /* ---------- Ficha adaptable por tipo ---------- */
  function ficha(rec, prefill, done) {
    const u = ui(); rec = rec || prefill || {};
    let tipo = rec.tipo || "Resultado";
    let segs = rec.seguimientos ? JSON.parse(JSON.stringify(rec.seguimientos)) : [];

    const commonTop = u.formHTML([
      { name: "nombre", label: "Nombre del indicador", required: true, full: true, value: rec.nombre || "", hint: "Escribe o elige uno oficial del Anexo 4 (abajo se autocompleta tipo y guía)." },
      { name: "guia", label: "Guía / tema", type: "select", options: ["General"].concat(U.data.CAT.guiasArea), value: (U.data.guiaDeIndicador ? U.data.guiaDeIndicador(rec.nombre, rec.guia) : (rec.guia || "General")), hint: "LPP, Accesos vasculares, Cuidados centrados en la persona y la familia, o General." },
      { name: "tipo", label: "Tipo de indicador", type: "select", options: TIPOS, value: tipo, hint: "Estructura = si algo existe · Proceso = cómo se hace · Resultado = efecto en el paciente · Impacto = efecto a largo plazo." },
      { name: "programa", label: "Programa o línea de trabajo", type: "select", options: PROGRAMAS, placeholder: "Seleccionar…", value: rec.programa === "RNAO / BPSO" || PROGRAMAS.includes(rec.programa) ? rec.programa : (rec.programa || "") },
      { name: "responsable", label: "Responsable de la medición", value: rec.responsable || "Enf. Coordinador/a UBPC", hint: "Quién mide y reporta este indicador." },
      { name: "objetivo", label: "Objetivo", type: "textarea", full: true, value: rec.objetivo || "", hint: "Qué se busca lograr o vigilar con este indicador (en una frase)." },
      { name: "justificacion", label: "Justificación", type: "textarea", full: true, value: rec.justificacion || "", hint: "Por qué es importante medirlo (problema, norma o programa que lo exige)." }
    ], {});
    const cambioField = rec.id ? u.formHTML([{ name: "cambioFicha", label: "Motivo del cambio (crea una nueva versión de la ficha)", full: true, value: "", hint: "Opcional. Si lo completas, la ficha sube de versión y queda registrado en el historial." }], {}) : "";

    u.modal({
      title: (rec.id ? "Editar" : "Nuevo") + " indicador" + (rec.id ? " · ficha v" + (rec.fichaVersion || 1) : ""), wide: true,
      body: `${commonTop}<div id="ind-dyn"></div>
        <h4 style="margin:.6rem 0 .3rem">Seguimiento (resultados por período)</h4>
        <div id="ind-segs"></div>
        <button type="button" class="btn btn--ghost btn--sm" id="ind-addseg">+ Agregar período</button>
        ${cambioField}`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar indicador</button>`,
      onMount(m) {
        const dyn = m.querySelector("#ind-dyn");
        const tipoSel = m.querySelector('select[name="tipo"]');
        function paintFormula() {
          const box = m.querySelector("#ind-formula"); if (!box) return;
          const nd = (m.querySelector('[name="numeradorDesc"]') || {}).value || "Numerador";
          const dd = (m.querySelector('[name="denominadorDesc"]') || {}).value || "Denominador";
          const nv = (m.querySelector('[name="numerador"]') || {}).value;
          const dv = (m.querySelector('[name="denominador"]') || {}).value;
          const pctTxt = (dv && Number(dv) > 0 && nv !== "") ? " = <b>" + pct(Number(nv), Number(dv)) + "%</b>" : "";
          box.innerHTML = `<span class="ind-formula__lbl">Fórmula</span>
            <div class="ind-formula__eq"><span class="ind-frac"><span class="num">${u.esc(nd)}</span><span class="bar"></span><span class="den">${u.esc(dd)}</span></span>
            <span class="x">× 100</span>${pctTxt}</div>`;
        }
        function renderDyn() {
          tipo = tipoSel.value;
          const estructura = tipo === "Estructura";
          dyn.innerHTML = (estructura ? "" : `<div class="ind-formula" id="ind-formula"></div>`) + u.formHTML([
            estructura ? null : { name: "numeradorDesc", label: "Numerador — ¿qué se cuenta?", full: true, value: rec.numeradorDesc || "", hint: "Define QUÉ casos cumplen. Ej: N° de pacientes con valoración de riesgo realizada ≤24 h." },
            estructura ? null : { name: "numerador", label: "Numerador (cantidad actual)", type: "number", value: rec.numerador != null ? rec.numerador : "", hint: "Se actualiza solo al registrar cada medición mensual. Puedes dejarlo vacío aquí." },
            estructura ? null : { name: "denominadorDesc", label: "Denominador — ¿sobre qué total?", full: true, value: rec.denominadorDesc || "", hint: "Define el TOTAL sobre el que se mide. Ej: Total de pacientes evaluados en el período." },
            estructura ? null : { name: "denominador", label: "Denominador (cantidad actual)", type: "number", value: rec.denominador != null ? rec.denominador : "", hint: "Se actualiza solo al registrar cada medición mensual. Puedes dejarlo vacío aquí." },
            estructura ? null : { name: "factor", label: "Factor de amplificación", type: "number", value: rec.factor != null ? rec.factor : "", hint: "Ej.: 100 para porcentaje, 1.000 para tasas por mil días-cama. Vacío = 100 (porcentaje)." },
            { name: "unidadMedida", label: "Unidad de medida", type: "select", options: UNIDADES_MEDIDA, placeholder: "Seleccionar…", value: rec.unidadMedida || "" },
            estructura ? null : { name: "criteriosInclusion", label: "Criterios de inclusión", type: "textarea", full: true, rows: 2, value: rec.criteriosInclusion || "", hint: "Opcional. A quiénes se incluye en la medición." },
            estructura ? null : { name: "criteriosExclusion", label: "Criterios de exclusión", type: "textarea", full: true, rows: 2, value: rec.criteriosExclusion || "", hint: "Opcional. A quiénes se excluye." },
            { name: "fuenteDatos", label: "Fuente de información", full: true, value: rec.fuenteDatos || "", hint: "De dónde sale el dato. Ej: ficha clínica, pauta de cotejo, registro de enfermería." },
            { name: "periodicidad", label: "Periodicidad", type: "select", options: PERIODICIDAD, value: rec.periodicidad || "Trimestral", hint: "Cada cuánto se mide. Para los indicadores LPP de NQUIRE es Mensual." },
            { name: "fechaMedicion", label: "Fecha de la última medición", type: "date", value: rec.fechaMedicion ? ui().isoDay(rec.fechaMedicion) : "", hint: "Se usa para calcular y avisar la próxima medición según la periodicidad." },
            { name: "sentido", label: "Sentido esperado", type: "select", options: SENTIDOS, value: rec.sentido || "Mayor es mejor", hint: "Aumentar (cumplimiento) · Disminuir (daño, ej. incidencia) · Mantenerse dentro de un rango." },
            { name: "meta", label: "Meta (o mínimo del rango)", type: "number", attrs: 'step="any"', value: rec.meta != null ? rec.meta : "", hint: "Umbral esperado. Ej: ≥95% en procesos, ≤5% en incidencia de LPP." },
            { name: "metaMax", label: "Máximo del rango (solo si es «Dentro de un rango»)", type: "number", attrs: 'step="any"', value: rec.metaMax != null ? rec.metaMax : "" },
            { name: "umbralSeguimiento", label: "Semaforización: margen de seguimiento (puntos)", type: "number", attrs: 'step="any" min="0"', value: rec.umbralSeguimiento != null ? rec.umbralSeguimiento : "", hint: "Verde = en meta · Amarillo = fuera de la meta hasta este margen · Rojo = más allá. Si lo dejas vacío se usa 15 pts (criterio anterior del portal)." },
            { name: "lineaBase", label: "Línea base (%)", type: "number", value: rec.lineaBase != null ? rec.lineaBase : "", hint: "Primer resultado medido, antes de intervenir. Sirve de punto de comparación." },
            { name: "metodologia", label: "Metodología de medición (un criterio por línea)", type: "textarea", full: true, rows: 3, value: rec.metodologia || "", hint: "Escribe un criterio por línea; cada línea será un ítem numerado en la ficha." },
            { name: "interpretacion", label: "Interpretación del resultado", type: "textarea", full: true, rows: 2, value: rec.interpretacion || "", hint: "Cómo leer el resultado (qué significa estar sobre o bajo la meta)." },
            { name: "referencia", label: "Referencia normativa o bibliográfica", full: true, value: rec.referencia || "", hint: "Opcional. Ej.: Norma Técnica 234 · Guía RNAO · NQUIRE." }
          ].filter(Boolean), {});
          paintFormula();
          ["numeradorDesc", "denominadorDesc", "numerador", "denominador"].forEach(n => { const el = m.querySelector(`[name="${n}"]`); if (el) el.addEventListener("input", paintFormula); });
        }
        tipoSel.onchange = renderDyn; renderDyn();

        // Autocompletar desde el catálogo oficial (Anexo 4) al escribir/elegir el nombre.
        const nombreInp = m.querySelector('[name="nombre"]');
        const guiaSel = m.querySelector('[name="guia"]');
        if (nombreInp && U.data.INDICADORES) {
          const all = []; Object.keys(U.data.INDICADORES).forEach(g => (U.data.INDICADORES[g] || []).forEach(n => all.push(n)));
          const dlId = "ind-oficial-dl";
          let dl = m.querySelector("#" + dlId);
          if (!dl) { dl = document.createElement("datalist"); dl.id = dlId; dl.innerHTML = all.map(n => `<option value="${u.esc(n)}"></option>`).join(""); m.appendChild(dl); }
          nombreInp.setAttribute("list", dlId);
          const guiaDe = n => { for (const g in U.data.INDICADORES) if ((U.data.INDICADORES[g] || []).includes(n)) return g; return null; };
          nombreInp.addEventListener("change", () => {
            const n = nombreInp.value.trim(); const g = guiaDe(n); if (!g) return;
            if (guiaSel) guiaSel.value = g;
            const t = U.data.indicadorTipo(n); if (tipoSel.value !== t) { tipoSel.value = t; renderDyn(); }
            const f = (U.data.INDICADOR_FORMULA || {})[n];
            if (f) { const nd = m.querySelector('[name="numeradorDesc"]'), dd = m.querySelector('[name="denominadorDesc"]');
              if (nd && !nd.value) nd.value = f.num; if (dd && !dd.value) dd.value = f.den; paintFormula(); }
          });
        }

        const segBox = m.querySelector("#ind-segs");
        function renderSegs() {
          segBox.innerHTML = segs.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Período</th><th>Valor (%)</th><th></th></tr></thead><tbody>
            ${segs.map((s, i) => `<tr><td><input class="input" data-si="${i}" data-sf="periodo" value="${u.esc(s.periodo || "")}" placeholder="2026-09"></td>
              <td><input class="input" type="number" data-si="${i}" data-sf="valor" value="${s.valor != null ? s.valor : ""}" style="max-width:120px"></td>
              <td class="acciones"><button class="btn-icon" type="button" data-srm="${i}">🗑️</button></td></tr>`).join("")}
          </tbody></table></div>` : `<p class="kpi__sub">Aún sin períodos de seguimiento.</p>`;
          segBox.querySelectorAll("[data-srm]").forEach(b => b.onclick = () => { syncSegs(); segs.splice(Number(b.dataset.srm), 1); renderSegs(); });
        }
        function syncSegs() {
          segBox.querySelectorAll("[data-si]").forEach(el => { const i = Number(el.dataset.si); segs[i] = segs[i] || {}; segs[i][el.dataset.sf] = el.value; });
        }
        m.querySelector("#ind-addseg").onclick = () => { syncSegs(); segs.push({ periodo: "", valor: "" }); renderSegs(); };
        renderSegs();

        m.querySelector("[data-save]").onclick = () => {
          syncSegs();
          const d = u.readForm(m);
          if (!d.nombre) { u.toast("El nombre es obligatorio", "danger"); return; }
          d.seguimientos = segs.filter(s => (s.periodo || "") !== "" || (s.valor || "") !== "");
          if (!d.responsable) d.responsable = "Enf. Coordinador/a UBPC";
          // Fórmula automática (indicadores no estructurales)
          // La fórmula se (re)genera solo si cambió su contenido; así se conserva el texto oficial (p. ej. NQUIRE).
          const nrm = v => v == null ? "" : String(v).trim();
          const cambioFormula = !rec.formula || nrm(d.numeradorDesc) !== nrm(rec.numeradorDesc) || nrm(d.denominadorDesc) !== nrm(rec.denominadorDesc) || nrm(d.factor) !== nrm(rec.factor) || d.tipo !== rec.tipo;
          if (d.tipo !== "Estructura") d.formula = cambioFormula ? "(" + (d.numeradorDesc || "Numerador") + " ÷ " + (d.denominadorDesc || "Denominador") + ") × " + (Number(d.factor) > 0 ? Number(d.factor).toLocaleString("es-CL") : "100") : rec.formula;
          else d.formula = "";
          // Versión de la ficha
          const me = U.auth.current();
          if (rec.id) {
            // Cambios METODOLÓGICOS (fórmula, meta, sentido, semaforización…) generan
            // versión nueva SIEMPRE, guardando los valores anteriores. Las mediciones
            // históricas quedan marcadas con la meta vigente cuando se midieron.
            const METOD = { formula: "Fórmula", numeradorDesc: "Numerador", denominadorDesc: "Denominador", factor: "Factor", meta: "Meta", metaMax: "Máximo del rango", sentido: "Sentido", umbralSeguimiento: "Semaforización", periodicidad: "Periodicidad", unidadMedida: "Unidad de medida" };
            const norm = v => v == null ? "" : String(v).trim();
            const cambiados = Object.keys(METOD).filter(k => k in d && norm(d[k]) !== norm(rec[k]));
            if (cambiados.length && Object.prototype.hasOwnProperty.call(rec, "meta")) {
              d.seguimientos = (d.seguimientos || []).map(sg => (sg.metaVigente == null || sg.metaVigente === "") && rec.meta !== "" && rec.meta != null ? Object.assign({}, sg, { metaVigente: rec.meta }) : sg);
            }
            if ((d.cambioFicha || "").trim() || cambiados.length) {
              d.fichaVersion = (rec.fichaVersion || 1) + 1;
              const anterior = {}; cambiados.forEach(k => anterior[k] = rec[k] == null ? "" : rec[k]);
              d.fichaHist = (rec.fichaHist || []).concat([{ version: d.fichaVersion, fecha: new Date().toISOString(), por: me ? me.nombre : "—",
                cambio: (d.cambioFicha || "").trim() || ("Actualización metodológica: " + cambiados.map(k => METOD[k]).join(", ")), campos: cambiados, anterior }]);
            } else {
              d.fichaVersion = rec.fichaVersion || 1;
              d.fichaHist = rec.fichaHist || [];
            }
            delete d.cambioFicha;
            S().update("indicadores", rec.id, d);
          } else {
            d.fichaVersion = 1;
            d.fichaHist = [{ version: 1, fecha: new Date().toISOString(), por: me ? me.nombre : "—", cambio: "Creación de la ficha" }];
            S().insert("indicadores", d);
          }
          u.closeModal(); u.toast("Indicador guardado", "ok"); (typeof done === "function" ? done : renderTab)();
        };
      }
    });
  }

  /* ---------- Períodos por bloque (trimestral / semestral) ----------
     Se guardan como AAAA-MM del ÚLTIMO mes del bloque (T1 → 03, T2 → 06, S1 → 06, S2 → 12),
     así el resto del portal (orden, gráficos, agrupaciones) sigue funcionando igual. */
  const MES_C = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  function perBloque(ind) { const p = (ind && ind.periodicidad) || ""; return p === "Trimestral" ? 3 : p === "Semestral" ? 6 : 0; }
  function perAlinear(ind, ym) { const b = perBloque(ind); const m = /^(\d{4})-(\d{2})/.exec(ym || ""); if (!b || !m) return ym || "";
    return m[1] + "-" + String(Math.ceil(Number(m[2]) / b) * b).padStart(2, "0"); }
  function perLabel(ind, ym) { const b = perBloque(ind); const m = /^(\d{4})-(\d{2})$/.exec(ym || ""); if (!b || !m) return ym || "";
    const n = Math.ceil(Number(m[2]) / b); return (b === 3 ? "T" : "S") + n + " " + m[1]; }
  function perOpciones(ind, actual) {
    const b = perBloque(ind), y = new Date().getFullYear(), out = [];
    for (let yy = y - 2; yy <= y; yy++) for (let n = 1; n <= 12 / b; n++) {
      const fin = n * b, ini = fin - b + 1;
      out.push({ value: yy + "-" + String(fin).padStart(2, "0"), label: `${b === 3 ? "T" : "S"}${n} ${yy} · ${MES_C[ini - 1]}–${MES_C[fin - 1]}` });
    }
    if (actual && !out.some(o => o.value === actual)) out.unshift({ value: actual, label: perLabel(ind, actual) || actual });
    return out.reverse();
  }
  function perCampo(ind, value, edit) {
    const b = perBloque(ind);
    if (!b) return edit ? { name: "periodo", label: "Período (mes)", type: "month", value: value || "", hint: "Mes al que corresponde la medición." }
      : { name: "periodo", label: "Período (mes que reportas)", type: "month", value, hint: "Mes al que corresponde la medición, en formato AAAA-MM (ej. 2026-09). Es el período que reportas a NQUIRE." };
    const v = perAlinear(ind, value);
    return { name: "periodo", label: b === 3 ? "Trimestre que reportas" : "Semestre que reportas", type: "select", options: perOpciones(ind, v), value: v,
      hint: `Indicador ${b === 3 ? "trimestral" : "semestral"}: elige el ${b === 3 ? "trimestre" : "semestre"} al que corresponde la medición.` };
  }

  function addSeguimiento(ind, done, preUnidad) {
    const u = ui();
    const estructura = ind.tipo === "Estructura";
    const ym = (() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); })();
    u.modal({
      title: "Registrar medición · " + (ind.nombre || ""),
      body: (estructura
          ? `<p class="card__hint">Indica el resultado del período para este indicador de estructura.</p>`
          : `<p class="card__hint">Ingresa los <strong>dos datos que pide NQUIRE</strong>: el <strong>numerador</strong> (los que cumplen) y el <strong>denominador</strong> (el total). El portal calcula el <strong>resultado (%)</strong> automáticamente.</p>`) +
        u.formHTML([
          perCampo(ind, ym),
          { name: "unidad", label: "Unidad clínica", type: "select", options: ["General / Institucional"].concat(U.data.CAT.unidades), value: preUnidad || "General / Institucional", hint: "Unidad donde se midió. Deja 'General / Institucional' si el dato es global." },
          { name: "fase", label: "Fase de la medición", type: "select", options: ["Pre implementación", "Post implementación", "Seguimiento"], value: "Seguimiento", hint: "Pre implementación = línea base antes de la guía · Post implementación = tras implementarla · Seguimiento = monitoreo continuo." },
          { name: "fecha", label: "Fecha en que registras la medición", type: "date", value: u.hoyISO(), hint: "Día en que ingresas el dato. Se usa para avisar la próxima medición." },
          estructura ? null : { name: "numerador", label: "Numerador (los que cumplen)", type: "number", full: true, hint: (ind.numeradorDesc ? String(ind.numeradorDesc).replace(/\.+\s*$/, "") + "." : "") + " Cuántos casos cumplen la condición del indicador." },
          estructura ? null : { name: "denominador", label: "Denominador (el total)", type: "number", full: true, hint: (ind.denominadorDesc ? String(ind.denominadorDesc).replace(/\.+\s*$/, "") + "." : "") + " Total de casos sobre el que se mide." },
          { name: "valor", label: "Resultado (%)", type: "number", attrs: 'step="any"', hint: estructura ? "Porcentaje o valor del período (admite decimales)." : "Se calcula solo (numerador ÷ denominador × 100) y conserva los decimales. Solo escríbelo a mano si no tienes numerador y denominador." }
        ].filter(Boolean), {}),
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-save>Guardar medición</button>`,
      onMount(m) {
        const numI = m.querySelector('[name="numerador"]'), denI = m.querySelector('[name="denominador"]'), valI = m.querySelector('[name="valor"]');
        const calc = () => {
          if (!numI || !denI || !valI) return;
          const n = Number(numI.value), d = Number(denI.value);
          if (numI.value !== "" && d > 0) { valI.value = pct(n, d); valI.readOnly = true; valI.style.background = "var(--surface-2)"; }
          else { valI.readOnly = false; valI.style.background = ""; }
        };
        if (numI) numI.addEventListener("input", calc);
        if (denI) denI.addEventListener("input", calc);
        calc();
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          const num = d.numerador !== "" && d.numerador != null ? Number(d.numerador) : null;
          const den = d.denominador !== "" && d.denominador != null ? Number(d.denominador) : null;
          const fac = Number(ind.factor) > 0 ? Number(ind.factor) : 100;
          let valor = (num != null && den > 0) ? d2(num / den * fac) : (d.valor !== "" ? d2(Number(d.valor)) : null);
          if (valor == null) { u.toast(estructura ? "Indica el resultado (%)" : "Indica numerador y denominador (o el %)", "danger"); return; }
          const entry = { periodo: d.periodo, valor: valor, fecha: d.fecha || "" };
          if (num != null) entry.numerador = num;
          if (den != null) entry.denominador = den;
          if (d.unidad && d.unidad !== "General / Institucional") entry.unidad = d.unidad;
          if (d.fase) entry.fase = d.fase;
          if (ind.meta !== "" && ind.meta != null) entry.metaVigente = ind.meta;   // meta vigente al medir (no se altera el histórico)
          const segs = (ind.seguimientos || []).concat([entry]);
          const patch = { seguimientos: segs };
          if (num != null) patch.numerador = num;   // refleja el último período (para el panel RNAO y el semáforo)
          if (den != null) patch.denominador = den;
          if (d.fecha) patch.fechaMedicion = d.fecha;
          S().update("indicadores", ind.id, patch);
          u.closeModal(); u.toast("Medición registrada", "ok"); (typeof done === "function" ? done : renderTab)();
        };
      }
    });
  }

  // Editar (o eliminar) una medición ya registrada. idx = posición en ind.seguimientos.
  function editSeguimiento(ind, idx, done) {
    const u = ui();
    const seg = (ind.seguimientos || [])[idx];
    if (!seg) return;
    const estructura = ind.tipo === "Estructura";
    u.modal({
      title: "Editar medición · " + (ind.nombre || ""),
      body: `<p class="card__hint">Corrige los datos de esta medición. El <strong>resultado (%)</strong> se recalcula solo y <strong>conserva los decimales</strong>.</p>` +
        u.formHTML([
          perCampo(ind, seg.periodo || "", true),
          { name: "unidad", label: "Unidad clínica", type: "select", options: ["General / Institucional"].concat(U.data.CAT.unidades), value: seg.unidad || "General / Institucional" },
          { name: "fase", label: "Fase de la medición", type: "select", options: ["Pre implementación", "Post implementación", "Seguimiento"], value: seg.fase || "Seguimiento" },
          { name: "fecha", label: "Fecha del registro", type: "date", value: seg.fecha || u.hoyISO() },
          estructura ? null : { name: "numerador", label: "Numerador (los que cumplen)", type: "number", full: true, value: seg.numerador != null ? seg.numerador : "" },
          estructura ? null : { name: "denominador", label: "Denominador (el total)", type: "number", full: true, value: seg.denominador != null ? seg.denominador : "" },
          { name: "valor", label: "Resultado (%)", type: "number", attrs: 'step="any"', value: seg.valor != null ? seg.valor : "", hint: "Se calcula solo (numerador ÷ denominador × 100) y conserva los decimales." }
        ].filter(Boolean), {}),
      footer: `<button class="btn btn--ghost" data-del style="color:var(--danger)">🗑️ Eliminar</button>
        <span style="flex:1"></span>
        <button class="btn btn--ghost" data-close>Cancelar</button>
        <button class="btn btn--primary" data-save>Guardar cambios</button>`,
      onMount(m) {
        const numI = m.querySelector('[name="numerador"]'), denI = m.querySelector('[name="denominador"]'), valI = m.querySelector('[name="valor"]');
        const calc = () => {
          if (!numI || !denI || !valI) return;
          const n = Number(numI.value), d = Number(denI.value);
          if (numI.value !== "" && d > 0) { valI.value = pct(n, d); valI.readOnly = true; valI.style.background = "var(--surface-2)"; }
          else { valI.readOnly = false; valI.style.background = ""; }
        };
        if (numI) numI.addEventListener("input", calc);
        if (denI) denI.addEventListener("input", calc);
        const refresh = () => { u.closeModal(); (typeof done === "function" ? done : renderTab)(); };
        m.querySelector("[data-del]").onclick = () => {
          u.confirmDelete("¿Eliminar esta medición del " + (seg.periodo || "período") + "? Esta acción no se puede deshacer.", () => {
            const segs = (ind.seguimientos || []).slice(); segs.splice(idx, 1);
            const patch = { seguimientos: segs };
            const last = segs.filter(s => s.valor !== "" && s.valor != null).slice(-1)[0];
            patch.numerador = last && last.numerador != null ? last.numerador : "";
            patch.denominador = last && last.denominador != null ? last.denominador : "";
            S().update("indicadores", ind.id, patch);
            u.toast("Medición eliminada", "ok"); refresh();
          });
        };
        m.querySelector("[data-save]").onclick = () => {
          const d = u.readForm(m);
          const num = d.numerador !== "" && d.numerador != null ? Number(d.numerador) : null;
          const den = d.denominador !== "" && d.denominador != null ? Number(d.denominador) : null;
          const valor = (num != null && den > 0) ? pct(num, den) : (d.valor !== "" ? d2(Number(d.valor)) : null);
          if (valor == null) { u.toast(estructura ? "Indica el resultado (%)" : "Indica numerador y denominador (o el %)", "danger"); return; }
          const segs = (ind.seguimientos || []).slice();
          const entry = { periodo: d.periodo, valor: valor, fecha: d.fecha || "" };
          if (num != null) entry.numerador = num;
          if (den != null) entry.denominador = den;
          if (d.unidad && d.unidad !== "General / Institucional") entry.unidad = d.unidad;
          if (d.fase) entry.fase = d.fase;
          if (seg.metaVigente != null && seg.metaVigente !== "") entry.metaVigente = seg.metaVigente;
          segs[idx] = entry;
          const patch = { seguimientos: segs };
          const last = segs.filter(s => s.valor !== "" && s.valor != null).slice(-1)[0];
          if (last) { patch.numerador = last.numerador != null ? last.numerador : ""; patch.denominador = last.denominador != null ? last.denominador : ""; if (last.fecha) patch.fechaMedicion = last.fecha; }
          S().update("indicadores", ind.id, patch);
          u.toast("Medición actualizada", "ok"); refresh();
        };
      }
    });
  }

  function detalle(ind, done) {
    const u = ui(); const sem = SEM[semaforo(ind)]; const cur = currentValue(ind); const t = tendencia(ind); const s = serie(ind);
    // La FASE es parte del dato: se separa la serie por fase (Pre / Post /
    // Seguimiento) para ver "cómo estábamos" vs "cómo vamos" en el mismo gráfico.
    const FASE_COLOR = { "Pre implementación": "#8a93a6", "Post implementación": "#37a04a", "Seguimiento": sem.c };
    const FASE_ORDEN = ["Pre implementación", "Post implementación", "Seguimiento"];
    const puntos = [];
    if (ind.lineaBase !== "" && ind.lineaBase != null) puntos.push({ periodo: "Línea base", valor: Number(ind.lineaBase), fase: "Pre implementación" });
    // Un punto por período (valor institucional del período), con su fase.
    seriePeriodos(ind).forEach(p => { const f = (segValidos(ind).find(x => (x.periodo || "") === p.periodo) || {}).fase; puntos.push({ periodo: p.periodo || "", valor: p.valor, fase: f || "Seguimiento" }); });
    puntos.sort((a, b) => a.periodo === "Línea base" ? -1 : b.periodo === "Línea base" ? 1 : String(a.periodo).localeCompare(String(b.periodo)));
    const labels = puntos.map(p => perLabel(ind, p.periodo) || "—");
    const series = FASE_ORDEN.filter(f => puntos.some(p => p.fase === f))
      .map(f => ({ name: f, color: FASE_COLOR[f], values: puntos.map(p => p.fase === f ? p.valor : null) }));
    const chart = puntos.length > 1
      ? U.charts.lineChart({ labels, series, meta: Number(ind.meta) })
      : u.empty("Aún no hay serie de seguimiento.", "Agrega períodos (con su fase) para ver el antes y el después.", "📈");
    // Comparación antes/ahora: promedio de las mediciones Pre vs el último valor
    const pre = puntos.filter(p => p.fase === "Pre implementación");
    const preVal = pre.length ? Math.round(pre.reduce((a, b) => a + b.valor, 0) / pre.length) : null;
    const ahora = puntos.length ? puntos[puntos.length - 1] : null;
    const ahoraVal = ahora ? ahora.valor : null;
    const delta = (preVal != null && ahoraVal != null) ? ahoraVal - preVal : null;
    const mejor = delta == null ? null : (menorMejor(ind) ? delta < 0 : delta > 0);
    const compara = (preVal != null || ahoraVal != null)
      ? `<div class="fase-cmp">
          <div class="fase-cmp__box"><span>Cómo estábamos<br><small>pre implementación</small></span><b style="color:${FASE_COLOR['Pre implementación']}">${preVal == null ? "—" : preVal + "%"}</b></div>
          <div class="fase-cmp__arr">→</div>
          <div class="fase-cmp__box"><span>Cómo vamos<br><small>último registro</small></span><b style="color:${sem.c}">${ahoraVal == null ? "—" : ahoraVal + "%"}</b></div>
          ${delta != null ? `<div class="fase-cmp__delta" style="color:${mejor ? "var(--verde)" : "var(--danger)"}">${delta > 0 ? "+" : ""}${delta} pts<br>${mejor ? "▲ mejoró" : (delta === 0 ? "→ igual" : "▼ empeoró")}</div>` : ""}
        </div>${preVal == null ? `<p class="kpi__sub" style="margin:.1rem 0 .3rem">💡 Registra una medición con fase <strong>Pre implementación</strong> para comparar el antes y el después.</p>` : ""}`
      : "";
    const alerta = semaforo(ind) === "rojo"
      ? `<div class="badge badge--danger" style="margin:.4rem 0">🔴 Bajo la meta: requiere intervención</div>`
      : (semaforo(ind) === "amarillo" ? `<div class="badge badge--warn" style="margin:.4rem 0">🟡 En seguimiento</div>` : "");
    function fila(l, v) { return `<div><span>${u.esc(l)}</span><strong>${v != null && v !== "" ? u.esc(v) : "—"}</strong></div>`; }
    u.modal({
      title: ind.nombre || "Indicador", wide: true,
      body: `<div class="flex" style="gap:.5rem;margin-bottom:.4rem">
          <span class="tag" style="background:${TIPO_COLOR[ind.tipo]}22;color:${TIPO_COLOR[ind.tipo]}">${u.esc(ind.tipo || "")}</span>
          <span class="badge badge--${sem.k}">${sem.l}</span>
          <span style="margin-left:auto;font-weight:800;color:${t.fav == null ? "var(--text-2)" : (t.fav ? "var(--verde)" : "var(--danger)")}">${t.arrow} ${u.esc(t.txt)}</span></div>
        ${alerta}
        <div class="dl">
          ${fila("Valor actual", cur == null ? "—" : cur + "%")}${fila("Estándar de cumplimiento", estandarTxt(ind))}
          ${fila("Cumplimiento", cumplimiento(ind) != null ? cumplimiento(ind) + "%" : "—")}${fila("Sentido", ind.sentido)}
          ${fila("Línea base", ind.lineaBase !== "" && ind.lineaBase != null ? ind.lineaBase + "%" : "—")}${fila("Periodicidad", ind.periodicidad)}
          ${(() => { const pi = proximaInfo(ind); return pi ? fila("Próxima medición", pi.overdue ? "Pendiente · " + pi.label : pi.label) : ""; })()}
          ${ind.tipo !== "Estructura" ? fila("Fórmula", ind.formula) + fila("Numerador / Denominador", (ind.numerador || "—") + " / " + (ind.denominador || "—")) : ""}
          ${fila("Fuente de información", ind.fuenteDatos)}${fila("Responsable", ind.responsable)}
          ${fila("Ficha", "Versión " + (ind.fichaVersion || 1))}
        </div>
        <div style="grid-column:1/-1"><span class="muted" style="font-size:12px;font-weight:600">Objetivo</span><p class="narrativo">${u.esc(ind.objetivo || "—")}</p></div>
        ${(ind.metodologia || "").trim() ? `<div style="grid-column:1/-1"><span class="muted" style="font-size:12px;font-weight:600">Metodología de evaluación</span><ol class="mtx-crit">${ind.metodologia.split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(x => `<li>${u.esc(x)}</li>`).join("")}</ol></div>` : ""}
        ${(ind.seguimientos && ind.seguimientos.length) ? `<h4 style="margin:.6rem 0 .2rem">Mediciones registradas · reporte NQUIRE <span class="kpi__sub" style="font-weight:600">· usa ✏️ para corregir o eliminar</span></h4>
          <div class="table-wrap"><table class="tbl"><thead><tr><th>Período</th><th>Unidad</th><th>Fase</th><th class="right">Numerador</th><th class="right">Denominador</th><th class="right">Resultado</th><th>Meta vigente</th><th>Estado</th><th class="right">Editar</th></tr></thead>
          <tbody>${ind.seguimientos.map((s, i) => ({ s, i })).sort((a, b) => String(b.s.periodo || "").localeCompare(String(a.s.periodo || ""))).map(({ s, i }) => `<tr><td>${u.esc(perLabel(ind, s.periodo) || "—")}</td><td>${u.esc(s.unidad || "General")}</td><td>${u.esc(s.fase || "Seguimiento")}</td><td class="num">${s.numerador != null ? s.numerador : "—"}</td><td class="num">${s.denominador != null ? s.denominador : "—"}</td><td class="num"><strong>${s.valor != null ? s.valor + "%" : "—"}</strong></td><td>${s.metaVigente != null && s.metaVigente !== "" ? s.metaVigente + "%" : (ind.meta !== "" && ind.meta != null ? ind.meta + "% <small class='muted'>(actual)</small>" : "—")}</td><td>${semBadge(semaforoDe(ind, s.valor == null ? null : Number(s.valor), s.metaVigente))}</td><td class="num"><button class="btn-icon" data-editseg="${i}" title="Editar o eliminar esta medición">✏️</button></td></tr>`).join("")}</tbody></table></div>` : ""}
        <h4 style="margin:.6rem 0 .2rem">Antes vs. ahora (por fase)</h4>${compara}
        <h4 style="margin:.6rem 0 .2rem">Tendencia</h4>${chart}`,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button>
        <button class="btn btn--ghost" data-fic>📋 Ficha técnica</button>
        <button class="btn btn--primary" data-seg>+ Medición</button>`,
      onMount(m) {
        m.querySelector("[data-seg]").onclick = () => { u.closeModal(); addSeguimiento(ind, done); };
        m.querySelector("[data-fic]").onclick = () => { u.closeModal(); fichaView(ind); };
        m.querySelectorAll("[data-editseg]").forEach(b => b.onclick = () => { u.closeModal(); editSeguimiento(ind, Number(b.dataset.editseg), done); });
      }
    });
  }

  /* ---------- EVI recomienda indicadores ---------- */
  function recomendaciones() {
    const recs = [];
    const evals = S().all("evaluacionesRNAO");
    U.data.CAT.guiasArea.forEach(g => {
      const eg = evals.filter(e => e.guia === g).sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
      if (!eg.length) return;
      const vals = eg.map(e => CS().globalCumplimiento(e)).filter(v => v != null);
      recs.push({ nombre: "Cumplimiento RNAO · " + g, tipo: "Resultado", fuente: "RNAO",
        prefill: { nombre: "Cumplimiento RNAO · " + g, tipo: "Resultado", objetivo: "Monitorear el cumplimiento de la guía " + g + ".",
          fuenteDatos: "Evaluaciones RNAO", periodicidad: "Semestral", sentido: "Mayor es mejor", meta: Number(eg[0].meta) || 90,
          lineaBase: vals[0], seguimientos: eg.map(e => ({ periodo: e.periodo || "", valor: CS().globalCumplimiento(e) })) } });
    });
    if (S().all("nt234").length) recs.push({ nombre: "Cumplimiento NT 234 (institucional)", tipo: "Resultado", fuente: "NT 234",
      prefill: { nombre: "Cumplimiento NT 234 (institucional)", tipo: "Resultado", objetivo: "Cumplimiento promedio de la Norma Técnica 234.",
        fuenteDatos: "Módulo NT 234", periodicidad: "Semestral", sentido: "Mayor es mejor", meta: Number(S().getConfig("nt234.meta", 85)),
        lineaBase: (() => { const v = S().all("nt234").map(m => U.ntUtil && U.ntUtil.globalNT ? U.ntUtil.globalNT(m) : null).filter(x => x != null); return v.length ? d2(v.reduce((a, b) => a + b, 0) / v.length) : ""; })() } });
    const acts = S().all("actividades");
    if (acts.length) { const po = acts.reduce((n, a) => n + (parseInt(a.poblacionObjetivo) || 0), 0), pc = acts.reduce((n, a) => n + (parseInt(a.personasCapacitadas) || 0), 0);
      recs.push({ nombre: "Cobertura de capacitación", tipo: "Proceso", fuente: "Capacitaciones",
        prefill: { nombre: "Cobertura de capacitación", tipo: "Proceso", objetivo: "Cobertura de personal capacitado respecto a la población objetivo.",
          formula: "(personas capacitadas / población objetivo) × 100", numerador: pc, denominador: po || "", fuenteDatos: "Módulo de Fortalecimiento",
          periodicidad: "Trimestral", sentido: "Mayor es mejor" } }); }
    if (S().all("documentos").length) recs.push({ nombre: "Documentos vigentes", tipo: "Estructura", fuente: "Gestión Documental",
      prefill: { nombre: "Documentos institucionales vigentes", tipo: "Estructura", objetivo: "Disponibilidad de documentos institucionales vigentes.",
        fuenteDatos: "Gestión Documental", periodicidad: "Anual", sentido: "Mayor es mejor",
        lineaBase: Math.round(S().all("documentos").filter(d => /vigente/i.test(d.estado || "")).length / S().all("documentos").length * 100) } });
    if (S().all("monitoreoRef").length || S().all("accionesRNAO").length) recs.push({ nombre: "Auditorías clínicas realizadas", tipo: "Proceso", fuente: "Auditorías / apoyo técnico",
      prefill: { nombre: "Auditorías clínicas realizadas", tipo: "Proceso", objetivo: "Auditorías clínicas ejecutadas en el período.",
        fuenteDatos: "Monitoreo y apoyo técnico", periodicidad: "Trimestral", sentido: "Mayor es mejor" } });
    if (S().all("edicionesEVI").length) recs.push({ nombre: "Evidencia difundida (EVI)", tipo: "Impacto", fuente: "Evidencia registrada",
      prefill: { nombre: "Evidencia difundida (EVI)", tipo: "Impacto", objetivo: "Ediciones de evidencia difundidas al equipo clínico.",
        fuenteDatos: "EVI · Evidencia que transforma", periodicidad: "Trimestral", sentido: "Mayor es mejor",
        lineaBase: S().all("edicionesEVI").length } });
    return recs;
  }
  function renderEvi() {
    const u = ui();
    const existentes = new Set(S().all("indicadores").map(i => (i.nombre || "").toLowerCase()));
    const recs = recomendaciones().filter(r => !existentes.has(r.nombre.toLowerCase())).slice(0, 6);
    const box = document.getElementById("ind-evi");
    if (!recs.length) { box.innerHTML = ""; return; }
    box.innerHTML = `<div class="card" style="border-left:4px solid var(--c-morado);margin-bottom:1.2rem">
      <div class="flex" style="gap:.6rem;align-items:center;margin-bottom:.5rem">
        <img src="assets/img/evi-full.png?v=20260731yy" alt="EVI, mascota de la UBPC" style="width:64px;height:auto;filter:drop-shadow(0 4px 8px rgba(18,90,80,.25))">
        <div><strong>EVI recomienda indicadores</strong>
        <div class="kpi__sub">Sugerencias a partir de RNAO, NT 234, capacitaciones, auditorías, documentos y evidencia registrada.</div></div></div>
      <div class="flex wrap" style="gap:.5rem">${recs.map((r, i) => `<button class="btn btn--ghost btn--sm" data-rec="${i}">
        <span class="tag" style="background:${TIPO_COLOR[r.tipo]}22;color:${TIPO_COLOR[r.tipo]}">${r.tipo}</span> ${u.esc(r.nombre)} <span style="opacity:.6">+</span></button>`).join("")}</div></div>`;
    box.querySelectorAll("[data-rec]").forEach(b => b.onclick = () => ficha(null, recs[Number(b.dataset.rec)].prefill));
  }

  U.coord.views.indicadores = indicadores;
  U.coord.binders.indicadores = indBind;
  // Utilidad reutilizable (Agenda): próxima medición según periodicidad
  U.indicadoresUtil = { proximaMedicion, proximaInfo };

  /* Cálculos expuestos para reportes u otros módulos */
  U.indicadoresCalc = { currentValue, semaforo, cumplimiento, serie, tendencia, SEM, TIPO_COLOR };
  // API reutilizable para que RNAO/BPSO use la MISMA fuente de datos y formularios
  // (registro mensual, evolución y ficha). Así ambos módulos quedan sincronizados.
  // Iguala la meta de los indicadores RNAO LPP de proceso ("mayor es mejor")
  // al valor dado. Devuelve cuántos indicadores se actualizaron.
  function aplicarMetaInst(v) {
    let n = 0;
    try { S().all("indicadores").forEach(i => { if (esRnaoLPP(i)) { S().update("indicadores", i.id, { meta: Number(v) }); n++; } }); } catch (e) {}
    return n;
  }
  U.indicadoresApi = { informePersonalizado: informeModal, registrarMedicion: addSeguimiento, verEvolucion: detalle, editarFicha: ficha, seedRnaoLPP: seedRnaoLPP, aplicarMetaInst: aplicarMetaInst };
  // API del Índice de Capacidad Operativa (para reusar en Reportes).
  U.icoApi = {
    ordenados: icoOrdenados, index: icoIndex, estado: icoEstado, decision: icoDecision,
    evidencia: icoEvidenciaData, horasBase: icoHorasBase, estimar: icoEstimar,
    conteo: icoConteo, actividadMes: icoActividadMes, periodoLabel: icoPeriodoLabel, fteFmt: fteFmt,
    justificacion: icoJustificacion, justTexto: icoJustTexto, pctTec: icoPctTec, cap: icoCap
  };
})();
