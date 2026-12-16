/* ============================================================
   REGISTRO Y VIGILANCIA DE LESIONES POR PRESIÓN (LPP)
   Pestaña «Epidemiología LPP» dentro de Norma Técnica 234.
   - Usa la misma colección histórica (epiLPP): no se elimina ni se migra nada.
   - Registros antiguos (sin campo «estado») se consideran consolidados
     («Validado · histórico»). Los nuevos nacen «Pendiente de validación».
   - Acumulados = suma de numeradores ÷ suma de denominadores (nunca promedio
     simple de porcentajes mensuales).
   - Sin datos → «Sin datos»; datos inconsistentes → «Pendiente de validación».
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui;
  const esc = s => ui().esc(s);
  const COL = "epiLPP";
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const MC = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const C = { verde: "#1f9d57", amarillo: "#e0912f", rojo: "#c62f3b", sd: "#8a94a6", azul: "#1e6fd0", morado: "#7a5cd0", teal: "#0f8f83" };
  const SEM_LAB = { verde: "En meta", amarillo: "En seguimiento", rojo: "Intervención", sd: "Sin datos" };
  const CATS = [
    { k: "cat1", l: "Categoría I", c: "#f2b84b" }, { k: "cat2", l: "Categoría II", c: "#e0912f" },
    { k: "cat3", l: "Categoría III", c: "#d0573a" }, { k: "cat4", l: "Categoría IV", c: "#a3263a" },
    { k: "catNE", l: "No estadificable", c: "#7a5cd0" }, { k: "catTPI", l: "Lesión de tejidos profundos", c: "#4a5a78" }
  ];
  const NUMS = ["evaluados", "lppIngreso", "lppIntra", "lesionesIntra", "cat1", "cat2", "cat3", "cat4", "catNE", "catTPI", "lesDispositivo", "pacDispositivo", "pacIntraII_IV", "egresados"];
  const PLAN_ESTADOS = ["Pendiente", "En curso", "Cumplida", "No cumplida"];
  const PLAN_EVAL = ["Pendiente de evaluar", "Efectiva", "Parcialmente efectiva", "No efectiva"];

  /* ---------- Utilidades numéricas ---------- */
  const num = v => (v === "" || v == null || isNaN(Number(v))) ? null : Number(v);
  const r1 = v => Math.round(v * 10) / 10;
  const pc = v => v == null ? "Sin datos" : r1(v).toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";
  const pp = v => v == null ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(r1(v)).toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " pp";
  const nf = v => v == null ? "—" : Number(v).toLocaleString("es-CL");
  const estadoRec = r => r.estado || "Validado";
  const esValidado = r => estadoRec(r) === "Validado";
  const esHistorico = r => !r.estado;

  /* ---------- Períodos ---------- */
  const G = { mes: "Mes", trim: "Trimestre", sem: "Semestre", anio: "Año" };
  function keyDe(per, g) {
    const m = /^(\d{4})-(\d{2})/.exec(per || ""); if (!m) return "";
    const y = m[1], mo = Number(m[2]);
    return g === "mes" ? `${y}-${m[2]}` : g === "trim" ? `${y}-T${Math.ceil(mo / 3)}` : g === "sem" ? `${y}-S${mo <= 6 ? 1 : 2}` : y;
  }
  function keyLabel(k) {
    let m;
    if ((m = /^(\d{4})-(\d{2})$/.exec(k))) return MESES[Number(m[2]) - 1] + " " + m[1];
    if ((m = /^(\d{4})-T(\d)$/.exec(k))) { const n = Number(m[2]); return `T${n} ${m[1]} (${MC[n * 3 - 3]}–${MC[n * 3 - 1]})`; }
    if ((m = /^(\d{4})-S(\d)$/.exec(k))) return `${m[2] === "1" ? "1er" : "2º"} semestre ${m[1]}`;
    return /^\d{4}$/.test(k) ? "Año " + k : (k || "—");
  }
  function keyShort(k) {
    let m;
    if ((m = /^(\d{4})-(\d{2})$/.exec(k))) return MC[Number(m[2]) - 1] + " " + m[1].slice(2);
    if ((m = /^(\d{4})-([TS]\d)$/.exec(k))) return m[2] + " " + m[1].slice(2);
    return k;
  }
  function keyPrev(k) {
    let m;
    if ((m = /^(\d{4})-(\d{2})$/.exec(k))) { const y = Number(m[1]), mo = Number(m[2]); return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, "0")}`; }
    if ((m = /^(\d{4})-T(\d)$/.exec(k))) { const y = Number(m[1]), n = Number(m[2]); return n === 1 ? `${y - 1}-T4` : `${y}-T${n - 1}`; }
    if ((m = /^(\d{4})-S(\d)$/.exec(k))) { const y = Number(m[1]); return m[2] === "1" ? `${y - 1}-S2` : `${y}-S1`; }
    return /^\d{4}$/.test(k) ? String(Number(k) - 1) : "";
  }
  const mesesDeKey = (recs, k, g) => [...new Set(recs.filter(r => keyDe(r.periodo, g) === k).map(r => r.periodo))];

  /* ---------- Semaforización (ficha técnica → configuración inicial) ---------- */
  const esIndIncidencia = i => /incidencia/i.test(i.nombre || "") && /lpp|lesi[oó]n(es)? por presi/i.test(i.nombre || "");
  function indVinculable() {
    const all = S().all("indicadores");
    const v = S().getConfig("epi.vinculo", null);
    return (v && all.find(i => i.id === v.indId)) || all.find(esIndIncidencia) || null;
  }
  function semCfg() {
    const ind = indVinculable();
    const meta = ind && num(ind.meta) != null ? num(ind.meta) : null;
    const um = ind && num(ind.umbralSeguimiento) != null ? num(ind.umbralSeguimiento) : null;
    return {
      meta: meta != null ? meta : 5, umbral: um != null ? um : 2,
      fuente: ind && meta != null ? "Ficha técnica · " + ind.nombre : "Configuración inicial",
      margenDef: um == null, ind
    };
  }
  function semDe(v, cfg) {
    if (v == null) return "sd";
    if (v <= cfg.meta + 1e-9) return "verde";
    return v <= cfg.meta + cfg.umbral + 1e-9 ? "amarillo" : "rojo";
  }

  /* ---------- Cálculo y validación de un registro ---------- */
  function calc(r) {
    const ev = num(r.evaluados), ing = num(r.lppIngreso), intra = num(r.lppIntra);
    const sin = ev != null && ing != null ? ev - ing : null;
    const inc = sin != null && sin > 0 && intra != null && intra <= sin ? intra / sin * 100 : null;
    const prev = ev != null && ev > 0 && ing != null && intra != null && ing + intra <= ev ? (ing + intra) / ev * 100 : null;
    const catVals = CATS.map(c => num(r[c.k]));
    const hayCat = catVals.some(v => v != null);
    const catSum = catVals.reduce((a, v) => a + (v || 0), 0);
    return { ev, ing, intra, sin, inc, prev, lib: inc != null ? 100 - inc : null, les: num(r.lesionesIntra), hayCat, catSum,
      lesDisp: num(r.lesDispositivo), pacDisp: num(r.pacDispositivo), pac24: num(r.pacIntraII_IV), egr: num(r.egresados),
      car: caractDe(r, hayCat, catSum) };
  }
  /* Estado de caracterización de las lesiones (categorías / dispositivo):
     Completa = desglose de todas las lesiones nuevas; Parcial = solo las identificadas en los registros disponibles;
     Sin información = no hay desglose. Si el registro no lo indica (históricos), se deduce de los datos. */
  const CARACT = ["Completa", "Parcial", "Sin información"];
  const LEY_PARCIAL = "La distribución por categoría corresponde únicamente a las lesiones identificadas en los registros disponibles y no representa necesariamente el total de lesiones intrahospitalarias del período";
  function caractAuto(r, hayCat, catSum) {
    const les = num(r.lesionesIntra), disp = num(r.lesDispositivo);
    const intra = num(r.lppIntra);
    if (!hayCat && disp == null) return "Sin información";
    return hayCat && les != null && catSum === les && (intra == null || les >= intra) ? "Completa" : "Parcial";
  }
  function caractDe(r, hayCat, catSum) {
    if (CARACT.includes(r.caracterizacion)) return r.caracterizacion;
    if (hayCat == null) { const cv = CATS.map(c => num(r[c.k])); hayCat = cv.some(x => x != null); catSum = cv.reduce((a, x) => a + (x || 0), 0); }
    return caractAuto(r, hayCat, catSum);
  }
  // Devuelve { errores:[], avisos:[] }. Errores bloquean el guardado.
  function validar(d, idActual) {
    const e = [], a = [];
    NUMS.forEach(k => {
      const v = d[k]; if (v === "" || v == null) return;
      if (isNaN(Number(v))) e.push(`«${LAB[k]}» debe ser un número.`);
      else if (Number(v) < 0) e.push(`«${LAB[k]}» no puede ser negativo.`);
      else if (!Number.isInteger(Number(v))) e.push(`«${LAB[k]}» debe ser un número entero (personas o lesiones).`);
    });
    if (e.length) return { errores: e, avisos: a };
    const c = calc(d);
    if (!d.periodo) e.push("Indica el mes del registro.");
    if (!d.unidad) e.push("Indica la unidad clínica.");
    if (c.ev == null || c.ev <= 0) e.push("Los pacientes evaluados deben ser mayores que 0.");
    if (c.ing == null) e.push("Indica los pacientes con LPP al ingreso (0 si no hubo).");
    if (c.intra == null) e.push("Indica los pacientes con nuevas LPP intrahospitalarias (0 si no hubo).");
    if (c.ev != null && c.ing != null && c.ing > c.ev) e.push("Los pacientes con LPP al ingreso no pueden superar a los evaluados.");
    if (c.sin != null && c.intra != null && c.intra > c.sin) e.push(`Los pacientes con nuevas LPP (${c.intra}) no pueden superar a los que ingresaron sin LPP (${c.sin}).`);
    if (c.les != null && c.intra != null) {
      if (c.les < c.intra) {
        if (c.car === "Completa") e.push(`Caracterización «Completa»: el total de lesiones nuevas (${c.les}) no puede ser menor que los pacientes afectados (${c.intra}), porque cada paciente tiene al menos una. Si las lesiones provienen solo de los registros disponibles, marca la caracterización como «Parcial».`);
        else a.push(`El total de lesiones (${c.les}) es menor que los pacientes con nuevas LPP (${c.intra}): se considera un dato parcial de las lesiones identificadas en los registros disponibles.`);
      }
      if (c.intra === 0 && c.les > 0) e.push("Hay lesiones nuevas registradas pero 0 pacientes afectados.");
    }
    // Caracterización: el total de lesiones es opcional (vacío = sin información) y nunca bloquea el guardado por sí solo.
    const hayCar = c.hayCat || c.lesDisp != null;
    if (c.car === "Completa") {
      if (c.les == null) e.push("Caracterización «Completa»: indica el total de lesiones nuevas, o marca la caracterización como «Parcial».");
      else if (!c.hayCat) e.push("Caracterización «Completa»: registra la distribución por categoría, o marca «Parcial» / «Sin información».");
      else if (c.catSum !== c.les) e.push(`Caracterización «Completa»: las categorías suman ${c.catSum} lesiones, pero el total de lesiones nuevas es ${c.les}. Si el desglose viene solo de los registros disponibles, marca «Parcial».`);
      if (c.lesDisp != null && c.les != null && c.lesDisp > c.les) e.push("Las lesiones por dispositivo médico no pueden superar el total de lesiones nuevas.");
      if (c.pacDisp != null && c.lesDisp != null && c.pacDisp > c.lesDisp) e.push("Los pacientes con LPP por dispositivo no pueden superar las lesiones por dispositivo.");
    } else if (c.car === "Parcial") {
      if (!hayCar) e.push("Caracterización «Parcial»: registra al menos una categoría o las lesiones por dispositivo, o marca «Sin información».");
      if (c.les != null && c.hayCat && c.catSum > c.les) a.push(`Las categorías registradas (${c.catSum}) superan el total de lesiones nuevas (${c.les}). Revisa ambos datos.`);
      if (c.les != null && c.lesDisp != null && c.lesDisp > c.les) a.push("Las lesiones por dispositivo superan el total de lesiones nuevas. Revisa ambos datos.");
      if (c.pacDisp != null && c.lesDisp != null && c.pacDisp > c.lesDisp) a.push("Hay más pacientes con LPP por dispositivo que lesiones por dispositivo registradas (dato parcial).");
      a.push("Caracterización parcial: " + LEY_PARCIAL + ".");
    } else if (hayCar) e.push("Registraste categorías o lesiones por dispositivo: marca la caracterización como «Parcial» o «Completa».");
    if (c.pacDisp != null && c.intra != null && c.pacDisp > c.intra) e.push("Los pacientes con LPP por dispositivo no pueden superar a los pacientes con nuevas LPP.");
    if (c.lesDisp > 0 && c.pacDisp === 0) e.push("Hay lesiones por dispositivo, pero 0 pacientes afectados por dispositivo.");
    if (c.pac24 != null && c.intra != null && c.pac24 > c.intra) e.push("Los pacientes con LPP categoría II–IV no pueden superar a los pacientes con nuevas LPP.");
    if (c.pac24 === 0 && ["cat2", "cat3", "cat4"].some(k => num(d[k]) > 0)) e.push("Hay lesiones categoría II–IV, pero 0 pacientes con LPP II–IV.");
    if (d.periodo && d.unidad) {
      const dup = S().all(COL).find(r => r.id !== idActual && r.periodo === d.periodo && r.unidad === d.unidad);
      if (dup) e.push(`Ya existe un registro de ${d.unidad} para ${keyLabel(d.periodo)}. Edita ese registro en vez de crear otro.`);
    }
    if (d.periodo && /^\d{4}-\d{2}$/.test(d.periodo)) {
      const hoy = new Date(), lim = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0");
      if (d.periodo > lim) e.push("El mes del registro no puede ser futuro.");
    }
    return { errores: e, avisos: a };
  }
  const LAB = {
    evaluados: "Pacientes únicos evaluados", lppIngreso: "Pacientes con LPP al ingreso", lppIntra: "Pacientes con nuevas LPP intrahospitalarias",
    lesionesIntra: "Total de lesiones nuevas", cat1: "Categoría I", cat2: "Categoría II", cat3: "Categoría III", cat4: "Categoría IV",
    catNE: "No estadificable", catTPI: "Lesión de tejidos profundos", lesDispositivo: "Lesiones por dispositivo médico",
    pacDispositivo: "Pacientes con LPP por dispositivo", pacIntraII_IV: "Pacientes con nuevas LPP categoría II–IV", egresados: "Pacientes egresados del mes"
  };

  /* ---------- Agregación (suma de numeradores y denominadores) ---------- */
  function agg(list, unMes) {
    const a = { n: list.length, ev: 0, ing: 0, intra: 0, sin: 0, nInc: 0, evP: 0, conP: 0, nPrev: 0, les: 0, nLes: 0, cats: {}, nCat: 0, lesCat: 0,
      lesDisp: 0, nDisp: 0, pacDisp: 0, nPacDisp: 0, incons: 0, pend: 0 };
    CATS.forEach(c => { a.cats[c.k] = 0; });
    list.forEach(r => {
      const c = calc(r);
      if (validar(r, r.id).errores.filter(x => !/Ya existe un registro/.test(x)).length) a.incons++;
      if (!esValidado(r)) a.pend++;
      if (c.ev != null) a.ev += c.ev;
      if (c.ing != null) a.ing += c.ing;
      if (c.inc != null) { a.intra += c.intra; a.sin += c.sin; a.nInc++; }
      if (c.prev != null) { a.evP += c.ev; a.conP += c.ing + c.intra; a.nPrev++; }
      if (c.les != null) { a.les += c.les; a.nLes++; }
      if (c.hayCat && c.car !== "Sin información") { CATS.forEach(k => { a.cats[k.k] += num(r[k.k]) || 0; }); a.nCat++; a.lesCat += c.catSum; if (c.car !== "Completa") a.catParcial = true; }
      if (c.lesDisp != null && c.car !== "Sin información") {
        a.lesDisp += c.lesDisp; a.nDisp++;
        if (c.car === "Completa" && c.les != null) { a.lesDispBase = (a.lesDispBase || 0) + c.les; a.nDispBase = (a.nDispBase || 0) + 1; } else a.dispParcial = true;
      }
      if (c.pacDisp != null) { a.pacDisp += c.pacDisp; a.nPacDisp++; }
    });
    a.inc = a.sin > 0 && a.nInc ? a.intra / a.sin * 100 : null;
    a.lib = a.inc != null ? 100 - a.inc : null;
    // Prevalencia: solo es correcta como corte de UN mes (un mismo paciente puede repetirse entre meses).
    a.prev = unMes && a.evP > 0 ? a.conP / a.evP * 100 : null;
    a.prevNA = !unMes;
    a.car = !a.nCat && !a.nDisp ? "Sin información" : a.catParcial || a.dispParcial ? "Parcial" : "Completa";
    return a;
  }

  /* ---------- Planes de mejora ---------- */
  const hoyISO = () => ui().hoyISO();
  function planesDe(r) { return Array.isArray(r.planes) ? r.planes : []; }
  function planVencido(p) { return !p.cerrado && p.estado !== "Cumplida" && p.fecha && p.fecha < hoyISO(); }
  function planResumen(r) {
    const ps = planesDe(r); if (!ps.length) return null;
    const cerr = ps.filter(p => p.cerrado).length, venc = ps.filter(planVencido).length;
    return { n: ps.length, cerr, venc, abiertos: ps.length - cerr };
  }

  /* ---------- Vínculo con la ficha técnica del indicador ---------- */
  const MOD_FORMULA = "(Pacientes con nuevas LPP intrahospitalarias ÷ pacientes que ingresaron sin LPP) × 100";
  function firmaFicha(i) { return [i.formula, i.numeradorDesc, i.denominadorDesc, i.periodicidad].map(x => String(x || "").trim().toLowerCase()).join("|"); }
  // Determina si la fórmula y la población de la ficha coinciden con algún cálculo posible del módulo.
  function modoFicha(i) {
    if (!i) return { modo: "sin", txt: "No hay un indicador de incidencia de LPP en el registro oficial." };
    if (i.periodicidad && i.periodicidad !== "Mensual") return { modo: "otro", txt: `La ficha es de periodicidad ${String(i.periodicidad).toLowerCase()} y el registro es mensual: no se transfiere automáticamente.` };
    const f = [i.formula, i.numeradorDesc, i.denominadorDesc].join(" ").toLowerCase();
    if (i.codigoNquire === "ulcermgt_out01" || (/egres/.test(f) && /ii/.test(f)))
      return { modo: "nquire", txt: "Fórmula NQUIRE: pacientes con nuevas LPP categoría II–IV ÷ pacientes egresados del mes. Solo se transfieren los registros que tengan esos dos datos.",
        num: "Pacientes con nuevas LPP categoría II–IV", den: "Pacientes egresados del mes" };
    if (/sin lpp|ingres\w* sin|libres? de lpp al ingreso/.test(f) && !/egres/.test(f))
      return { modo: "modulo", txt: "La ficha usa la misma fórmula y población que este registro.", num: "Pacientes con nuevas LPP intrahospitalarias", den: "Pacientes que ingresaron sin LPP" };
    return { modo: "otro", txt: "La fórmula o la población de la ficha es distinta a la de este registro: no se transfiere automáticamente." };
  }
  function vinculoEstado() {
    const v = S().getConfig("epi.vinculo", null);
    const ind = v ? S().get("indicadores", v.indId) : null;
    if (!v || !ind) return { activo: false, ind: indVinculable(), v: null };
    const M = modoFicha(ind);
    const suspendido = v.firma !== firmaFicha(ind) || M.modo === "otro" || M.modo === "sin";
    return { activo: !suspendido, suspendido, ind, v, M };
  }
  function numDenVinculo(r, modo) {
    const c = calc(r);
    if (modo === "modulo") return c.inc != null ? { n: c.intra, d: c.sin } : null;
    if (modo === "nquire") return c.pac24 != null && c.egr != null && c.egr > 0 && c.pac24 <= c.egr ? { n: c.pac24, d: c.egr } : null;
    return null;
  }
  // Sincroniza los resultados VALIDADOS con la ficha (sin duplicar ni pisar mediciones manuales).
  function sincronizar(silencioso) {
    const V = vinculoEstado();
    if (!V.activo) return null;
    const ind = V.ind, modo = V.M.modo;
    const segs = (ind.seguimientos || []).slice();
    const manual = segs.filter(s => s.origen !== "epiLPP");
    const instManual = new Set(manual.filter(s => !s.unidad).map(s => s.periodo));
    const unidManual = new Set(manual.filter(s => s.unidad).map(s => s.periodo + "|" + s.unidad));
    const nuevos = [], omit = { conflicto: 0, faltan: 0, pendientes: 0 };
    const pctv = (n, d) => Math.round(n / d * 10000) / 100;
    S().all(COL).forEach(r => {
      if (!esValidado(r)) { omit.pendientes++; return; }
      const nd = numDenVinculo(r, modo);
      if (!nd) { omit.faltan++; return; }
      if (instManual.has(r.periodo) || unidManual.has(r.periodo + "|" + r.unidad)) { omit.conflicto++; return; }
      const e = { periodo: r.periodo, unidad: r.unidad, numerador: nd.n, denominador: nd.d, valor: pctv(nd.n, nd.d), fase: "Seguimiento",
        fecha: (r.validadoEn || r.fechaModificacion || "").slice(0, 10), origen: "epiLPP", origenId: r.id };
      if (ind.meta !== "" && ind.meta != null) e.metaVigente = ind.meta;
      nuevos.push(e);
    });
    const res = manual.concat(nuevos).sort((a, b) => String(a.periodo || "").localeCompare(String(b.periodo || "")));
    const patch = { seguimientos: res, origenConectado: "epi:inc" };
    const ult = nuevos.length ? nuevos.slice().sort((a, b) => a.periodo.localeCompare(b.periodo)).pop() : null;
    if (ult) patch.fechaMedicion = ult.fecha || ind.fechaMedicion;
    S().update("indicadores", ind.id, patch);
    S().setConfig("epi.vinculo", Object.assign({}, V.v, { ultimaSync: new Date().toISOString(), transferidos: nuevos.length, omit }));
    if (!silencioso) ui().toast(`Ficha actualizada: ${nuevos.length} resultado(s) mensuales transferidos`, "ok");
    return { transferidos: nuevos.length, omit };
  }
  const autoSync = () => { try { sincronizar(true); } catch (e) { /* sin vínculo activo */ } };

  /* ============================================================ VISTA */
  const st = { g: "mes", key: null, unidad: "Todas", pend: false };

  function render(box) {
    const u = ui();
    const all = S().all(COL);
    const cfg = semCfg();
    const unidades = [...new Set(all.map(r => r.unidad).filter(Boolean))].sort();
    if (st.unidad !== "Todas" && !unidades.includes(st.unidad)) st.unidad = "Todas";
    const base = all.filter(r => (st.pend || esValidado(r)) && (st.unidad === "Todas" || r.unidad === st.unidad));
    const keys = [...new Set(base.map(r => keyDe(r.periodo, st.g)).filter(Boolean))].sort();
    if (!st.key || !keys.includes(st.key)) st.key = keys[keys.length - 1] || null;
    const K = st.key;
    const enK = k => base.filter(r => keyDe(r.periodo, st.g) === k);
    const unMes = st.g === "mes";
    const A = K ? agg(enK(K), unMes) : null;
    const kAnt = K ? keyPrev(K) : null;
    const Ap = kAnt && enK(kAnt).length ? agg(enK(kAnt), unMes) : null;
    const pendTot = all.filter(r => !esValidado(r)).length;
    const pendK = K ? all.filter(r => !esValidado(r) && keyDe(r.periodo, st.g) === K && (st.unidad === "Todas" || r.unidad === st.unidad)).length : 0;
    const filtroTxt = st.unidad === "Todas" ? "Institucional" : st.unidad;

    box.innerHTML = `<div class="lpx">
      ${barraHTML(keys, unidades, pendTot)}
      ${K ? alertasHTML(all, base, K, cfg, A, Ap, pendK) : ""}
      ${K ? kpisHTML(A, Ap, cfg, K, kAnt) : `<div class="card">${u.empty(all.length ? "Sin datos validados para el filtro seleccionado." : "Aún no hay registros mensuales de LPP.", all.length ? (pendTot ? `Hay ${pendTot} registro(s) pendientes de validación: actívalos con «Incluir pendientes» o valídalos en la tabla.` : "Cambia el filtro de unidad o de período.") : "Agrega el primer registro mensual por unidad.", "🩹")}</div>`}
      ${K ? graficosHTML(base, all, K, cfg) : ""}
      ${K && unMes && U.ntUtil && U.ntUtil.epiAnalisisHTML ? U.ntUtil.epiAnalisisHTML(all.filter(r => st.pend || esValidado(r)), K, r => st.unidad === "Todas" || r.unidad === st.unidad, filtroTxt, [...new Set(base.map(r => r.periodo))].sort()) : ""}
      ${registrosHTML(all, K, cfg)}
      ${planesHTML(all)}
      ${vinculoHTML(cfg)}
    </div>`;
    bind(box, all, keys);
  }

  function barraHTML(keys, unidades, pendTot) {
    return `<div class="card lpx-bar">
      <div class="lpx-bar__l">
        <div class="lpx-seg" role="group" aria-label="Agrupar por">${Object.keys(G).map(g => `<button class="lpx-seg__b${st.g === g ? " is-on" : ""}" data-g="${g}">${G[g]}</button>`).join("")}</div>
        <select class="select lpx-sel" id="lpx-key" aria-label="Período">${keys.slice().reverse().map(k => `<option value="${esc(k)}"${k === st.key ? " selected" : ""}>${esc(keyLabel(k))}</option>`).join("") || `<option>Sin períodos</option>`}</select>
        <select class="select lpx-sel" id="lpx-uni" aria-label="Unidad clínica"><option value="Todas">Todas las unidades</option>${unidades.map(x => `<option${x === st.unidad ? " selected" : ""}>${esc(x)}</option>`).join("")}</select>
        <label class="lpx-chk" title="Los resultados consolidados usan solo registros validados"><input type="checkbox" id="lpx-pend"${st.pend ? " checked" : ""}> Incluir pendientes${pendTot ? ` <b>(${pendTot})</b>` : ""}</label>
      </div>
      <div class="lpx-bar__r">
        <button class="btn btn--ghost btn--sm" id="lpx-xls">⬇️ Excel</button>
        <button class="btn btn--ghost btn--sm" id="lpx-pdf">🖨️ Informe PDF</button>
        <button class="btn btn--primary btn--sm" id="lpx-new">+ Registro mensual</button>
      </div></div>`;
  }

  function alertasHTML(all, base, K, cfg, A, Ap, pendK) {
    const al = [];
    const unis = [...new Set(base.filter(r => keyDe(r.periodo, st.g) === K).map(r => r.unidad))];
    if (st.unidad === "Todas") unis.forEach(un => {
      const a = agg(base.filter(r => r.unidad === un && keyDe(r.periodo, st.g) === K), st.g === "mes");
      if (semDe(a.inc, cfg) === "rojo") al.push({ t: "rojo", h: `<b>${esc(un)}</b>: incidencia ${pc(a.inc)} (sobre ${pc(cfg.meta + cfg.umbral)})` });
    });
    else if (semDe(A.inc, cfg) === "rojo") al.push({ t: "rojo", h: `<b>${esc(st.unidad)}</b>: incidencia ${pc(A.inc)} (sobre ${pc(cfg.meta + cfg.umbral)})` });
    // Aumento sostenido (2 períodos seguidos)
    const k1 = keyPrev(K), k2 = keyPrev(k1);
    const ag = k => { const l = base.filter(r => keyDe(r.periodo, st.g) === k); return l.length ? agg(l, false).inc : null; };
    const v0 = A.inc, v1 = ag(k1), v2 = ag(k2);
    if (v0 != null && v1 != null && v2 != null && v0 - v1 >= 0.05 && v1 - v2 >= 0.05) al.push({ t: "amarillo", h: `La incidencia aumenta por segundo período consecutivo (${pc(v2)} → ${pc(v1)} → ${pc(v0)})` });
    if (pendK) al.push({ t: "info", h: `${pendK} registro(s) del período <b>pendientes de validación</b>${st.pend ? " (incluidos como preliminares)" : " (no incluidos)"}` });
    if (A.incons) al.push({ t: "amarillo", h: `${A.incons} registro(s) con datos inconsistentes: <b>pendiente de validación</b>, revísalos en la tabla` });
    const venc = all.reduce((n, r) => n + planesDe(r).filter(planVencido).length, 0);
    if (venc) al.push({ t: "rojo", h: `${venc} acción(es) de mejora <b>vencidas</b> sin cumplir` });
    if (st.g === "mes" && st.unidad === "Todas") {
      const antes = new Set(all.filter(r => r.periodo === keyPrev(K)).map(r => r.unidad));
      const ahora = new Set(all.filter(r => r.periodo === K).map(r => r.unidad));
      const falt = [...antes].filter(x => !ahora.has(x));
      if (falt.length) al.push({ t: "info", h: `Sin reporte en ${esc(keyLabel(K))}: ${falt.map(esc).join(", ")}` });
    }
    if (!al.length) return "";
    const IC = { rojo: "🔴", amarillo: "🟠", info: "ℹ️" };
    return `<div class="lpx-alerts">${al.map(a => `<div class="lpx-alert lpx-alert--${a.t}"><span>${IC[a.t]}</span><div>${a.h}</div></div>`).join("")}</div>`;
  }

  function deltaChip(v, vAnt, menorMejor) {
    if (v == null || vAnt == null) return `<span class="lpx-d lpx-d--na">Sin período anterior</span>`;
    const d = v - vAnt;
    if (Math.abs(d) < 0.05) return `<span class="lpx-d lpx-d--eq">= sin variación</span>`;
    const fav = menorMejor ? d < 0 : d > 0;
    return `<span class="lpx-d lpx-d--${fav ? "fav" : "desf"}">${d > 0 ? "▲" : "▼"} ${pp(d)}</span>`;
  }
  function kpisHTML(A, Ap, cfg, K, kAnt) {
    const sem = semDe(A.inc, cfg);
    const multi = st.g !== "mes";
    const varInc = A.inc != null && Ap && Ap.inc != null ? A.inc - Ap.inc : null;
    const brecha = A.inc != null ? A.inc - cfg.meta : null;
    const cumple = A.inc != null && A.inc <= cfg.meta + 1e-9;
    // Barra de posición respecto de la meta (zonas verde / amarillo / rojo)
    const lim = cfg.meta + cfg.umbral;
    const max = Math.max(lim * 1.6, A.inc != null ? A.inc * 1.15 : 0, Ap && Ap.inc != null ? Ap.inc * 1.15 : 0);
    const P = v => Math.max(0, Math.min(100, v / max * 100));
    const gauge = `<div class="lpx-gz" aria-hidden="true">
        <span class="lpx-gz__z" style="left:0;width:${P(cfg.meta)}%;background:${C.verde}"></span>
        <span class="lpx-gz__z" style="left:${P(cfg.meta)}%;width:${P(lim) - P(cfg.meta)}%;background:${C.amarillo}"></span>
        <span class="lpx-gz__z" style="left:${P(lim)}%;width:${100 - P(lim)}%;background:${C.rojo}"></span>
        ${Ap && Ap.inc != null ? `<i class="lpx-gz__prev" style="left:${P(Ap.inc)}%" title="${esc(keyLabel(kAnt))}: ${pc(Ap.inc)}"></i>` : ""}
        ${A.inc != null ? `<b class="lpx-gz__m" style="left:${P(A.inc)}%;--mc:${C[sem]}"></b>` : ""}
      </div><div class="lpx-gz__s"><span style="left:${P(cfg.meta)}%">${pc(cfg.meta)}</span><span style="left:${P(lim)}%">${pc(lim)}</span></div>`;
    const varTxt = varInc == null ? `<span class="lpx-d lpx-d--na">Sin período anterior</span>`
      : Math.abs(varInc) < 0.05 ? `<span class="lpx-d lpx-d--eq">= Sin variación</span>`
      : `<span class="lpx-d lpx-d--${varInc < 0 ? "fav" : "desf"}">${varInc > 0 ? "▲" : "▼"} ${pp(varInc)}</span>`;
    const t = (v, l, sub, col, chip) => `<div class="lpx-t" style="--kc:${col}"><div class="lpx-t__l">${l}</div><div class="lpx-t__r"><span class="lpx-t__v">${v}</span>${chip || ""}</div><div class="lpx-t__s">${sub || "&nbsp;"}</div></div>`;
    return `<div class="lpx-kp">
      <div class="lpx-hero" style="--kc:${C[sem]}">
        <div class="lpx-hero__top"><span class="lpx-hero__l">Incidencia de LPP intrahospitalaria</span><span class="lpx-sem" style="background:${C[sem]}">${SEM_LAB[sem]}</span></div>
        <div class="lpx-hero__row"><div class="lpx-hero__v">${A.inc == null ? `<span class="lpx-na">Sin datos</span>` : pc(A.inc)}</div>
          <div class="lpx-hero__f"><b>${nf(A.intra)}</b> pacientes con nuevas LPP<br>de <b>${nf(A.sin)}</b> que ingresaron sin LPP</div></div>
        ${A.inc != null ? gauge : ""}
        <div class="lpx-hero__b">${varTxt}<span class="muted">vs ${esc(keyLabel(kAnt))}${Ap && Ap.inc != null ? ` (${pc(Ap.inc)})` : ""}</span>
          <span class="lpx-hero__meta" style="color:${A.inc == null ? C.sd : cumple ? C.verde : C.rojo}">${A.inc == null ? "Meta: sin datos" : cumple ? `✓ Cumple la meta (≤ ${pc(cfg.meta)})` : `✗ No cumple la meta (≤ ${pc(cfg.meta)}) · brecha ${pp(brecha)}`}</span></div>
      </div>
      <div class="lpx-tiles">
        ${t(nf(A.ev), "Pacientes evaluados", multi ? "Suma de registros mensuales" : `${A.n} unidad(es) reportan`, C.azul)}
        ${t(nf(A.ing), "LPP al ingreso", A.ev ? pc(A.ing / A.ev * 100) + " de los evaluados" : "", C.morado)}
        ${t(nf(A.intra), "Nuevas LPP intrahosp.", A.nLes ? `${nf(A.les)} lesión(es)${A.nLes < A.n ? ` · dato en ${A.nLes}/${A.n}` : ""}` : "pacientes · lesiones s/d", C.amarillo)}
        ${t(A.prevNA ? `<span class="lpx-na">Solo mensual</span>` : pc(A.prev), "Prevalencia", A.prevNA ? "Se calcula por mes" : "Con alguna LPP ÷ evaluados", C.morado, A.prevNA ? "" : deltaChip(A.prev, Ap && Ap.prev, true))}
        ${t(pc(A.lib), "Libres de nuevas LPP", "100 − incidencia", C.verde, deltaChip(A.lib, Ap && Ap.lib, false))}
        ${t(`${A.n}`, "Registros de unidad", A.pend ? `${A.pend} pendiente(s) de validación` : "Todos validados", A.pend ? C.amarillo : C.teal)}
      </div>
    </div>
    <p class="lpx-src">Semáforo: ${esc(cfg.fuente)} · verde ≤ ${pc(cfg.meta)} · amarillo hasta ${pc(lim)} · rojo sobre ${pc(lim)}${cfg.margenDef ? " (margen inicial de 2 pp)" : ""} · Período: <b>${esc(keyLabel(K))}</b></p>`;
  }

  /* ---------- Gráficos SVG interactivos ---------- */
  function trendSVG(pts, cfg, wide) {
    // pts: [{k, v, n, d}]
    const w = wide ? 1100 : 720, h = wide ? 250 : 230, pl = 40, pr = 26, pt = 16, pb = 34, iw = w - pl - pr, ih = h - pt - pb;
    const vals = pts.map(p => p.v).filter(v => v != null);
    const maxY = Math.max(cfg.meta + cfg.umbral + 2, Math.ceil((Math.max(0, ...vals) * 1.25) / 2) * 2);
    const x = i => pl + (pts.length <= 1 ? iw / 2 : iw * i / (pts.length - 1));
    const y = v => pt + ih - ih * v / maxY;
    const band = (a, b, c) => `<rect x="${pl}" y="${y(Math.min(b, maxY))}" width="${iw}" height="${Math.max(0, y(a) - y(Math.min(b, maxY)))}" fill="${c}" opacity=".09"/>`;
    const ticks = [0, maxY / 4, maxY / 2, maxY * 3 / 4, maxY].map(v => `<line x1="${pl}" x2="${w - pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--chart-grid,#eef2f8)"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">${r1(v)}%</text>`).join("");
    const seg = []; let cur = [];
    pts.forEach((p, i) => { if (p.v == null) { if (cur.length) seg.push(cur); cur = []; } else cur.push([x(i), y(p.v)]); });
    if (cur.length) seg.push(cur);
    const lines = seg.map(s => `<polyline points="${s.map(q => q.join(",")).join(" ")}" fill="none" stroke="${C.azul}" stroke-width="2.6" stroke-linejoin="round"/>`).join("");
    const dots = pts.map((p, i) => p.v == null
      ? `<g class="lpx-pt"><title>${esc(keyLabel(p.k))}: sin datos</title><text x="${x(i)}" y="${y(0) - 4}" text-anchor="middle" font-size="10" fill="${C.sd}">s/d</text></g>`
      : `<g class="lpx-pt"><title>${esc(keyLabel(p.k))}\nIncidencia ${pc(p.v)} (${p.n}/${p.d})\n${SEM_LAB[semDe(p.v, cfg)]}</title><circle cx="${x(i)}" cy="${y(p.v)}" r="5" fill="${C[semDe(p.v, cfg)]}" stroke="#fff" stroke-width="1.6"/><text x="${x(i)}" y="${y(p.v) - 9}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${C[semDe(p.v, cfg)]}" paint-order="stroke" stroke="#fff" stroke-width="3">${r1(p.v).toString().replace(".", ",")}</text></g>`).join("");
    const xl = pts.map((p, i) => `<text x="${x(i)}" y="${h - 12}" text-anchor="middle" font-size="10" fill="var(--text-2)">${esc(keyShort(p.k))}</text>`).join("");
    const meta = `<line x1="${pl}" x2="${w - pr}" y1="${y(cfg.meta)}" y2="${y(cfg.meta)}" stroke="${C.verde}" stroke-width="1.6" stroke-dasharray="6 4"/><text x="${w - pr}" y="${y(cfg.meta) - 5}" text-anchor="end" font-size="10" font-weight="700" fill="${C.verde}">Meta ${pc(cfg.meta)}</text>`;
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" class="lpx-svg" role="img" aria-label="Tendencia de incidencia">${band(0, cfg.meta, C.verde)}${band(cfg.meta, cfg.meta + cfg.umbral, C.amarillo)}${band(cfg.meta + cfg.umbral, maxY, C.rojo)}${ticks}${meta}${lines}${dots}${xl}</svg>`;
  }
  function barsHTML(items, opts) {
    // items: [{l, v, c, sub, data}] v en %, o conteo si opts.count
    if (!items.length) return `<p class="lpx-empty">Sin datos</p>`;
    const max = opts.count ? Math.max(1, ...items.map(i => i.v || 0)) : Math.max(opts.meta != null ? opts.meta + (opts.umbral || 0) + 1 : 1, ...items.map(i => i.v || 0)) * 1.08;
    const mk = opts.meta != null ? `<span class="lpx-hb__meta" style="left:${opts.meta / max * 100}%" title="Meta ${pc(opts.meta)}"></span>` : "";
    return `<div class="lpx-hb">${items.map(i => `<div class="lpx-hb__r${opts.click ? " is-click" : ""}"${opts.click ? ` data-uclick="${esc(i.l)}"` : ""} title="${esc(i.tip || "")}">
      <div class="lpx-hb__l">${esc(i.l)}</div>
      <div class="lpx-hb__t"><span class="lpx-hb__f" style="width:${i.v == null ? 0 : Math.max(1.5, i.v / max * 100)}%;background:${i.c}"></span>${mk}</div>
      <div class="lpx-hb__v">${i.v == null ? "s/d" : opts.count ? nf(i.v) : pc(i.v)}${i.sub ? `<small>${esc(i.sub)}</small>` : ""}</div></div>`).join("")}</div>`;
  }
  function colsSVG(pts, opts) {
    // columnas divergentes (desviación respecto de la meta) o conteos
    const w = 720, h = 200, pl = 40, pr = 10, pt = 14, pb = 32, iw = w - pl - pr, ih = h - pt - pb;
    const vals = pts.map(p => p.v).filter(v => v != null);
    if (!vals.length) return `<p class="lpx-empty">Sin datos</p>`;
    const mx = Math.max(1, ...vals.map(Math.abs)) * 1.2;
    const div = opts.diverge;
    const zero = div ? pt + ih / 2 : pt + ih;
    const scale = div ? (ih / 2) / mx : ih / mx;
    const bw = Math.min(46, iw / pts.length * 0.62);
    const xc = i => pl + iw * (i + 0.5) / pts.length;
    const bars = pts.map((p, i) => {
      if (p.v == null) return `<g><title>${esc(keyLabel(p.k))}: sin datos</title><text x="${xc(i)}" y="${zero - 4}" text-anchor="middle" font-size="10" fill="${C.sd}">s/d</text></g>`;
      const hh = Math.abs(p.v) * scale, yy = p.v >= 0 ? zero - hh : zero;
      const col = div ? (p.v <= 0 ? C.verde : p.v <= opts.umbral ? C.amarillo : C.rojo) : (opts.color || C.morado);
      const lab = div ? pp(p.v) : nf(p.v);
      return `<g class="lpx-pt"><title>${esc(keyLabel(p.k))}\n${esc(p.tip || lab)}</title><rect x="${xc(i) - bw / 2}" y="${yy}" width="${bw}" height="${Math.max(1, hh)}" rx="4" fill="${col}"/><text x="${xc(i)}" y="${p.v >= 0 ? yy - 4 : yy + hh + 12}" text-anchor="middle" font-size="10" font-weight="700" fill="${col}">${lab}</text></g>`;
    }).join("");
    const xl = pts.map((p, i) => `<text x="${xc(i)}" y="${h - 10}" text-anchor="middle" font-size="10" fill="var(--text-2)">${esc(keyShort(p.k))}</text>`).join("");
    const axis = `<line x1="${pl}" x2="${w - pr}" y1="${zero}" y2="${zero}" stroke="${div ? C.verde : "var(--line,#d9e2ec)"}" stroke-width="${div ? 1.6 : 1}"${div ? ' stroke-dasharray="6 4"' : ""}/>${div ? `<text x="${pl - 6}" y="${zero + 4}" text-anchor="end" font-size="10" font-weight="700" fill="${C.verde}">Meta</text>` : ""}`;
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" class="lpx-svg" role="img" aria-label="${esc(opts.aria || "Gráfico")}">${axis}${bars}${xl}</svg>`;
  }
  // Series de períodos consecutivos (calendario) hasta K
  function serieKeys(K, n) { const out = [K]; while (out.length < n) out.unshift(keyPrev(out[0])); return out; }
  function graficosHTML(base, all, K, cfg) {
    const g = st.g;
    const nT = g === "mes" ? 12 : g === "trim" ? 8 : g === "sem" ? 6 : 5;
    const ks = serieKeys(K, nT);
    const first = ks.findIndex(k => base.some(r => keyDe(r.periodo, g) === k));
    const ksv = first > 0 ? ks.slice(first) : ks;
    const pts = ksv.map(k => { const l = base.filter(r => keyDe(r.periodo, g) === k); if (!l.length) return { k, v: null }; const a = agg(l, g === "mes"); return { k, v: a.inc, n: a.intra, d: a.sin, a }; });
    // Unidades (período K, sin filtro de unidad para comparar)
    const baseU = all.filter(r => (st.pend || esValidado(r)) && keyDe(r.periodo, g) === K);
    const uni = [...new Set(baseU.map(r => r.unidad))].map(un => { const a = agg(baseU.filter(r => r.unidad === un), g === "mes"); return { l: un, v: a.inc, c: C[semDe(a.inc, cfg)], sub: a.inc == null ? "" : `${a.intra}/${a.sin}`, tip: `${un}: ${pc(a.inc)} · ${a.intra} paciente(s) con nuevas LPP de ${a.sin}` }; })
      .sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
    const A = agg(base.filter(r => keyDe(r.periodo, g) === K), g === "mes");
    const catItems = A.nCat ? CATS.map(c => ({ l: c.l, v: A.cats[c.k], c: c.c, sub: A.lesCat ? pc(A.cats[c.k] / A.lesCat * 100) : "", tip: `${c.l}: ${A.cats[c.k]} lesión(es)` })) : [];
    const dispPts = ksv.map(k => { const l = base.filter(r => keyDe(r.periodo, g) === k); const a = agg(l, false); return { k, v: l.length && a.nDisp ? a.lesDisp : null, tip: a.nDisp ? `${a.lesDisp} lesión(es) por dispositivo de ${a.lesDispBase || 0}` : "" }; });
    const dispPct = A.nDisp && A.lesDispBase && !A.dispParcial ? A.lesDisp / A.lesDispBase * 100 : null;
    const devPts = pts.map(p => ({ k: p.k, v: p.v == null ? null : p.v - cfg.meta, tip: p.v == null ? "" : `Incidencia ${pc(p.v)} · ${pp(p.v - cfg.meta)} respecto de la meta` }));
    const cat24 = A.nCat ? A.cats.cat2 + A.cats.cat3 + A.cats.cat4 : null;
    return `<div class="lpx-grid">
      <div class="card lpx-ch lpx-ch--wide"><div class="lpx-ch__h"><h3>Tendencia de la incidencia</h3><span>${esc(G[g].toLowerCase())} a ${esc(G[g].toLowerCase())} · ${esc(st.unidad === "Todas" ? "institucional" : st.unidad)} · pasa el cursor por los puntos</span></div>${trendSVG(pts, cfg, window.innerWidth > 760)}
        <div class="lpx-leg"><span><i style="background:${C.verde}"></i>En meta</span><span><i style="background:${C.amarillo}"></i>En seguimiento</span><span><i style="background:${C.rojo}"></i>Intervención</span><span><i class="lpx-leg__dash"></i>Meta institucional</span></div></div>
      <div class="card lpx-ch"><div class="lpx-ch__h"><h3>Comparación entre unidades</h3><span>${esc(keyLabel(K))} · toca una unidad para filtrar</span></div>${barsHTML(uni, { meta: cfg.meta, umbral: cfg.umbral, click: true })}</div>
      <div class="card lpx-ch"><div class="lpx-ch__h"><h3>Lesiones por categoría</h3><span>${A.nCat ? `${nf(A.lesCat)} lesión(es) ${A.catParcial ? "identificadas" : "nuevas clasificadas"}${cat24 != null ? ` · ${nf(cat24)} categoría II–IV` : ""} · <b class="lpx-car lpx-car--${A.catParcial ? "p" : "c"}">Caracterización ${A.catParcial ? "parcial" : "completa"}</b>` : "Lesiones nuevas intrahospitalarias · Sin información"}</span></div>${A.nCat ? barsHTML(catItems, { count: true }) : `<p class="lpx-empty">Sin información: los registros del período no tienen desglose por categoría.</p>`}${A.catParcial ? `<p class="lpx-ley">${esc(LEY_PARCIAL)}.</p>` : ""}${A.nCat && A.nCat < A.n ? `<p class="lpx-note">Con desglose: ${A.nCat} de ${A.n} registro(s).</p>` : ""}</div>
      <div class="card lpx-ch"><div class="lpx-ch__h"><h3>LPP relacionadas con dispositivos médicos</h3><span>${esc(keyLabel(K))}</span></div>
        ${A.nDisp ? `<div class="lpx-disp"><div><b style="color:${C.morado}">${nf(A.lesDisp)}</b><span>lesiones por dispositivo</span></div><div><b>${dispPct == null ? "Parcial" : pc(dispPct)}</b><span>${dispPct == null ? "sin total completo de lesiones" : "de las lesiones nuevas"}</span></div><div><b>${A.nPacDisp ? nf(A.pacDisp) : "—"}</b><span>pacientes afectados</span></div></div>${colsSVG(dispPts, { color: C.morado, aria: "Lesiones por dispositivo" })}` : `<p class="lpx-empty">Sin datos de dispositivos médicos en el período.</p>`}</div>
      <div class="card lpx-ch"><div class="lpx-ch__h"><h3>Evolución respecto de la meta</h3><span>puntos porcentuales sobre (rojo/naranjo) o bajo (verde) la meta de ${pc(cfg.meta)}</span></div>${colsSVG(devPts, { diverge: true, umbral: cfg.umbral, aria: "Desviación respecto de la meta" })}</div>
    </div>`;
  }

  /* ---------- Tabla de registros ---------- */
  function registrosHTML(all, K, cfg) {
    const u = ui();
    let list = all.filter(r => st.unidad === "Todas" || r.unidad === st.unidad);
    list = list.slice().sort((a, b) => String(b.periodo).localeCompare(String(a.periodo)) || String(a.unidad).localeCompare(String(b.unidad)));
    const porMes = {}; list.forEach(r => { (porMes[r.periodo] = porMes[r.periodo] || []).push(r); });
    const rows = Object.keys(porMes).sort().reverse().map(m => `<tr class="lpx-tg"><td colspan="11">${esc(keyLabel(m))}</td></tr>` + porMes[m].map(r => {
      const c = calc(r), v = validar(r, r.id), err = v.errores.length;
      const sem = semDe(c.inc, cfg), pr = planResumen(r);
      const est = err ? `<span class="lpx-st lpx-st--warn" title="${esc(v.errores.join(" "))}">⚠️ Pendiente de validación</span>`
        : esValidado(r) ? `<span class="lpx-st lpx-st--ok" title="${esc(esHistorico(r) ? "Registro previo a esta versión, ya consolidado" : "Validado por " + (r.validadoPor || "—") + " · " + u.fechaCL(r.validadoEn))}">✓ Validado${esHistorico(r) ? " · histórico" : ""}</span>`
        : `<span class="lpx-st lpx-st--pend">Pendiente de validación</span>`;
      const cat24 = c.hayCat ? (num(r.cat2) || 0) + (num(r.cat3) || 0) + (num(r.cat4) || 0) : null;
      return `<tr>
        <td class="l"><b>${esc(r.unidad || "—")}</b>${!esValidado(r) || err ? `<div>${est}</div>` : ""}${r.observaciones || r.brechas ? `<div class="lpx-obs" title="${esc([r.observaciones, r.brechas && "Brechas: " + r.brechas].filter(Boolean).join(" · "))}">💬 ${esc(String(r.observaciones || r.brechas).slice(0, 60))}${String(r.observaciones || r.brechas).length > 60 ? "…" : ""}</div>` : ""}</td>
        <td>${nf(c.ev)}</td><td>${nf(c.ing)}</td>
        <td><b>${nf(c.intra)}</b></td>
        <td>${cat24 == null ? "—" : nf(cat24)}${c.car !== "Sin información" ? `<small class="lpx-sub">${c.car === "Parcial" ? "parcial" : "completa"}</small>` : ""}</td><td>${c.lesDisp == null ? "—" : nf(c.lesDisp)}</td>
        <td><span class="lpx-pill" style="--pc:${C[sem]}">${c.inc == null ? (err ? "Pendiente" : "Sin datos") : pc(c.inc)}</span></td>
        <td>${c.prev == null ? "—" : pc(c.prev)}</td>
        <td>${c.les != null ? `<b>${nf(c.les)}</b>${c.car === "Parcial" ? `<small class="lpx-sub">registro parcial</small>` : ""}` : c.hayCat ? `<b>${nf(c.catSum)}</b><small class="lpx-sub">identificadas</small>` : `<span class="lpx-nd">Sin información</span>`}</td>
        <td>${pr ? `<button class="lpx-plan${pr.venc ? " is-venc" : pr.abiertos ? "" : " is-ok"}" data-lplan="${r.id}">${pr.venc ? "⏰ " : pr.abiertos ? "🛠️ " : "✓ "}${pr.n} acción(es)${pr.venc ? ` · ${pr.venc} vencida(s)` : pr.abiertos ? "" : " · cerrado"}</button>` : `<button class="lpx-plan is-none" data-lplan="${r.id}">+ Plan</button>`}</td>
        <td class="nowrap">${!esValidado(r) && !err ? `<button class="btn btn--primary btn--sm" data-lval="${r.id}" title="Validar y consolidar">✓ Validar</button> ` : ""}${esValidado(r) && !esHistorico(r) ? `<button class="btn-icon" data-lreab="${r.id}" title="Reabrir para corregir">↺</button>` : ""}<button class="btn-icon" data-led="${r.id}" title="Editar">✏️</button><button class="btn-icon" data-ldel="${r.id}" title="Eliminar">🗑️</button></td></tr>`;
    }).join("")).join("");
    return `<div class="card lpx-reg">
      <div class="lpx-ch__h lpx-ch__h--row"><div><h3>Registros mensuales por unidad</h3><span>Historial completo, del mes más reciente al más antiguo · Pacientes afectados ≠ total de lesiones</span></div></div>
      ${list.length ? `<div style="overflow-x:auto"><table class="tbl lpx-tbl"><thead><tr>
        <th class="l">Unidad</th><th>Evaluados</th><th>LPP al ingreso</th><th>Nuevas LPP<small class="lpx-sub">pacientes</small></th><th>Cat. II–IV<small class="lpx-sub">lesiones</small></th><th>Por dispositivo<small class="lpx-sub">lesiones</small></th><th>Incidencia</th><th>Prevalencia</th><th>Total lesiones<small class="lpx-sub">del período</small></th><th>Plan de mejora</th><th></th>
      </tr></thead><tbody>${rows}</tbody></table></div>` : u.empty("Sin registros para el filtro.", "Agrega el registro mensual de cada unidad.", "🩹")}
    </div>`;
  }

  /* ---------- Resumen de planes ---------- */
  function planesHTML(all) {
    const filas = [];
    all.filter(r => st.unidad === "Todas" || r.unidad === st.unidad).forEach(r => planesDe(r).forEach((p, i) => filas.push({ r, p, i })));
    if (!filas.length) return "";
    const abiertas = filas.filter(f => !f.p.cerrado);
    const cnt = k => filas.filter(k).length;
    const EC = { Pendiente: C.sd, "En curso": C.azul, Cumplida: C.verde, "No cumplida": C.rojo };
    const list = abiertas.sort((a, b) => String(a.p.fecha || "9").localeCompare(String(b.p.fecha || "9"))).slice(0, 12);
    return `<div class="card lpx-pl">
      <div class="lpx-ch__h"><h3>Ciclos de mejora</h3><span>Acciones asociadas a los resultados mensuales</span></div>
      <div class="lpx-plk"><div><b>${abiertas.length}</b><span>abiertas</span></div><div><b style="color:${C.azul}">${cnt(f => !f.p.cerrado && f.p.estado === "En curso")}</b><span>en curso</span></div><div><b style="color:${C.rojo}">${cnt(f => planVencido(f.p))}</b><span>vencidas</span></div><div><b style="color:${C.verde}">${cnt(f => f.p.cerrado)}</b><span>ciclos cerrados</span></div></div>
      ${list.length ? `<div style="overflow-x:auto"><table class="tbl lpx-tbl"><thead><tr><th class="l">Brecha / acción</th><th>Unidad · mes</th><th>Responsable</th><th>Fecha</th><th>Avance</th><th>Estado</th><th></th></tr></thead><tbody>
        ${list.map(f => `<tr><td class="l"><b>${esc(f.p.accion || "—")}</b><div class="lpx-sub">${esc(f.p.brecha || "")}</div></td><td>${esc(f.r.unidad)}<div class="lpx-sub">${esc(keyLabel(f.r.periodo))}</div></td><td>${esc(f.p.responsable || "—")}</td>
          <td${planVencido(f.p) ? ` style="color:${C.rojo};font-weight:700"` : ""}>${f.p.fecha ? ui().fechaCL(f.p.fecha) : "—"}${planVencido(f.p) ? "<div class='lpx-sub'>vencida</div>" : ""}</td>
          <td><div class="lpx-prog"><span style="width:${num(f.p.avance) || 0}%"></span></div><small>${num(f.p.avance) || 0}%</small></td>
          <td><b style="color:${EC[f.p.estado] || C.sd}">${esc(f.p.estado || "Pendiente")}</b></td><td><button class="btn-icon" data-lplan="${f.r.id}" title="Abrir plan">📋</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="lpx-empty" style="color:${C.verde}">Todos los ciclos de mejora están cerrados.</p>`}
    </div>`;
  }

  /* ---------- Tarjeta de vínculo con Indicadores ---------- */
  function vinculoHTML(cfg) {
    const V = vinculoEstado();
    const ind = V.ind;
    const M = modoFicha(ind);
    const info = V.v || {};
    let estado, cls, btn = "";
    if (V.activo) { estado = `Vinculado con «${esc(ind.nombre)}». Los resultados validados se transfieren solos a la ficha (sin doble registro).`; cls = "ok";
      btn = `<button class="btn btn--ghost btn--sm" id="lpx-sync">🔄 Actualizar ahora</button> <button class="btn btn--ghost btn--sm" id="lpx-unlink">Desvincular</button>`; }
    else if (V.suspendido) { estado = `Vínculo <b>suspendido</b>: la ficha «${esc(ind.nombre)}» cambió o su fórmula no es compatible. No se transfieren resultados hasta revisarla.`; cls = "warn";
      btn = M.modo === "modulo" || M.modo === "nquire" ? `<button class="btn btn--primary btn--sm" id="lpx-link">Revisar y volver a vincular</button> ` : "";
      btn += `<button class="btn btn--ghost btn--sm" id="lpx-unlink">Desvincular</button>`; }
    else if (!ind) { estado = "No existe un indicador de incidencia de LPP en el registro oficial. Créalo en Indicadores UBPC para vincularlo."; cls = "nd"; }
    else if (M.modo === "otro") { estado = `«${esc(ind.nombre)}»: ${esc(M.txt)}`; cls = "warn"; }
    else { estado = `Puedes vincular «${esc(ind.nombre)}» para que reciba los resultados validados de este registro.`; cls = "nd";
      btn = `<button class="btn btn--primary btn--sm" id="lpx-link">🔗 Revisar compatibilidad y vincular</button>`; }
    const o = info.omit || {};
    // Registros validados a los que les faltan los datos que pide la ficha (p. ej. NQUIRE: pacientes II–IV y egresados).
    const falt = V.activo ? S().all(COL).filter(r => esValidado(r) && !numDenVinculo(r, M.modo)).sort((a, b) => String(b.periodo).localeCompare(String(a.periodo))) : [];
    const faltHTML = falt.length ? `<div class="lpx-falt"><p><b>Para transferir el resultado a la ficha faltan datos en ${falt.length} registro(s).</b> ${M.modo === "nquire" ? "Completa en cada uno «Pacientes con nuevas LPP categoría II–IV» y «Pacientes egresados del mes» (sección «Datos para la fórmula NQUIRE» del formulario). Al guardar y validar, el resultado se transfiere solo." : "Revisa que tengan pacientes evaluados, LPP al ingreso y nuevas LPP."}</p>
      <div class="lpx-falt__l">${falt.slice(0, 24).map(r => { const c = calc(r); const miss = M.modo === "nquire" ? [c.pac24 == null && "pacientes II–IV", (c.egr == null || c.egr === 0) && "egresados", c.pac24 != null && c.egr > 0 && c.pac24 > c.egr && "II–IV supera egresados"].filter(Boolean).join(" y ") : "datos del registro"; return `<button class="lpx-falt__b" data-led="${r.id}" title="Completar ${esc(miss)}">✏️ ${esc(r.unidad || "—")} · ${esc(keyShort ? keyShort(r.periodo) : r.periodo)}<small>falta ${esc(miss)}</small></button>`; }).join("")}${falt.length > 24 ? `<span class="lpx-note">y ${falt.length - 24} más…</span>` : ""}</div></div>` : "";
    return `<div class="card lpx-vin lpx-vin--${cls}">
      <div class="lpx-ch__h lpx-ch__h--row"><div><h3>🔗 Integración con Indicadores UBPC</h3><span>Ficha técnica del indicador de incidencia de LPP</span></div><div>${btn}</div></div>
      <p class="lpx-vin__e">${estado}</p>
      ${ind ? `<div class="lpx-vin__g"><div><small>Fórmula de la ficha</small><p>${esc(ind.formula || "Sin fórmula registrada")}</p></div><div><small>${M.modo === "nquire" ? "Cálculo que se transfiere" : "Fórmula de este registro"}</small><p>${esc(M.modo === "nquire" ? `(${M.num} ÷ ${M.den}) × 100` : MOD_FORMULA)}</p></div></div>
      <p class="lpx-note">${esc(M.txt)}</p>` : ""}
      ${V.activo && info.ultimaSync ? `<p class="lpx-note">Última actualización: ${esc(ui().fechaCL(info.ultimaSync))} · ${info.transferidos || 0} resultado(s) transferidos${o.pendientes ? ` · ${o.pendientes} pendientes de validación (no se transfieren)` : ""}${o.faltan ? ` · ${o.faltan} sin los datos que pide la ficha` : ""}${o.conflicto ? ` · ${o.conflicto} omitidos porque la ficha ya tiene ese mes registrado a mano` : ""}.</p>` : ""}
      ${faltHTML}
    </div>`;
  }

  /* ---------- Eventos ---------- */
  function bind(box, all, keys) {
    const re = () => render(box);
    const q = s => box.querySelector(s);
    box.querySelectorAll("[data-g]").forEach(b => b.onclick = () => {
      const old = st.key; st.g = b.dataset.g;
      // conserva el período: toma el que contiene el último mes del período anterior
      const m = old && /^(\d{4})-(\d{2})$/.test(old) ? old : null;
      st.key = m ? keyDe(m, st.g) : null; re(); });
    q("#lpx-key") && (q("#lpx-key").onchange = e => { st.key = e.target.value; re(); });
    q("#lpx-uni").onchange = e => { st.unidad = e.target.value; re(); };
    q("#lpx-pend").onchange = e => { st.pend = e.target.checked; re(); };
    q("#lpx-new").onclick = () => formRegistro(null, re);
    // Bloque de análisis mensual existente (se conserva)
    q("#epa-per") && (q("#epa-per").onchange = e => { st.key = e.target.value; re(); });
    q("#epa-metas") && (q("#epa-metas").onclick = () => U.ntUtil.epiMetasForm(re));
    q("#lpx-xls").onclick = () => exportar();
    q("#lpx-pdf").onclick = () => informePDF();
    box.querySelectorAll("[data-uclick]").forEach(el => el.onclick = () => { st.unidad = el.dataset.uclick; re(); });
    box.querySelectorAll("[data-led]").forEach(b => b.onclick = () => formRegistro(S().get(COL, b.dataset.led), re));
    box.querySelectorAll("[data-lplan]").forEach(b => b.onclick = () => planModal(S().get(COL, b.dataset.lplan), re));
    box.querySelectorAll("[data-lval]").forEach(b => b.onclick = () => validarRegistro(S().get(COL, b.dataset.lval), re));
    box.querySelectorAll("[data-lreab]").forEach(b => b.onclick = () => ui().modal({
      title: "Reabrir registro", body: `<p class="narrativo">El registro vuelve a <b>pendiente de validación</b> para corregirlo. Mientras tanto no se usa en los resultados consolidados ni en la ficha del indicador.</p>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>Reabrir</button>`,
      onMount(m) { m.querySelector("[data-ok]").onclick = () => { S().update(COL, b.dataset.lreab, { estado: "Pendiente de validación" }); autoSync(); ui().closeModal(); re(); }; } }));
    box.querySelectorAll("[data-ldel]").forEach(b => b.onclick = () => ui().confirmDelete("¿Eliminar este registro mensual de LPP y su plan de mejora? Esta acción no se puede deshacer.", () => { S().remove(COL, b.dataset.ldel); autoSync(); re(); }));
    q("#lpx-link") && (q("#lpx-link").onclick = () => vincularModal(re));
    q("#lpx-sync") && (q("#lpx-sync").onclick = () => { sincronizar(false); re(); });
    q("#lpx-unlink") && (q("#lpx-unlink").onclick = () => ui().modal({
      title: "Desvincular la ficha", body: `<p class="narrativo">La ficha deja de recibir resultados de este registro. Las mediciones ya transferidas <b>se conservan</b> en la ficha.</p>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>Desvincular</button>`,
      onMount(m) { m.querySelector("[data-ok]").onclick = () => { S().setConfig("epi.vinculo", null); ui().closeModal(); re(); }; } }));
  }

  function validarRegistro(r, done) {
    const u = ui();
    const v = validar(r, r.id);
    if (v.errores.length) { u.toast("Corrige los datos antes de validar", "danger"); return; }
    const c = calc(r);
    u.modal({
      title: "Validar registro · " + r.unidad + " · " + keyLabel(r.periodo),
      body: `<p class="narrativo">Al validar, el resultado se <b>consolida</b>: entra a los acumulados, los informes y (si está vinculada) a la ficha del indicador.</p>
        <div class="lpx-prev"><div><small>Evaluados</small><b>${nf(c.ev)}</b></div><div><small>LPP al ingreso</small><b>${nf(c.ing)}</b></div><div><small>Nuevas LPP</small><b>${nf(c.intra)} pac. · ${c.les == null ? "s/d" : nf(c.les)} les.</b></div><div><small>Incidencia</small><b>${pc(c.inc)}</b></div></div>
        ${v.avisos.length ? `<ul class="lpx-av">${v.avisos.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>✓ Validar y consolidar</button>`,
      onMount(m) { m.querySelector("[data-ok]").onclick = () => {
        S().update(COL, r.id, { estado: "Validado", validadoPor: (U.auth && U.auth.current && U.auth.current() && U.auth.current().nombre) || "", validadoEn: new Date().toISOString() });
        autoSync(); u.closeModal(); u.toast("Registro validado", "ok"); done(); }; }
    });
  }

  /* ---------- Formulario de registro mensual ---------- */
  function formRegistro(rec, done) {
    const u = ui();
    const hoy = new Date(), mesAct = hoy.getFullYear() + "-" + String(hoy.getMonth() + 1).padStart(2, "0");
    const v = k => rec && rec[k] != null ? rec[k] : "";
    const n = (k, hint) => ({ name: k, label: LAB[k], type: "number", attrs: 'min="0" step="1" inputmode="numeric"', value: v(k), hint });
    const sec = t => `<h4 class="lpx-fs">${t}</h4>`;
    const VV = vinculoEstado(); const nqVinc = !!(VV.activo && VV.M && VV.M.modo === "nquire");
    const body = `<p class="card__hint" style="margin:0 0 .5rem">Registra <b>pacientes únicos</b> del mes (cada paciente se cuenta una vez, aunque tenga varias lesiones) y, aparte, el <b>número total de lesiones</b>.</p>`
      + sec("1. Mes y unidad") + u.formHTML([
        { name: "periodo", label: "Mes evaluado", type: "month", required: true, value: rec ? rec.periodo : mesAct, attrs: `max="${mesAct}"` },
        { name: "unidad", label: "Unidad clínica", type: "select", options: U.data.CAT.unidades.filter(x => !/todas/i.test(x)), required: true, placeholder: "Seleccionar…", value: v("unidad") }], {})
      + sec("2. Pacientes") + u.formHTML([
        n("evaluados", "Pacientes distintos evaluados en el mes."), n("lppIngreso", "Ya traían una LPP al ingresar a la unidad."),
        n("lppIntra", "Pacientes (no lesiones) que desarrollaron una o más LPP nuevas en la unidad.")], {})
      + sec("3. Lesiones nuevas intrahospitalarias") + u.formHTML([
        n("lesionesIntra", "Opcional. Total de lesiones de esos pacientes (uno puede tener varias). Déjalo vacío si no hay registro completo: quedará «Sin información»."),
        { name: "caracterizacion", label: "Caracterización de las lesiones", type: "select", options: CARACT, value: rec ? caractDe(rec) : "Sin información", hint: "Se sugiere sola según lo que registres; cámbiala si corresponde. «Parcial»: solo las lesiones identificadas en los registros disponibles." },
        n("cat1"), n("cat2"), n("cat3"), n("cat4"), n("catNE"), n("catTPI"),
        n("lesDispositivo", "De las lesiones nuevas, cuántas se relacionan con dispositivos médicos."), n("pacDispositivo")], {})
      + `<details class="lpx-det"${v("pacIntraII_IV") !== "" || v("egresados") !== "" || nqVinc ? " open" : ""}><summary>Datos para la fórmula NQUIRE ${nqVinc ? "<b>(necesarios para la ficha del indicador)</b>" : "(opcional)"}</summary>${nqVinc ? `<p class="lpx-note" style="margin:.2rem 0 .4rem">La ficha vinculada calcula (pacientes con nuevas LPP II–IV ÷ egresados) × 100: sin estos dos datos el resultado del mes no se transfiere.</p>` : ""}` + u.formHTML([
        n("pacIntraII_IV", "Pacientes con una o más LPP nuevas categoría II a IV."), n("egresados", "Pacientes que egresaron de la unidad en el mes.")], {}) + `</details>`
      + sec("4. Observaciones") + u.formHTML([
        { name: "observaciones", label: "Observaciones del mes", type: "textarea", full: true, value: v("observaciones"), hint: "Las brechas y acciones de mejora se registran en «Plan de mejora», desde la tabla de registros." }], {})
      + `<div class="lpx-live" id="lpx-live"></div>`;
    u.modal({
      title: rec ? "Editar registro mensual de LPP" : "Nuevo registro mensual de LPP", wide: true, body,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button>${rec && esValidado(rec) && !esHistorico(rec) ? "" : `<button class="btn btn--ghost" data-save="pend">Guardar como pendiente</button>`}<button class="btn btn--primary" data-save="val">Guardar y validar</button>`,
      onMount(m) {
        const live = m.querySelector("#lpx-live");
        const selCar = m.querySelector('[name="caracterizacion"]');
        let carManual = !!(rec && CARACT.includes(rec.caracterizacion));
        // Un registro marcado «Completa» con menos lesiones que pacientes se reabre como sugerencia automática («Parcial»).
        if (carManual && rec.caracterizacion === "Completa" && num(rec.lesionesIntra) != null && num(rec.lppIntra) != null && num(rec.lesionesIntra) < num(rec.lppIntra)) carManual = false;
        if (selCar) selCar.addEventListener("change", () => { carManual = true; });
        const upd = () => {
          if (selCar && !carManual) { const d0 = u.readForm(m); const c0 = calc(Object.assign({}, d0, { caracterizacion: "" })); selCar.value = c0.car; }
          const d = u.readForm(m); const c = calc(d); const val = validar(d, rec && rec.id); const cfg = semCfg(); const sem = semDe(c.inc, cfg);
          live.innerHTML = `<div class="lpx-prev"><div><small>Ingresan sin LPP</small><b>${nf(c.sin)}</b></div><div><small>Incidencia</small><b style="color:${C[sem]}">${val.errores.length && c.inc == null ? "Pendiente" : pc(c.inc)}</b></div><div><small>Prevalencia</small><b>${pc(c.prev)}</b></div><div><small>Libres de nuevas LPP</small><b>${pc(c.lib)}</b></div><div><small>Lesiones por categoría</small><b${c.car === "Completa" && c.hayCat && c.les != null && c.catSum !== c.les ? ` style="color:${C.rojo}"` : ""}>${c.hayCat ? c.catSum + (c.les != null ? " / " + c.les : "") : "—"}</b><small>${esc(c.car)}</small></div></div>`
            + (val.errores.length ? `<ul class="lpx-err">${val.errores.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="lpx-ok">✓ Datos consistentes</p>`)
            + (val.avisos.length ? `<ul class="lpx-av">${val.avisos.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
        };
        m.addEventListener("input", upd); m.addEventListener("change", upd); upd();
        m.querySelectorAll("[data-save]").forEach(btn => btn.onclick = () => {
          const d = u.readForm(m);
          const val = validar(d, rec && rec.id);
          if (val.errores.length) { u.toast("Revisa los datos marcados en rojo", "danger"); return; }
          NUMS.forEach(k => { d[k] = d[k] === "" || d[k] == null ? "" : Number(d[k]); });
          if (btn.dataset.save === "val") Object.assign(d, { estado: "Validado", validadoPor: (U.auth && U.auth.current && U.auth.current() && U.auth.current().nombre) || "", validadoEn: new Date().toISOString() });
          else d.estado = "Pendiente de validación";
          if (rec) S().update(COL, rec.id, d); else S().insert(COL, Object.assign(d, { planes: [] }));
          autoSync(); u.closeModal(); u.toast(btn.dataset.save === "val" ? "Registro guardado y validado" : "Registro guardado: pendiente de validación", "ok"); done();
        });
      }
    });
  }

  /* ---------- Plan de mejora de un resultado mensual ---------- */
  function planModal(rec, done) {
    const u = ui();
    if (!rec) return;
    const c = calc(rec), cfg = semCfg(), sem = semDe(c.inc, cfg);
    const draw = () => {
      const ps = planesDe(S().get(COL, rec.id));
      const EC = { Pendiente: C.sd, "En curso": C.azul, Cumplida: C.verde, "No cumplida": C.rojo };
      return `<div class="lpx-pm__h"><div><small>Resultado</small><b style="color:${C[sem]}">${pc(c.inc)}</b><span class="lpx-sem" style="background:${C[sem]}">${SEM_LAB[sem]}</span></div>
          <div><small>Nuevas LPP</small><b>${nf(c.intra)} pac. · ${c.les == null ? "s/d" : nf(c.les)} les.</b></div>${rec.brechas ? `<div class="lpx-pm__b"><small>Brechas registradas</small><p>${esc(rec.brechas)}</p></div>` : ""}</div>
        ${ps.length ? ps.map((p, i) => `<div class="lpx-pa${p.cerrado ? " is-closed" : ""}">
          <div class="lpx-pa__t"><b>${esc(p.accion || "—")}</b><span style="color:${EC[p.estado] || C.sd}">${esc(p.estado || "Pendiente")}${p.cerrado ? " · ciclo cerrado" : ""}</span></div>
          <div class="lpx-pa__m">Brecha: ${esc(p.brecha || "—")} · Responsable: ${esc(p.responsable || "—")} · Fecha: <span${planVencido(p) ? ` style="color:${C.rojo};font-weight:700"` : ""}>${p.fecha ? u.fechaCL(p.fecha) : "—"}${planVencido(p) ? " (vencida)" : ""}</span></div>
          <div class="lpx-pa__p"><div class="lpx-prog"><span style="width:${num(p.avance) || 0}%"></span></div><small>${num(p.avance) || 0}%</small>${p.evaluacion && p.evaluacion !== "Pendiente de evaluar" ? `<span class="lpx-ev">Evaluación: ${esc(p.evaluacion)}</span>` : ""}</div>
          ${p.evaluacionNota || p.cierreNota ? `<div class="lpx-pa__m">${p.evaluacionNota ? "📝 " + esc(p.evaluacionNota) : ""}${p.cierreNota ? " · Cierre: " + esc(p.cierreNota) : ""}</div>` : ""}
          <div class="lpx-pa__a"><button class="btn btn--ghost btn--sm" data-pe="${i}">Editar</button> <button class="btn btn--ghost btn--sm" data-pd="${i}">Eliminar</button></div></div>`).join("")
        : `<p class="lpx-empty">Este resultado aún no tiene acciones de mejora.</p>`}`;
    };
    u.modal({
      title: "Plan de mejora · " + rec.unidad + " · " + keyLabel(rec.periodo), wide: true,
      body: `<div id="lpx-pm">${draw()}</div>`,
      footer: `<button class="btn btn--ghost" data-close>Cerrar</button><button class="btn btn--primary" data-padd>+ Agregar acción</button>`,
      onMount(m) {
        const wire = () => {
          m.querySelectorAll("[data-pe]").forEach(b => b.onclick = () => accionForm(rec, Number(b.dataset.pe)));
          m.querySelectorAll("[data-pd]").forEach(b => b.onclick = () => u.confirmDelete("¿Eliminar esta acción de mejora?", () => {
            const ps = planesDe(S().get(COL, rec.id)).slice(); ps.splice(Number(b.dataset.pd), 1);
            S().update(COL, rec.id, { planes: ps }); done(); planModal(S().get(COL, rec.id), done); }));
        };
        wire();
        m.querySelector("[data-padd]").onclick = () => accionForm(rec, -1);
      }
    });
    function accionForm(r, idx) {
      const ps = planesDe(S().get(COL, r.id)).slice();
      const p = idx >= 0 ? ps[idx] : { brecha: r.brechas || "", accion: "", estado: "Pendiente", avance: 0, evaluacion: "Pendiente de evaluar" };
      u.modal({
        title: (idx >= 0 ? "Editar" : "Nueva") + " acción de mejora · " + r.unidad, wide: true,
        body: u.formHTML([
          { name: "brecha", label: "Brecha identificada", type: "textarea", full: true, required: true, value: p.brecha || "" },
          { name: "accion", label: "Acción de mejora", type: "textarea", full: true, required: true, value: p.accion || "" },
          { name: "responsable", label: "Responsable", type: "text", required: true, value: p.responsable || "" },
          { name: "fecha", label: "Fecha de cumplimiento", type: "date", required: true, value: p.fecha || "" },
          { name: "estado", label: "Estado de avance", type: "select", options: PLAN_ESTADOS, value: p.estado || "Pendiente" },
          { name: "avance", label: "Avance (%)", type: "number", attrs: 'min="0" max="100" step="5"', value: p.avance != null ? p.avance : 0 },
          { name: "evaluacion", label: "Evaluación de la intervención", type: "select", options: PLAN_EVAL, value: p.evaluacion || "Pendiente de evaluar" },
          { name: "evaluacionNota", label: "Resultado observado tras la intervención", type: "textarea", full: true, value: p.evaluacionNota || "", hint: "Ej.: la incidencia del mes siguiente, auditorías, observaciones." },
          { name: "cerrado", label: "Cierre del ciclo de mejora", type: "select", options: ["Abierto", "Cerrado"], value: p.cerrado ? "Cerrado" : "Abierto" },
          { name: "cierreNota", label: "Conclusión del cierre", type: "textarea", full: true, value: p.cierreNota || "" }
        ], {}),
        footer: `<button class="btn btn--ghost" data-back>Volver</button><button class="btn btn--primary" data-ok>Guardar acción</button>`,
        onMount(mm) {
          mm.querySelector("[data-back]").onclick = () => planModal(S().get(COL, r.id), done);
          mm.querySelector("[data-ok]").onclick = () => {
            const d = u.readForm(mm);
            const av = Number(d.avance);
            if (!String(d.brecha || "").trim() || !String(d.accion || "").trim() || !String(d.responsable || "").trim() || !d.fecha) { u.toast("Completa brecha, acción, responsable y fecha", "danger"); return; }
            if (isNaN(av) || av < 0 || av > 100) { u.toast("El avance debe estar entre 0 y 100%", "danger"); return; }
            const cerrar = d.cerrado === "Cerrado";
            if (cerrar && !/Cumplida|No cumplida/.test(d.estado)) { u.toast("Para cerrar el ciclo, la acción debe estar Cumplida o No cumplida", "danger"); return; }
            if (cerrar && d.evaluacion === "Pendiente de evaluar") { u.toast("Para cerrar el ciclo, evalúa la intervención", "danger"); return; }
            const np = Object.assign({}, p, { brecha: d.brecha, accion: d.accion, responsable: d.responsable, fecha: d.fecha, estado: d.estado,
              avance: d.estado === "Cumplida" ? 100 : av, evaluacion: d.evaluacion, evaluacionNota: d.evaluacionNota, cerrado: cerrar,
              cierreNota: d.cierreNota, fechaCierre: cerrar ? (p.fechaCierre || hoyISO()) : "" });
            if (!np.id) np.id = "pl-" + Date.now().toString(36);
            if (idx >= 0) ps[idx] = np; else ps.push(np);
            S().update(COL, r.id, { planes: ps });
            u.toast("Acción guardada", "ok"); done();
            planModal(S().get(COL, r.id), done);
          };
        }
      });
    }
  }

  /* ---------- Vincular (revisión de compatibilidad) ---------- */
  function vincularModal(done) {
    const u = ui();
    const cands = S().all("indicadores").filter(esIndIncidencia);
    if (!cands.length) { u.toast("No hay un indicador de incidencia de LPP en el registro oficial", "danger"); return; }
    const cur = indVinculable() || cands[0];
    const body = id => {
      const ind = cands.find(i => i.id === id) || cands[0]; const M = modoFicha(ind);
      const ok = M.modo === "modulo" || M.modo === "nquire";
      return `${cands.length > 1 ? `<label class="field"><span class="field__label">Indicador</span><select class="select" id="lpx-vsel">${cands.map(i => `<option value="${i.id}"${i.id === ind.id ? " selected" : ""}>${esc(i.nombre)}</option>`).join("")}</select></label>` : ""}
        <table class="tbl lpx-cmp"><thead><tr><th></th><th class="l">Ficha técnica</th><th class="l">Registro LPP</th></tr></thead><tbody>
          <tr><td>Fórmula</td><td class="l">${esc(ind.formula || "—")}</td><td class="l">${esc(M.modo === "nquire" ? `(${M.num} ÷ ${M.den}) × 100` : MOD_FORMULA)}</td></tr>
          <tr><td>Numerador</td><td class="l">${esc(ind.numeradorDesc || "—")}</td><td class="l">${esc(M.num || "—")}</td></tr>
          <tr><td>Denominador</td><td class="l">${esc(ind.denominadorDesc || "—")}</td><td class="l">${esc(M.den || "—")}</td></tr>
          <tr><td>Periodicidad</td><td class="l">${esc(ind.periodicidad || "—")}</td><td class="l">Mensual, por unidad</td></tr></tbody></table>
        <p class="lpx-vin__e lpx-vin--${ok ? "ok" : "warn"}" style="padding:.6rem .8rem;border-radius:10px;margin:.6rem 0 0">${ok ? "✓ " : "✗ "}${esc(M.txt)}</p>
        ${ok ? `<p class="lpx-note">Al vincular: solo se transfieren registros <b>validados</b>; cada mes y unidad se guarda una sola vez (se actualiza si lo corriges); no se pisan mediciones que hayas ingresado a mano en la ficha; y si la ficha cambia su fórmula, el vínculo se suspende solo.</p>` : ""}`;
    };
    let sel = cur.id;
    u.modal({
      title: "Vincular con la ficha técnica", wide: true, body: `<div id="lpx-vb">${body(sel)}</div>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>🔗 Vincular y transferir</button>`,
      onMount(m) {
        const wire = () => { const s = m.querySelector("#lpx-vsel"); if (s) s.onchange = e => { sel = e.target.value; m.querySelector("#lpx-vb").innerHTML = body(sel); wire(); }; };
        wire();
        m.querySelector("[data-ok]").onclick = () => {
          const ind = cands.find(i => i.id === sel); const M = modoFicha(ind);
          if (!(M.modo === "modulo" || M.modo === "nquire")) { u.toast("Las fórmulas o poblaciones no coinciden: no se puede vincular", "danger"); return; }
          S().setConfig("epi.vinculo", { indId: ind.id, firma: firmaFicha(ind), modo: M.modo, at: new Date().toISOString() });
          sincronizar(false); u.closeModal(); done();
        };
      }
    });
  }

  /* ---------- Exportación ---------- */
  function filasPeriodo(all, g) {
    const base = all.filter(esValidado).filter(r => st.unidad === "Todas" || r.unidad === st.unidad);
    const keys = [...new Set(base.map(r => keyDe(r.periodo, g)))].sort();
    const cfg = semCfg();
    return keys.map(k => {
      const a = agg(base.filter(r => keyDe(r.periodo, g) === k), g === "mes");
      return { k, a, sem: semDe(a.inc, cfg) };
    });
  }
  function exportar() {
    const u = ui();
    const all = S().all(COL);
    const rows = [];
    const cfg = semCfg();
    const pushRes = (g, lab) => filasPeriodo(all, g).forEach(({ k, a, sem }) => rows.push({
      "Nivel": lab, "Período": keyLabel(k), "Unidad": st.unidad === "Todas" ? "Institucional" : st.unidad, "Registros": a.n,
      "Pacientes evaluados": a.ev, "LPP al ingreso": a.ing, "Pacientes con nuevas LPP": a.intra, "Ingresan sin LPP (denominador)": a.sin,
      "Total lesiones nuevas": a.nLes ? a.les : "", "Caracterización": a.car, "Lesiones por dispositivo": a.nDisp ? a.lesDisp : "",
      "Incidencia (%)": a.inc == null ? "Sin datos" : r1(a.inc), "Prevalencia (%)": a.prevNA ? "Solo mensual" : a.prev == null ? "Sin datos" : r1(a.prev),
      "Libres de nuevas LPP (%)": a.lib == null ? "Sin datos" : r1(a.lib), "Semáforo": SEM_LAB[sem], "Meta (%)": "≤ " + cfg.meta,
      "Unidad / mes": "", "Estado": "", "Observaciones": "", "Brechas": "", "Acciones de mejora": "" }));
    pushRes("mes", "Mensual"); pushRes("trim", "Trimestral"); pushRes("sem", "Semestral"); pushRes("anio", "Anual");
    all.filter(r => st.unidad === "Todas" || r.unidad === st.unidad).slice().sort((a, b) => String(a.periodo).localeCompare(String(b.periodo))).forEach(r => {
      const c = calc(r);
      rows.push({ "Nivel": "Registro", "Período": keyLabel(r.periodo), "Unidad": r.unidad, "Registros": 1, "Pacientes evaluados": c.ev, "LPP al ingreso": c.ing,
        "Pacientes con nuevas LPP": c.intra, "Ingresan sin LPP (denominador)": c.sin, "Total lesiones nuevas": c.les == null ? "Sin información" : c.les, "Caracterización": c.car, "Lesiones por dispositivo": c.lesDisp == null ? "" : c.lesDisp,
        "Incidencia (%)": c.inc == null ? "Pendiente de validación" : r1(c.inc), "Prevalencia (%)": c.prev == null ? "" : r1(c.prev), "Libres de nuevas LPP (%)": c.lib == null ? "" : r1(c.lib),
        "Semáforo": SEM_LAB[semDe(c.inc, cfg)], "Meta (%)": "≤ " + cfg.meta, "Unidad / mes": r.unidad + " · " + r.periodo,
        "Estado": validar(r, r.id).errores.length ? "Pendiente de validación (inconsistente)" : estadoRec(r), "Observaciones": r.observaciones || "", "Brechas": r.brechas || "",
        "Acciones de mejora": [r.acciones].concat(planesDe(r).map(p => `${p.accion} (${p.responsable || "—"}, ${p.fecha || "s/f"}, ${p.estado}${p.cerrado ? ", cerrado" : ""}${p.evaluacion && p.evaluacion !== "Pendiente de evaluar" ? ", " + p.evaluacion : ""})`)).filter(Boolean).join(" | ") });
    });
    u.exportExcel("Vigilancia_LPP_" + (st.unidad === "Todas" ? "institucional" : st.unidad.replace(/\s+/g, "_")), rows, null, "Registro y vigilancia de LPP · resultados validados (acumulados = suma de numeradores ÷ suma de denominadores)");
  }

  // Conclusiones del informe: se escriben antes de generar el PDF y se guardan por período y unidad.
  const conclKey = () => `epi.informe.conclusiones.${st.g}.${st.key}.${st.unidad}`;
  function conclusionesPDF() {
    const u = ui();
    if (!st.key) { u.toast("No hay registros para el informe", "danger"); return; }
    const t = S().getConfig(conclKey(), "");
    u.modal({
      title: "Informe de vigilancia de LPP · " + keyLabel(st.key), wide: true,
      body: `<p class="card__hint" style="margin:0 0 .5rem">Escribe las conclusiones del período (${esc(keyLabel(st.key))} · ${esc(st.unidad === "Todas" ? "Institucional" : st.unidad)}). Se guardan y aparecen al final del informe. Puedes dejarlo vacío.</p>
        <textarea class="textarea" id="lpx-concl" rows="9" style="width:100%" placeholder="Ej.: análisis del resultado, unidades que requieren intervención, acciones comprometidas…">${esc(t)}</textarea>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" id="lpx-concl-ok">🖨️ Generar informe PDF</button>`,
      onMount(m) {
        const ta = m.querySelector("#lpx-concl"); ta.focus();
        m.querySelector("#lpx-concl-ok").onclick = () => { S().setConfig(conclKey(), ta.value.trim()); u.closeModal(); informePDF(); };
      }
    });
  }
  // Últimos 12 meses hasta el fin del período elegido (sin pasar del mes actual).
  function mesesHasta(K) {
    let m = /^(\d{4})(?:-(\d{2})|-T(\d)|-S(\d))?$/.exec(K || ""); if (!m) return [];
    const y = Number(m[1]); let mo = m[2] ? Number(m[2]) : m[3] ? Number(m[3]) * 3 : m[4] ? Number(m[4]) * 6 : 12;
    const hoy = new Date(); const lim = hoy.getFullYear() * 12 + hoy.getMonth(); let i = Math.min(y * 12 + mo - 1, lim);
    const out = []; for (let n = 0; n < 12; n++, i--) out.unshift(Math.floor(i / 12) + "-" + String(i % 12 + 1).padStart(2, "0")); return out;
  }
  function informePDF() {
    const u = ui();
    const all = S().all(COL);
    const cfg = semCfg();
    const val = all.filter(esValidado).filter(r => st.unidad === "Todas" || r.unidad === st.unidad);
    if (!val.length) { u.toast("No hay registros validados para el informe", "danger"); return; }
    const K = st.key;
    const g = st.g;
    const A = agg(val.filter(r => keyDe(r.periodo, g) === K), g === "mes");
    const tabla = (gg, lab) => {
      const f = filasPeriodo(all, gg); if (!f.length) return "";
      return `<h3>${lab}</h3><table><thead><tr><th>Período</th><th>Evaluados</th><th>LPP ingreso</th><th>Nuevas LPP (pac.)</th><th>Lesiones</th><th>Incidencia</th><th>Prevalencia</th><th>% libres</th><th>Semáforo</th></tr></thead><tbody>
        ${f.slice(-12).map(({ k, a, sem }) => `<tr><td class="l">${esc(keyLabel(k))}</td><td>${nf(a.ev)}</td><td>${nf(a.ing)}</td><td>${nf(a.intra)}</td><td>${a.nLes ? nf(a.les) : "—"}</td><td><b style="color:${C[sem]}">${pc(a.inc)}</b></td><td>${a.prevNA ? "—" : pc(a.prev)}</td><td>${pc(a.lib)}</td><td style="color:${C[sem]};font-weight:700">${SEM_LAB[sem]}</td></tr>`).join("")}</tbody></table>`;
    };
    const ks = mesesHasta(K);
    const pts = ks.map(k => { const l = val.filter(r => keyDe(r.periodo, "mes") === k); if (!l.length) return { k, v: null }; const a = agg(l, true); return { k, v: a.inc, n: a.intra, d: a.sin }; });
    const fst = pts.findIndex(p => p.v != null);
    const concl = S().getConfig(conclKey(), "");
    const recsK = all.filter(r => keyDe(r.periodo, g) === K && (st.unidad === "Todas" || r.unidad === st.unidad));
    const obs = recsK.filter(r => r.observaciones);
    const planes = []; recsK.forEach(r => planesDe(r).forEach(p => planes.push({ r, p })));
    const sem = semDe(A.inc, cfg);
    const baseU = all.filter(r => esValidado(r) && keyDe(r.periodo, g) === K);
    const uni = [...new Set(baseU.map(r => r.unidad))].map(un => { const a = agg(baseU.filter(r => r.unidad === un), g === "mes"); return { l: un, v: a.inc, c: C[semDe(a.inc, cfg)], sub: a.inc == null ? "" : `${a.intra}/${a.sin}` }; }).sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
    const catItems = A.nCat ? CATS.map(c => ({ l: c.l, v: A.cats[c.k], c: c.c, sub: A.lesCat ? pc(A.cats[c.k] / A.lesCat * 100) : "" })) : [];
    const html = `<div class="hd"><div><b>Unidad de Buenas Prácticas Clínicas</b><br><span>Hospital de Urgencia Asistencia Pública</span></div><div class="r"><h1>Informe de vigilancia de LPP</h1><span>Período: <b>${esc(keyLabel(K))}</b> · ${esc(st.unidad === "Todas" ? "Institucional" : st.unidad)}<br>Emisión: ${esc(u.fechaCL(new Date().toISOString()))}</span></div></div>
      <table class="k"><tr>
        <td style="border-top-color:${C.azul}"><b>${nf(A.ev)}</b><span>Pacientes evaluados</span></td>
        <td style="border-top-color:${C.morado}"><b>${nf(A.ing)}</b><span>Con LPP al ingreso</span></td>
        <td style="border-top-color:${C.amarillo}"><b>${nf(A.intra)}</b><span>Con nuevas LPP${A.nLes ? ` · ${nf(A.les)} lesiones` : ""}</span></td>
        <td style="border-top-color:${C[sem]}"><b style="color:${C[sem]}">${pc(A.inc)}</b><span>Incidencia · ${SEM_LAB[sem]}</span></td>
        <td style="border-top-color:${C.verde}"><b>${pc(A.lib)}</b><span>Libres de nuevas LPP</span></td>
        <td style="border-top-color:${A.inc == null ? C.sd : A.inc <= cfg.meta ? C.verde : C.rojo}"><b>${A.inc == null ? "Sin datos" : A.inc <= cfg.meta ? "Cumple" : "No cumple"}</b><span>Meta ≤ ${pc(cfg.meta)}</span></td></tr></table>
      <h2>1. Tendencia mensual de la incidencia</h2>${trendSVG(fst > 0 ? pts.slice(fst) : pts, cfg)}
      <div class="two"><div><h2>2. Comparación entre unidades</h2>${barsHTML(uni, { meta: cfg.meta, umbral: cfg.umbral })}</div><div><h2>3. Lesiones por categoría</h2>${A.nCat ? `<p class='m'>Caracterización ${A.catParcial ? "parcial" : "completa"} · ${nf(A.lesCat)} lesión(es) ${A.catParcial ? "identificadas" : "clasificadas"}</p>` + barsHTML(catItems, { count: true }) + (A.catParcial ? `<p class='ley'>${esc(LEY_PARCIAL)}.</p>` : "") : "<p class='m'>Sin información de categorías.</p>"}
        <h2>4. Dispositivos médicos</h2>${A.nDisp ? `<p><b>${nf(A.lesDisp)}</b> lesión(es) por dispositivo ${A.dispParcial || !A.lesDispBase ? " (dato parcial, sin total completo de lesiones)" : ` (${pc(A.lesDisp / A.lesDispBase * 100)} de las lesiones nuevas)`}${A.nPacDisp ? ` · <b>${nf(A.pacDisp)}</b> paciente(s)` : ""}.</p>` : "<p class='m'>Sin datos de dispositivos.</p>"}</div></div>
      <h2>5. Resultados por período</h2>${tabla("mes", "Mensual")}${tabla("trim", "Trimestral")}${tabla("sem", "Semestral")}${tabla("anio", "Anual")}
      <h2>6. Observaciones</h2>${obs.length ? `<table><thead><tr><th>Unidad</th><th>Observaciones</th></tr></thead><tbody>${obs.map(r => `<tr><td class="l" style="width:22%"><b>${esc(r.unidad)}</b><br><small>${esc(keyLabel(r.periodo))}</small></td><td class="l">${esc(r.observaciones)}</td></tr>`).join("")}</tbody></table>` : "<p class='m'>Sin observaciones registradas en el período.</p>"}
      <h2>7. Planes de mejora</h2>${planes.length ? `<table><thead><tr><th>Unidad</th><th>Brecha</th><th>Acción</th><th>Responsable</th><th>Fecha</th><th>Estado</th><th>Evaluación</th></tr></thead><tbody>${planes.map(({ r, p }) => `<tr><td class="l">${esc(r.unidad)}</td><td class="l">${esc(p.brecha || "—")}</td><td class="l">${esc(p.accion || "—")}</td><td>${esc(p.responsable || "—")}</td><td>${p.fecha ? esc(u.fechaCL(p.fecha)) : "—"}</td><td>${esc(p.estado || "Pendiente")}${p.cerrado ? " · cerrado" : ""} (${num(p.avance) || 0}%)</td><td>${esc(p.evaluacion || "—")}</td></tr>`).join("")}</tbody></table>` : "<p class='m'>Sin planes de mejora asociados al período.</p>"}
      <p class="nota">Solo registros validados. Acumulados = suma de numeradores ÷ suma de denominadores (no promedio de porcentajes). Incidencia = pacientes con nuevas LPP intrahospitalarias ÷ pacientes que ingresaron sin LPP × 100. La prevalencia se informa solo por mes. Semáforo: ${esc(cfg.fuente)} (verde ≤ ${pc(cfg.meta)}; amarillo hasta ${pc(cfg.meta + cfg.umbral)}; rojo sobre ${pc(cfg.meta + cfg.umbral)}).</p>
      <div class="concl-w${concl ? "" : " vacia"}"><h2>8. Conclusiones</h2><div class="concl" id="concl" contenteditable="true" data-ph="Escribe aquí las conclusiones del período…">${esc(concl).replace(/\r?\n/g, "<br>")}</div></div>
      <div class="firma"><span></span>Coordinador/a UBPC</div>`;
    const css = `@page{size:A4;margin:0}body{font-family:'Segoe UI',Arial,sans-serif;color:#17263d;font-size:9.5pt;padding:0 14mm;margin:0 auto;max-width:210mm;box-sizing:border-box}
      .hd{display:flex;justify-content:space-between;align-items:flex-end;border-top:4px solid #0f8f83;padding-top:8px;margin-bottom:8px}.hd span{color:#5b6b80;font-size:8.5pt}.hd .r{text-align:right}h1{font-size:15pt;color:#0b5d55;margin:0 0 2px}
      h2{font-size:11pt;color:#0b5d55;border-bottom:1px solid #d6e3e1;padding-bottom:2px;margin:12px 0 6px}h3{font-size:9.5pt;margin:8px 0 4px;color:#33445a}
      table{width:100%;border-collapse:collapse;font-size:8.5pt;margin-bottom:4px}th{background:#0f8f83;color:#fff;padding:4px;font-weight:600}td{border-bottom:1px solid #e3eaf0;padding:3px 4px;text-align:center}td.l,th.l{text-align:left}
      table.k td{border:1px solid #e3eaf0;border-top:3px solid;border-radius:6px;padding:6px 4px}table.k b{display:block;font-size:14pt}table.k span{font-size:7.5pt;color:#5b6b80}
      .two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.m{color:#8a94a6}.ley{font-size:7.5pt;color:#8a5a00;background:#fff6e0;border-left:3px solid #e0a020;padding:4px 7px;margin:6px 0}.nota{font-size:7.5pt;color:#6b7a90;margin-top:8px}.concl{border:1px solid #d6e3e1;border-left:4px solid #0f8f83;border-radius:8px;padding:7px 10px;font-size:9.5pt;line-height:1.45;min-height:60px;outline:none}.concl:focus{box-shadow:0 0 0 2px #0f8f8344}.concl:empty:before{content:attr(data-ph);color:#9aa7b5}
      .barra{position:sticky;top:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:space-between;background:#eef8f6;border:1px solid #cfe6e1;border-radius:10px;padding:8px 12px;margin:10px 0;font-size:10pt}.barra button{white-space:nowrap;background:#0f8f83;color:#fff;border:0;border-radius:8px;padding:8px 14px;font-weight:700;font-size:10pt;cursor:pointer}.barra span{color:#33525a}
      @media print{.barra{display:none}.concl-w.vacia{display:none}.concl{min-height:0}}
      .firma{margin:28px 0 0 auto;width:220px;text-align:center;font-size:8.5pt}.firma span{display:block;border-top:1px solid #333;margin-bottom:3px}
      svg{max-width:100%}.lpx-hb__r{display:grid;grid-template-columns:120px 1fr 70px;gap:6px;align-items:center;margin:3px 0;font-size:8pt}.lpx-hb__t{position:relative;height:9px;background:#eef2f6;border-radius:5px}.lpx-hb__f{display:block;height:100%;border-radius:5px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.lpx-hb__meta{position:absolute;top:-3px;bottom:-3px;border-left:2px dashed #1f9d57}.lpx-hb__v{text-align:right;font-weight:700}.lpx-hb__v small{display:block;font-weight:400;color:#8a94a6}
      h2,h3{break-after:avoid;page-break-after:avoid}tr,.two,.concl,.firma{break-inside:avoid;page-break-inside:avoid}
      *{-webkit-print-color-adjust:exact;print-color-adjust:exact}`;
    const w = window.open("", "_blank");
    if (!w) { u.toast("Permite las ventanas emergentes para generar el PDF", "danger"); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Informe de vigilancia de LPP · ${esc(keyLabel(K))}</title><style>${css}</style></head><body><div class="barra"><span>✍️ Escribe las conclusiones en la sección 8 (al final) y luego imprime o guarda como PDF.</span><span><button id="ir" style="background:#fff;color:#0f8f83;border:1px solid #0f8f83">Ir a conclusiones</button> <button id="imp">🖨️ Imprimir / Guardar PDF</button></span></div>${u.printPaged ? u.printPaged(html, 12) : html}<script>var KEY=${JSON.stringify(conclKey()).replace(/</g, "\\u003c")};<\/script><script>
      var c=document.getElementById("concl"),w=c.closest(".concl-w");
      function guardar(){var t=c.innerText.replace(/\u00a0/g," ").trim();w.classList.toggle("vacia",!t);try{window.opener&&window.opener.UBPC.store.setConfig(${JSON.stringify("")}+KEY,t)}catch(e){}}
      c.addEventListener("input",guardar);c.addEventListener("blur",guardar);
      document.getElementById("imp").onclick=function(){guardar();window.print()};
      document.getElementById("ir").onclick=function(){c.scrollIntoView({behavior:"smooth",block:"center"});c.focus()};
    <\/script></body></html>`);
    w.document.close();
  }

  U.lppEpi = { render, calc, validar, agg, esValidado, semCfg, semDe, sincronizar, keyDe, keyLabel };
})();
