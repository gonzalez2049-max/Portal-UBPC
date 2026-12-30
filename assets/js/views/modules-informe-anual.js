/* ============================================================
   INFORME ANUAL DE GESTIÓN · UBPC
   Generador institucional conectado a los módulos del portal.
   - Solo LEE los registros de los módulos (no modifica ni borra datos).
   - Cada cifra sale de un registro; sin datos se muestra «Sin registro».
   - Borradores, cierre definitivo (congela los datos), historial,
     vista previa paginada, PDF con índice y numeración, y Word editable.
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui;
  const esc = s => ui().esc(s);
  const COL = "informesAnuales";
  const MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const MESL = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const C = { pet: "#0b6e6e", pet2: "#139a92", pet3: "#d9efed", az: "#17324d", az2: "#2a5a86", az3: "#dde7f1", gr: "#5b6b7c", gr2: "#e3e8ee", gr3: "#f4f6f9", ok: "#2f8a5b", warn: "#c9822b", bad: "#b93a46" };
  const PAL = ["#0b6e6e", "#2a5a86", "#139a92", "#5b6b7c", "#4f86b8", "#7fb7b2", "#17324d", "#9aa8b6", "#2f8a5b", "#c9822b"];

  const PILARES = [
    { n: 1, k: "p1", t: "Apoyo y mejora continua de flujos y procesos en gestión del cuidado", d: "Apoyo técnico, asesorías, auditorías clínicas, intervenciones y procesos de mejora del cuidado, incluida la implementación de la Norma Técnica N.º 234 y la vigilancia de lesiones por presión." },
    { n: 2, k: "p2", t: "Gestión documental clínica y administrativa", d: "Elaboración, revisión, actualización y oficialización de protocolos, procedimientos, manuales y documentos institucionales, con trazabilidad del ciclo documental." },
    { n: 3, k: "p3", t: "Programa RNAO / BPSO", d: "Implementación de Guías de Buenas Prácticas (Best Practice Spotlight Organization): diagnóstico, planificación, implementación, evaluación y sostenibilidad, con la Red Champion." },
    { n: 4, k: "p4", t: "Programa de fortalecimiento de buenas prácticas clínicas", d: "Capacitación clínica in situ, entrenamiento en el puesto de trabajo, material educativo y transferencia del conocimiento, y Red Champion HUAP." }
  ];
  const SECCIONES = [
    { k: "portada", t: "Portada", fija: true, sinNum: true },
    { k: "indice", t: "Índice", sinNum: true },
    { k: "resumen", t: "Resumen ejecutivo" },
    { k: "presentacion", t: "Presentación de la Unidad" },
    { k: "cifras", t: "Gestión anual en cifras" },
    { k: "p1", t: "Pilar 1 · " + PILARES[0].t, pilar: 1 },
    { k: "p2", t: "Pilar 2 · " + PILARES[1].t, pilar: 2 },
    { k: "p3", t: "Pilar 3 · " + PILARES[2].t, pilar: 3 },
    { k: "p4", t: "Pilar 4 · " + PILARES[3].t, pilar: 4 },
    { k: "colab", t: "Red de colaboración" },
    { k: "recon", t: "Reconocimientos" },
    { k: "hitos", t: "Hitos del año" },
    { k: "balance", t: "Balance de gestión" },
    { k: "proy", t: "Proyecciones para el próximo año" },
    { k: "concl", t: "Conclusiones" },
    { k: "anexos", t: "Anexos" }
  ];
  const secMeta = k => SECCIONES.find(s => s.k === k);

  /* ============================================================
     Utilidades de fechas, números y formato
     ============================================================ */
  const hoyISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const norm = s => { s = String(s || "").slice(0, 10); if (/^\d{4}-\d{2}$/.test(s)) return s + "-15"; return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ""; };
  const dOf = r => norm(r.fecha || r.periodo || r.fechaSolicitud || r.fechaEnvio || r.fechaNombramiento || r.fechaCreacion);
  const inR = (s, R) => { s = norm(s); return !!s && s >= R.desde && s <= R.hasta; };
  const ymOf = s => norm(s).slice(0, 7);
  const n0 = v => { const x = Number(v); return isFinite(x) ? x : 0; };
  const numOrNull = v => (v === "" || v == null || isNaN(Number(v))) ? null : Number(v);
  const r1 = v => Math.round(v * 10) / 10;
  const avg = l => { const v = l.filter(x => x != null && isFinite(x)); return v.length ? r1(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  const fmtN = v => String(v).replace(".", ",");
  const SR = `<span class="ia-sr">Sin registro</span>`;
  const fnum = v => v == null ? SR : fmtN(Math.round(v * 10) / 10);
  const fpct = v => v == null ? SR : fmtN(r1(v)) + "%";
  const fechaCL = s => { s = norm(s); return s ? s.slice(8, 10) + "-" + s.slice(5, 7) + "-" + s.slice(0, 4) : "—"; };
  const splitU = v => Array.isArray(v) ? v.filter(Boolean) : String(v || "").split(/[,;]/).map(x => x.trim()).filter(Boolean);
  const countBy = (list, fn) => { const m = {}; list.forEach(r => { const ks = [].concat(fn(r)).filter(Boolean); ks.forEach(k => { m[k] = (m[k] || 0) + 1; }); }); return m; };
  const sumBy = (list, kf, vf) => { const m = {}; list.forEach(r => [].concat(kf(r)).filter(Boolean).forEach(k => { m[k] = (m[k] || 0) + n0(vf(r)); })); return m; };
  const sortObj = (m, lim) => Object.keys(m).map(k => ({ l: k, v: m[k] })).sort((a, b) => b.v - a.v).slice(0, lim || 99);
  const slug = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "x";
  const mesesEntre = (a, b) => { const out = []; let y = Number(a.slice(0, 4)), m = Number(a.slice(5, 7)); const ye = Number(b.slice(0, 4)), me = Number(b.slice(5, 7)); while (y < ye || (y === ye && m <= me)) { out.push(y + "-" + String(m).padStart(2, "0")); m++; if (m > 12) { m = 1; y++; } if (out.length > 36) break; } return out; };
  const mesLab = ym => MES[Number(ym.slice(5, 7)) - 1] + (ym.slice(0, 4) ? "" : "");

  function rangoDe(rec) {
    const y = String(rec.anio);
    let desde = y + "-01-01", hasta = y + "-12-31";
    if (rec.periodoTipo === "s1") hasta = y + "-06-30";
    else if (rec.periodoTipo === "s2") desde = y + "-07-01";
    else if (rec.periodoTipo === "custom") { desde = norm(rec.desde) || desde; hasta = norm(rec.hasta) || hasta; }
    const corte = norm(rec.corte) || hoyISO();
    return { desde, hasta: hasta < corte ? hasta : corte, hastaNominal: hasta, corte };
  }
  function rangoPrevio(R) {
    const b = s => (Number(s.slice(0, 4)) - 1) + s.slice(4);
    return { desde: b(R.desde), hasta: b(R.hasta) };
  }
  function periodoLabel(rec) {
    const y = rec.anio;
    if (rec.periodoTipo === "s1") return "Primer semestre " + y;
    if (rec.periodoTipo === "s2") return "Segundo semestre " + y;
    if (rec.periodoTipo === "custom") return "Del " + fechaCL(rec.desde) + " al " + fechaCL(rec.hasta);
    return "Año " + y + " (enero a diciembre)";
  }

  /* ============================================================
     CÁLCULO DE DATOS (solo lectura de los módulos)
     Devuelve un objeto JSON. Al cerrar el informe se guarda tal cual
     (snapshot), así el informe cerrado no cambia aunque cambien los módulos.
     ============================================================ */
  function computeData(rec) {
    const R = rangoDe(rec), P = rangoPrevio(R);
    const all = c => (S().all(c) || []);
    const en = (c, f, Rg) => all(c).filter(r => inR((f || dOf)(r), Rg || R));
    const CS = U.coordStats || {};
    const NTU = U.ntUtil || {};
    const E = U.lppEpi || {};
    const meses = mesesEntre(R.desde.slice(0, 7), R.hasta.slice(0, 7));

    // ---------- RNAO ----------
    const evalsAll = all("evaluacionesRNAO");
    const evDate = e => norm(e.fecha) || (e.periodo ? norm(String(e.periodo).replace(/-S1$/, "-03").replace(/-S2$/, "-09")) : "") || norm(e.fechaCreacion);
    const evals = evalsAll.filter(e => inR(evDate(e), R));
    const evalsP = evalsAll.filter(e => inR(evDate(e), P));
    const glob = e => CS.globalCumplimiento ? CS.globalCumplimiento(e) : null;
    const pctInd = i => CS.pctIndicador ? CS.pctIndicador(i) : null;
    const metaRNAO = CS.metaInstitucional ? CS.metaInstitucional() : 90;
    const guiasAll = all("guiasBPSO");
    const champs = all("redChampion");
    const champAct = champs.filter(c => c.estado !== "Inactivo");
    const partAll = all("participacionChampion");
    const part = partAll.filter(p => inR(p.fecha, R));
    const convs = en("convocatoriaChampion", r => r.fecha);
    const actsAll = all("actividades");
    const acts = actsAll.filter(a => inR(a.fecha, R));
    const actsP = actsAll.filter(a => inR(a.fecha, P));
    const entsAll = all("entrenamientoBPSO");
    const ents = entsAll.filter(a => inR(a.fecha, R));
    const entsP = entsAll.filter(a => inR(a.fecha, P));
    const planesInt = all("planesIntervencion").filter(p => inR(p.plazoInicio || p.fecha || p.fechaCreacion, R) || (!/cerrad/i.test(p.estadoCierre || "") && norm(p.fechaCreacion) <= R.hasta));
    const acciones = all("accionesRNAO");
    const hitosAll = all("hitos").filter(h => inR(h.fecha, R));

    // Los registros guardan la guía por su ÁREA («Lesiones por presión») o por su nombre completo:
    // se reconocen ambas formas para conectar cada registro con su guía.
    const gk = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const guiaDe = v => { const k = gk(v); if (!k || k === "—") return null;
      return guiasAll.find(g => gk(g.nombre) === k) || guiasAll.find(g => g.area && gk(g.area) === k)
        || guiasAll.find(g => g.area && (k.includes(gk(g.area)) || gk(g.nombre).includes(k))) || null; };
    const usados = new Set(evals.concat(planesInt, acts, ents, champs, convs).map(r => { const g = guiaDe(r.guia); return g ? g.id : null; }).filter(Boolean));
    const huerfanas = [...new Set(evals.map(e => e.guia).filter(v => v && !guiaDe(v)))];
    const nombresGuias = guiasAll.filter(g => g.estado !== "Inactiva" || usados.has(g.id)).map(g => g.nombre).concat(huerfanas);
    const guias = nombresGuias.map(nombre => {
      const g = guiasAll.find(x => x.nombre === nombre) || {};
      const esDe = v => g.id ? (guiaDe(v) || {}).id === g.id : v === nombre;
      const ev = evals.filter(e => esDe(e.guia)).sort((a, b) => evDate(a).localeCompare(evDate(b)));
      const evTodas = evalsAll.filter(e => esDe(e.guia) && evDate(e) <= R.hasta).sort((a, b) => evDate(a).localeCompare(evDate(b)));
      const lb = evTodas.filter(e => /l[ií]nea\s*base/i.test(e.tipo || ""));
      const seg = ev.filter(e => !/l[ií]nea\s*base/i.test(e.tipo || ""));
      const unidades = [...new Set(evTodas.map(e => e.unidad).concat((g.unidades || []).map(x => x.unidad)).filter(x => x && x !== "Todas las unidades"))];
      const porUnidad = unidades.map(un => {
        const l = lb.filter(e => e.unidad === un), s = evTodas.filter(e => e.unidad === un && !/l[ií]nea\s*base/i.test(e.tipo || "") && inR(evDate(e), R));
        const b = l[0], ult = s[s.length - 1];
        return { unidad: un, lb: b ? glob(b) : null, lbFecha: b ? evDate(b) : "", ult: ult ? glob(ult) : null, ultFecha: ult ? evDate(ult) : "", nEval: evTodas.filter(e => e.unidad === un && inR(evDate(e), R)).length };
      });
      // Indicadores: última evaluación del período por unidad, promedio por indicador
      const ultPorU = {}; ev.forEach(e => { ultPorU[e.unidad || "—"] = e; });
      const indM = {}; Object.values(ultPorU).forEach(e => (e.indicadores || []).forEach(i => { const v = pctInd(i); if (v == null || !i.nombre) return; (indM[i.nombre] = indM[i.nombre] || []).push(v); }));
      const indicadores = Object.keys(indM).map(k => ({ l: k, v: avg(indM[k]) }));
      const meta = ev.length ? (Number(ev[ev.length - 1].meta) || metaRNAO) : metaRNAO;
      const pl = planesInt.filter(p => esDe(p.guia)).map(p => ({ unidad: p.unidad || "—", objetivo: p.objetivo || p.brecha || "", estado: p.estadoCierre || "Abierto", inicio: norm(p.plazoInicio), fin: norm(p.plazoFin), acciones: (p.acciones || []).filter(a => (a.accion || "").trim()).length, accDone: (p.acciones || []).filter(a => /complet/i.test(a.estado || "")).length }));
      const acc = acciones.filter(a => esDe(a.guia) && (inR(a.fechaComprometida, R) || inR(a.fechaCreacion, R)));
      const ga = acts.filter(a => esDe(a.guia)), ge = ents.filter(a => esDe(a.guia));
      const gc = champs.filter(c => esDe(c.guia)), gca = gc.filter(c => c.estado !== "Inactivo");
      const gp = part.filter(p => gc.some(c => c.id === p.championId));
      const gconv = convs.filter(c => esDe(c.guia));
      const etapas = [
        { k: "diagnostico", l: "Diagnóstico", det: lb.length ? `${lb.length} medición(es) de línea base · ${[...new Set(lb.map(e => e.unidad))].length} unidad(es)` : "", n: lb.length },
        { k: "planificacion", l: "Planificación", det: pl.length ? `${pl.length} plan(es) de implementación` + (acc.length ? ` · ${acc.length} acción(es) de mejora` : "") : (acc.length ? `${acc.length} acción(es) de mejora` : ""), n: pl.length + acc.length },
        { k: "implementacion", l: "Implementación", det: (ga.length || ge.length || gca.length || gconv.length) ? [ga.length ? `${ga.length} capacitación(es)` : "", ge.length ? `${ge.length} entrenamiento(s)` : "", gca.length ? `${gca.length} Champion(s) activo(s)` : "", gconv.length ? `${gconv.length} convocatoria(s)` : ""].filter(Boolean).join(" · ") : "", n: ga.length + ge.length + gca.length + gconv.length },
        { k: "evaluacion", l: "Evaluación", det: seg.length ? `${seg.length} evaluación(es) de seguimiento en el período` : "", n: seg.length },
        { k: "sostenibilidad", l: "Sostenibilidad", det: "", n: 0 }
      ];
      return {
        nombre, slug: slug(nombre), area: g.area || "", estado: g.estado || (ev.length ? "Con evaluaciones" : ""), lider: g.liderGuia || "", liderUnidad: g.liderUnidad || "",
        resolucion: g.resolucion || "", unidades, unidadesDet: (g.unidades || []).map(x => ({ unidad: x.unidad || "", jefatura: x.jefatura || "", lider: x.lider || x.liderBP || "", colider: x.colider || x.coLider || "" })),
        comite: (Array.isArray(g.comite) ? g.comite : []).map(c => ({ nombre: c.nombre || "", cargo: c.cargo || "", unidad: c.unidad || "", funciones: c.funciones || "" })),
        nEval: ev.length, nLB: lb.length, nSeg: seg.length, global: U.calc.rnao.agregarLista(ev), meta, porUnidad, indicadores, planes: pl,
        acciones: { total: acc.length, completadas: acc.filter(a => /complet/i.test(a.estado || "")).length },
        caps: ga.length, capPersonas: ga.reduce((n, a) => n + n0(a.personasCapacitadas), 0), ents: ge.length,
        champs: gc.length, champsAct: gca.length, part: gp.length, horas: r1(gp.reduce((n, p) => n + n0(p.horas), 0)), etapas
      };
    });
    const rnao = {
      nEval: evals.length, nEvalP: evalsP.length, global: U.calc.rnao.agregarLista(evals), globalP: U.calc.rnao.agregarLista(evalsP), meta: metaRNAO,
      guiasActivas: guiasAll.filter(g => g.estado === "Activa").length, guiasTotal: guiasAll.length,
      unidades: [...new Set(evals.map(e => e.unidad).filter(x => x && x !== "Todas las unidades"))].length,
      champAct: champAct.length, nLB: evals.filter(e => /l[ií]nea\s*base/i.test(e.tipo || "")).length,
      planes: planesInt.length, planesCerr: planesInt.filter(p => /cerrad/i.test(p.estadoCierre || "")).length,
      comite: guias.reduce((a, g) => a.concat(g.comite.map(c => Object.assign({ guia: g.nombre }, c))), []),
      hitos: hitosAll.filter(h => /rnao|bpso/i.test(h.modulo || "")).map(h => ({ fecha: norm(h.fecha), titulo: h.titulo || "", desc: h.descripcion || "" }))
    };

    // ---------- NT 234 ----------
    // Motor único (U.calc.nt): acumulado = Σ numeradores / Σ denominadores; sin duplicados.
    const NC = U.calc.nt;
    const mesesP = mesesEntre(P.desde.slice(0, 7), P.hasta.slice(0, 7));
    const GR = NC.resultado({ meses, k: NC.K.glo }), GP = NC.resultado({ meses: mesesP, k: NC.K.glo });
    const nt = NC.registros({ meses }).list;
    const metaNT = NC.meta();
    const mesInst = {}; meses.forEach(ym => { mesInst[ym] = GR.mensual[ym] ? GR.mensual[ym].pct : null; });
    const ntPorUnidad = GR.porUnidad.map(x => { const p = GP.porUnidad.find(y => y.unidad === x.unidad);
      const vals = Object.values(x.mes).filter(v => v.pct != null);
      return { unidad: x.unidad, prom: x.acumulado.pct, n: Object.keys(x.mes).length, ultimo: x.ultima ? x.ultima.pct : null, prev: p ? p.acumulado.pct : null, enMeta: vals.filter(v => v.pct >= metaNT).length }; });
    const accK = k => NC.resultado({ meses, k }).acumulado.pct;
    const ntInd = { val: accK(NC.K.val), ind: accK(NC.K.loc), eje: GR.acumulado.pct, a8: avg(nt.map(m => numOrNull(m.auditoria8))) };
    const plNT = all("planesNT234").filter(p => inR(p.fechaSolicitud || p.fechaCreacion, R));
    const ntd = {
      n: nt.length, prom: GR.acumulado.pct, promP: GP.acumulado.pct, metodo: U.calc.metodoTxt(GR.acumulado), ultima: GR.ultima, duplicados: GR.duplicados, meta: metaNT, mesInst, porUnidad: ntPorUnidad, ind: ntInd,
      unidadesEnMeta: ntPorUnidad.filter(x => x.prom != null && x.prom >= metaNT).length, bajoMeta: ntPorUnidad.filter(x => x.prom != null && x.prom < metaNT).map(x => ({ unidad: x.unidad, prom: x.prom })),
      planes: { total: plNT.length, porEstado: countBy(plNT, p => p.subestado ? (p.estado || "—") + " · " + p.subestado : (p.estado || "Sin estado")),
        lista: plNT.map(p => ({ unidad: p.unidad || "—", estado: p.estado || "", sub: p.subestado || "", solicitud: norm(p.fechaSolicitud), plazo: norm(p.plazo), indicadores: p.indicadores || p.indicadoresLista || "", responsable: p.responsable || "" })) }
    };

    // ---------- Epidemiología LPP ----------
    const epiAll = all("epiLPP").filter(r => !E.esValidado || E.esValidado(r));
    const epiAgg = list => { const t = list.reduce((a, r) => { const c = E.calc ? E.calc(r) : {}; if (c.ev != null) a.ev += c.ev; if (c.ing != null) a.ing += c.ing; if (c.intra != null) a.intra += c.intra; if (c.sin != null) a.sin += c.sin; return a; }, { ev: 0, ing: 0, intra: 0, sin: 0 });
      return { n: list.length, ev: list.length ? t.ev : null, intra: list.length ? t.intra : null, inc: t.sin > 0 ? r1(t.intra / t.sin * 100) : null, prev: t.ev > 0 ? r1((t.ing + t.intra) / t.ev * 100) : null }; };
    const epiR = epiAll.filter(r => inR(r.periodo, R)), epiP = epiAll.filter(r => inR(r.periodo, P));
    const epi = Object.assign(epiAgg(epiR), {
      P: epiAgg(epiP), porMes: meses.map(ym => ({ ym, v: epiAgg(epiR.filter(r => String(r.periodo).slice(0, 7) === ym)).inc })),
      porUnidad: [...new Set(epiR.map(r => r.unidad).filter(Boolean))].sort().map(un => Object.assign({ unidad: un }, epiAgg(epiR.filter(r => r.unidad === un))))
    });

    // ---------- Apoyo y mejora / auditorías ----------
    const apoyo = all("apoyoMejora").filter(a => inR(a.fecha || a.fechaCreacion, R));
    const cod = all("codigosInternos");
    const codR = cod.filter(c => inR(c.fecha || c.fechaCreacion, R));
    const audCod = codR.filter(c => c.familia === "auditorias");
    const apoy = {
      n: apoyo.length, porEstado: countBy(apoyo, a => a.estado || "Sin estado"), unidades: [...new Set(apoyo.map(a => a.unidad).filter(Boolean))].length,
      lista: apoyo.map(a => ({ unidad: a.unidad || "—", problema: a.problema || "", intervencion: a.intervencion || "", resultado: a.resultado || "", estado: a.estado || "" }))
    };
    const aud = { ntMed: nt.length, rnao: evals.length, epi: epiR.length, informes: audCod.length, lista: audCod.map(c => ({ codigo: c.codigo || "", nombre: c.nombre || "", fecha: norm(c.fecha || c.fechaCreacion), responsable: c.responsable || "" })) };
    aud.total = aud.ntMed + aud.rnao + aud.epi + aud.informes;

    // ---------- Gestión documental ----------
    const docsAll = all("documentos");
    const docDate = d => d.fecha || d.fechaCreacion;
    const docs = docsAll.filter(d => inR(docDate(d), R) || (d.historial || d.versiones || []).some(h => inR(h.fecha, R)));
    const docsP = docsAll.filter(d => inR(docDate(d), P));
    const estD = d => d.estado || "Sin estado";
    const verN = d => Number(String(d.version || "1").replace(",", ".")) || 1;
    const dtr = all("docsTrabajo").filter(d => inR(d.fechaModificacion || d.fechaCreacion, R) && d.plantilla !== "informeAnual");
    const prot = all("protocolosEnf");
    const protR = prot.filter(p => inR(p.fecha || p.fechaCreacion, R));
    const dd = {
      n: docs.length, nP: docsP.length,
      elaborados: docs.filter(d => verN(d) <= 1).length, actualizados: docs.filter(d => verN(d) > 1).length,
      oficializados: docs.filter(d => /vigente/i.test(estD(d))).length, revision: docs.filter(d => /revisi/i.test(estD(d))).length,
      pendientes: docs.filter(d => /enviado/i.test(estD(d))).length, borrador: docs.filter(d => /borrador/i.test(estD(d))).length,
      obsoletos: docs.filter(d => /obsolet/i.test(estD(d))).length,
      porEstado: countBy(docs, estD), porTipo: countBy(docs, d => d.tipo || "Sin tipo"), porUnidad: countBy(docs, d => d.unidadResponsable || "Sin unidad"),
      lista: docs.slice().sort((a, b) => norm(docDate(b)).localeCompare(norm(docDate(a)))).map(d => ({ nombre: d.nombre || "", codigo: d.codigo || "", tipo: d.tipo || "", version: d.version || "", unidad: d.unidadResponsable || "", estado: estD(d), fecha: norm(docDate(d)) })),
      pendLista: docs.filter(d => /revisi|borrador|enviado/i.test(estD(d))).map(d => ({ nombre: d.nombre || "", estado: estD(d), unidad: d.unidadResponsable || "" })),
      trabajo: { n: dtr.length, porEstado: countBy(dtr, d => ({ borrador: "Borrador", aprobado: "Aprobado por Coordinador", finalizado: "Finalizado", anulado: "Anulado" })[d.estado || "borrador"] || d.estado) },
      protocolos: { total: prot.length, periodo: protR.length, porVigencia: countBy(prot, p => p.vigencia || "Sin dato") },
      codigos: codR.filter(c => c.familia !== "kanban").length
    };

    // ---------- Fortalecimiento ----------
    const actsOk = acts.filter(a => !/pendiente/i.test(a.estado || ""));
    const capPers = actsOk.reduce((n, a) => n + n0(a.personasCapacitadas), 0);
    const capPO = actsOk.filter(a => n0(a.poblacionObjetivo) > 0 && n0(a.personasCapacitadas) >= 0);
    const capCob = capPO.length ? r1(capPO.reduce((n, a) => n + n0(a.personasCapacitadas), 0) / capPO.reduce((n, a) => n + n0(a.poblacionObjetivo), 0) * 100) : null;
    const cap = {
      n: acts.length, realizadas: actsOk.length, programadas: acts.length - actsOk.length, nP: actsP.filter(a => !/pendiente/i.test(a.estado || "")).length,
      personas: actsOk.length ? capPers : null, personasP: actsP.length ? actsP.reduce((n, a) => n + n0(a.personasCapacitadas), 0) : null, cobertura: capCob,
      porEstamento: sumBy(actsOk, a => a.estamento || "Sin estamento", a => a.personasCapacitadas),
      porUnidad: sumBy(actsOk, a => splitU(a.unidadesParticipantes).length ? splitU(a.unidadesParticipantes) : [a.unidadResp || "Sin unidad"], a => a.personasCapacitadas),
      porTipo: countBy(acts, a => a.tipo || "Otro"), porPrograma: countBy(acts, a => a.programa || "BPSO"),
      temas: [...new Set(acts.map(a => a.actividad).filter(Boolean))],
      porMes: meses.map(ym => ({ ym, v: actsOk.filter(a => ymOf(a.fecha) === ym).reduce((n, a) => n + n0(a.personasCapacitadas), 0), n: acts.filter(a => ymOf(a.fecha) === ym).length })),
      lista: acts.slice().sort((a, b) => norm(a.fecha).localeCompare(norm(b.fecha))).map(a => ({ fecha: norm(a.fecha), actividad: a.actividad || "", tipo: a.tipo || "", programa: a.programa || "BPSO", estamento: a.estamento || "", unidades: splitU(a.unidadesParticipantes).join(", ") || a.unidadResp || "", personas: numOrNull(a.personasCapacitadas), po: numOrNull(a.poblacionObjetivo), estado: a.estado || "" }))
    };
    const entOk = ents.filter(e => !/programada|suspendida/i.test(e.estado || ""));
    const ent = {
      n: ents.length, realizados: entOk.length, nP: entsP.length, participantes: ents.length ? entOk.reduce((n, e) => n + n0(e.participantes), 0) : null,
      minutos: entOk.reduce((n, e) => n + n0(e.minutos), 0),
      unidades: countBy(entOk, e => splitU(e.unidad)), porTipo: countBy(ents, e => e.tipo || "Otro"), porEstado: countBy(ents, e => e.estado || "Sin estado"),
      competencias: [...new Set(ents.map(e => e.actividad).filter(Boolean))],
      porEstamento: sumBy(entOk, e => e.estamento || "Sin estamento", e => e.participantes),
      lista: ents.slice().sort((a, b) => norm(a.fecha).localeCompare(norm(b.fecha))).map(e => ({ fecha: norm(e.fecha), tipo: e.tipo || "", actividad: e.actividad || "", unidad: splitU(e.unidad).join(", "), guia: e.guia && e.guia !== "—" ? e.guia : "", participantes: numOrNull(e.participantes), minutos: numOrNull(e.minutos), estado: e.estado || "" }))
    };
    const evi = all("edicionesEVI").filter(e => inR(e.fechaEnvio || e.fecha || e.fechaCreacion, R));
    const evic = all("edicionesEVIClinico").filter(e => inR(e.fecha || e.fechaCreacion, R));
    const evSem = all("evidenciaSemana").filter(e => inR(e.fecha || e.fechaCreacion, R));
    const edu = codR.filter(c => c.familia === "recursosEdu");
    const mat = {
      evi: { n: evi.length, evidencias: evi.reduce((n, e) => n + (e.evidencias || []).length, 0), lista: evi.map(e => ({ num: e.numeroEdicion || "", fecha: norm(e.fechaEnvio || e.fecha), n: (e.evidencias || []).length, areas: [...new Set((e.evidencias || []).map(x => x.area).filter(Boolean))].join(", ") })) },
      evic: { n: evic.length, lista: evic.map(e => ({ num: e.numeroEdicion || "", fecha: norm(e.fecha), titulo: e.titulo || e.tema || "", publico: e.publico || "" })) },
      evSem: evSem.length,
      edu: { n: edu.length, porTipo: countBy(edu, c => c.tipo || "Otro"), lista: edu.map(c => ({ codigo: c.codigo || "", nombre: c.nombre || "", tipo: c.tipo || "", publico: c.publico || "", fecha: norm(c.fecha || c.fechaCreacion) })) },
      presentaciones: codR.filter(c => c.familia === "presentaciones").length, fichas: codR.filter(c => c.familia === "fichasTec").length
    };
    const partChamps = new Set(part.map(p => p.championId));
    const champ = {
      activos: champAct.length, total: champs.length, nombrados: champs.filter(c => inR(c.fechaNombramiento, R)).length,
      porUnidad: countBy(champAct, c => c.unidad || "Sin unidad"), porEstamento: countBy(champAct, c => c.estamento || "Sin estamento"), porGuia: countBy(champAct, c => c.guia || "Sin guía"),
      participaciones: part.length, participantes: partChamps.size, horas: r1(part.reduce((n, p) => n + n0(p.horas), 0)),
      porTipo: countBy(part, p => p.tipo || "Otro"), convocatorias: convs.length,
      tasa: champAct.length ? r1(champAct.filter(c => partChamps.has(c.id)).length / champAct.length * 100) : null
    };

    // ---------- Colaboración, reconocimientos ----------
    const colR = all("colaboraciones").filter(c => inR(c.fecha || c.fechaCreacion, R));
    const colP = all("colaboraciones").filter(c => inR(c.fecha || c.fechaCreacion, P));
    const art = all("articulaciones").filter(a => inR(a.fecha || a.fechaCreacion, R));
    const esInterna = c => /intern/i.test(c.tipo || "") || /huap|hospital de urgencia/i.test(c.institucion || "") || /local/i.test(c.influencia || "");
    const colMap = c => ({ fecha: norm(c.fecha || c.fechaCreacion), institucion: c.institucion || "", unidad: c.unidad || "", contacto: c.contacto || "", tipo: c.tipo || "", objetivo: c.objetivo || c.participacion || "", resultado: c.resultado || "", estado: c.estado || "", participantes: numOrNull(c.nParticipantes) });
    const colab = {
      n: colR.length + art.length, nP: colP.length, internas: colR.filter(esInterna).map(colMap), externas: colR.filter(c => !esInterna(c)).map(colMap).concat(art.map(a => colMap(Object.assign({ tipo: "Articulación" }, a)))),
      instituciones: new Set(colR.map(c => (c.institucion || "").trim()).concat(art.map(a => (a.institucion || "").trim())).filter(Boolean)).size
    };
    const recR = all("reconocimientos").filter(r => inR(r.fecha || r.fechaCreacion, R));
    const recP = all("reconocimientos").filter(r => inR(r.fecha || r.fechaCreacion, P));
    const recon = { n: recR.length, nP: recP.length, porUnidad: countBy(recR, r => r.unidad || "Sin unidad"), porTipo: countBy(recR, r => r.tipo || "Otro"),
      lista: recR.slice().sort((a, b) => norm(a.fecha).localeCompare(norm(b.fecha))).map(r => ({ fecha: norm(r.fecha), unidad: r.unidad || "", tipo: r.tipo || "", motivo: r.motivo || "", practica: r.buenaPractica || "" })) };

    // ---------- Hitos (registros reales del período) ----------
    const auto = [];
    hitosAll.forEach(h => auto.push({ fecha: norm(h.fecha), titulo: h.titulo || "Hito", desc: h.descripcion || "", tipo: h.modulo || "Hito", fuente: "hito" }));
    recR.forEach(r => auto.push({ fecha: norm(r.fecha), titulo: (r.tipo || "Reconocimiento") + " · " + (r.unidad || ""), desc: r.motivo || "", tipo: "Reconocimiento", fuente: "auto" }));
    evals.filter(e => /l[ií]nea\s*base/i.test(e.tipo || "")).forEach(e => auto.push({ fecha: evDate(e), titulo: "Línea base · " + (e.guia || "") + " · " + (e.unidad || ""), desc: glob(e) != null ? "Cumplimiento global " + fmtN(glob(e)) + "%" : "", tipo: "RNAO / BPSO", fuente: "auto" }));
    docs.filter(d => /vigente/i.test(estD(d)) && inR(docDate(d), R)).forEach(d => auto.push({ fecha: norm(docDate(d)), titulo: "Documento oficializado · " + (d.nombre || ""), desc: d.tipo || "", tipo: "Gestión documental", fuente: "auto" }));
    colR.filter(c => !esInterna(c)).forEach(c => auto.push({ fecha: norm(c.fecha), titulo: "Colaboración · " + (c.institucion || ""), desc: c.objetivo || "", tipo: "Colaboración", fuente: "auto" }));
    meses.forEach(ym => { const l = actsOk.filter(a => ymOf(a.fecha) === ym); if (l.length) auto.push({ fecha: ym + "-28", titulo: `${l.length} actividad(es) de capacitación`, desc: `${l.reduce((n, a) => n + n0(a.personasCapacitadas), 0)} persona(s) capacitada(s)`, tipo: "Capacitación", fuente: "auto" }); });

    // ---------- Indicadores UBPC (módulo de indicadores) ----------
    const IC = U.indicadoresCalc || {};
    const inds = all("indicadores");
    const sem = i => (IC.semaforo ? IC.semaforo(i) : "sd");
    const indU = { total: inds.length, verde: inds.filter(i => sem(i) === "verde").length, amarillo: inds.filter(i => sem(i) === "amarillo").length, rojo: inds.filter(i => sem(i) === "rojo").length };

    // ---------- Actividad mensual consolidada ----------
    const actividadMes = meses.map(ym => ({ ym,
      cap: acts.filter(a => ymOf(a.fecha) === ym).length, ent: ents.filter(a => ymOf(a.fecha) === ym).length,
      aud: nt.filter(m => String(m.periodo).slice(0, 7) === ym).length + evals.filter(e => ymOf(evDate(e)) === ym).length,
      otros: apoyo.filter(a => ymOf(a.fecha || a.fechaCreacion) === ym).length + colR.filter(c => ymOf(c.fecha) === ym).length + recR.filter(r => ymOf(r.fecha) === ym).length }));

    const planesTot = plNT.length + planesInt.length;
    return {
      v: 1, generado: new Date().toISOString(), R, P, meses, periodoLabel: periodoLabel(rec), anio: rec.anio,
      rnao, guias, nt: ntd, epi, apoyo: apoy, aud, docs: dd, cap, ent, mat, champ, colab, recon, hitosAuto: auto.sort((a, b) => a.fecha.localeCompare(b.fecha)), indU, actividadMes,
      planes: { total: planesTot, nt: plNT.length, rnao: planesInt.length, cerrados: plNT.filter(p => /cerrad|entregad|complet/i.test((p.estado || "") + (p.subestado || ""))).length + rnao.planesCerr },
      acompanamiento: { n: ents.length + apoyo.length, ent: ents.length, apoyo: apoyo.length },
      rondas: rondasIA(R, P)
    };
  }

  // Rondas Clínicas UBPC: se leen del módulo de Rondas (sin copiar registros).
  function rondasIA(R, P) {
    const A = U.rondas && U.rondas.api; if (!A) return null;
    const all = A.all(), arr = A.arr;
    const agg = l => {
      const cs = []; l.forEach(r => arr(r.compromisos).forEach(c => cs.push(Object.assign({ ronda: r }, c))));
      const cnt = g => { const m = {}; l.forEach(r => g(r).forEach(x => { if (x && x !== A.SIN_BAR) m[x] = (m[x] || 0) + 1; })); return Object.keys(m).map(k => ({ l: k, v: m[k] })).sort((a, b) => b.v - a.v); };
      const compr = { Adecuada: 0, Parcial: 0, Insuficiente: 0, "Sin evaluar": 0 }; l.forEach(r => compr[A.comprDe(r)]++);
      const ev = l.length - compr["Sin evaluar"];
      return { n: l.length, func: l.reduce((n, r) => n + (Number(r.funcionarios) || 0), 0), unidades: [...new Set(l.map(r => r.unidad).filter(Boolean))].sort(),
        practicas: cnt(r => [A.practicaDe(r)]), barreras: cnt(r => A.conOtro(r.barreras, r.barrerasOtro)), interv: cnt(r => A.conOtro(r.intervenciones, r.intervencionesOtro)),
        compr, pAdec: ev ? r1(compr.Adecuada / ev * 100) : null, cs, cerr: cs.filter(c => c.estado === "Cerrado").length, venc: cs.filter(A.vencido).length,
        pCump: cs.length ? r1(cs.filter(c => c.estado === "Cerrado").length / cs.length * 100) : null };
    };
    const l = all.filter(r => inR(A.dia(r), R)), lp = all.filter(r => inR(A.dia(r), P));
    const g = agg(l);
    g.P = agg(lp);
    g.porUnidad = g.unidades.map(un => { const x = agg(l.filter(r => r.unidad === un)); return { unidad: un, n: x.n, func: x.func, pAdec: x.pAdec, barrera: (x.barreras[0] || {}).l || "", comp: x.cs.length, cerr: x.cerr }; });
    g.porMes = {}; l.forEach(r => { const ym = A.dia(r).slice(0, 7); g.porMes[ym] = (g.porMes[ym] || 0) + 1; });
    return g;
  }

  /* ============================================================
     GRÁFICOS SVG (vectoriales, se convierten a imagen para Word)
     ============================================================ */
  const FONT = "Arial, Helvetica, sans-serif";
  function chartBarsV(items, o) {
    o = o || {}; const W = o.w || 640, H = o.h || 190, pl = 34, pr = 10, pt = 18, pb = 30;
    const vals = items.map(i => i.v).filter(v => v != null);
    const max = o.max || Math.max(1, ...vals, o.meta || 0) * (o.pct ? 1 : 1.12);
    const cw = (W - pl - pr) / Math.max(1, items.length), bw = Math.min(46, cw * .62);
    const y = v => pt + (H - pt - pb) * (1 - Math.max(0, Math.min(max, v)) / max);
    const ticks = o.pct ? [0, 50, 100] : [0, Math.round(max / 2), Math.round(max)];
    let g = ticks.map(t => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" stroke="#e3e8ee" stroke-width="1"/><text x="${pl - 5}" y="${y(t) + 3}" font-size="9" text-anchor="end" fill="#7b8a99" font-family="${FONT}">${t}${o.pct ? "%" : ""}</text>`).join("");
    items.forEach((it, i) => {
      const cx = pl + cw * i + cw / 2;
      g += `<text x="${cx}" y="${H - 12}" font-size="9" text-anchor="middle" fill="#4a5a6b" font-family="${FONT}">${esc(it.l)}</text>`;
      if (it.v == null) { g += `<text x="${cx}" y="${y(0) - 4}" font-size="8" text-anchor="middle" fill="#a3afbd" font-family="${FONT}">s/r</text>`; return; }
      const col = it.c || (o.meta != null ? (it.v >= o.meta ? C.pet : C.warn) : C.pet);
      g += `<rect x="${cx - bw / 2}" y="${y(it.v)}" width="${bw}" height="${Math.max(0.5, y(0) - y(it.v))}" rx="2" fill="${col}"/>
        <text x="${cx}" y="${y(it.v) - 4}" font-size="9" font-weight="bold" text-anchor="middle" fill="#17324d" font-family="${FONT}">${fmtN(r1(it.v))}${o.pct ? "%" : ""}</text>`;
    });
    if (o.meta != null) g += `<line x1="${pl}" x2="${W - pr}" y1="${y(o.meta)}" y2="${y(o.meta)}" stroke="${C.bad}" stroke-dasharray="5 3" stroke-width="1.3"/><text x="${W - pr}" y="${y(o.meta) - 4}" font-size="9" text-anchor="end" fill="${C.bad}" font-weight="bold" font-family="${FONT}">Meta ${o.meta}%</text>`;
    return `<svg class="ia-chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${g}</svg>`;
  }
  function chartStackV(items, series, o) {
    o = o || {}; const W = o.w || 640, H = o.h || 200, pl = 30, pr = 10, pt = 16, pb = 44;
    const tot = items.map(it => series.reduce((n, s) => n + n0(it[s.k]), 0));
    const max = Math.max(1, ...tot) * 1.12; const cw = (W - pl - pr) / Math.max(1, items.length), bw = Math.min(40, cw * .6);
    const y = v => pt + (H - pt - pb) * (1 - v / max);
    let g = [0, Math.round(max / 2)].map(t => `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" stroke="#e3e8ee"/><text x="${pl - 5}" y="${y(t) + 3}" font-size="9" text-anchor="end" fill="#7b8a99" font-family="${FONT}">${t}</text>`).join("");
    items.forEach((it, i) => {
      const cx = pl + cw * i + cw / 2; let acc = 0;
      series.forEach(s => { const v = n0(it[s.k]); if (!v) return; g += `<rect x="${cx - bw / 2}" y="${y(acc + v)}" width="${bw}" height="${y(acc) - y(acc + v)}" fill="${s.c}"/>`; acc += v; });
      if (tot[i]) g += `<text x="${cx}" y="${y(tot[i]) - 4}" font-size="9" font-weight="bold" text-anchor="middle" fill="#17324d" font-family="${FONT}">${tot[i]}</text>`;
      g += `<text x="${cx}" y="${H - 30}" font-size="9" text-anchor="middle" fill="#4a5a6b" font-family="${FONT}">${esc(it.l)}</text>`;
    });
    let lx = pl; series.forEach(s => { g += `<rect x="${lx}" y="${H - 14}" width="9" height="9" fill="${s.c}"/><text x="${lx + 13}" y="${H - 6}" font-size="9" fill="#4a5a6b" font-family="${FONT}">${esc(s.l)}</text>`; lx += 22 + s.l.length * 5.4; });
    return `<svg class="ia-chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${g}</svg>`;
  }
  function chartBarsH(items, o) {
    o = o || {}; if (!items.length) return "";
    const W = o.w || 640, rowH = 22, lw = o.lw || 190, H = items.length * rowH + 8 + (o.meta != null ? 12 : 0);
    const vals = items.map(i => i.v).filter(v => v != null);
    const max = o.max || Math.max(1, ...vals, o.meta || 0);
    const bx = lw + 8, bwMax = W - bx - 56;
    let g = "";
    items.forEach((it, i) => {
      const yy = 4 + i * rowH;
      g += `<text x="${lw}" y="${yy + 14}" font-size="10" text-anchor="end" fill="#33475b" font-family="${FONT}">${esc(String(it.l).length > 34 ? String(it.l).slice(0, 33) + "…" : it.l)}</text>
        <rect x="${bx}" y="${yy + 4}" width="${bwMax}" height="13" rx="2" fill="#eef2f6"/>`;
      if (it.v == null) { g += `<text x="${bx + 4}" y="${yy + 14}" font-size="9" fill="#8a97a6" font-family="${FONT}">Sin registro</text>`; return; }
      const w = Math.max(1, bwMax * Math.min(max, it.v) / max);
      const col = it.c || (o.meta != null ? (it.v >= o.meta ? C.pet : C.warn) : PAL[i % PAL.length]);
      g += `<rect x="${bx}" y="${yy + 4}" width="${w}" height="13" rx="2" fill="${col}"/><text x="${bx + bwMax + 6}" y="${yy + 14}" font-size="10" font-weight="bold" fill="#17324d" font-family="${FONT}">${fmtN(r1(it.v))}${o.pct ? "%" : ""}${it.s ? `<tspan font-weight="normal" fill="#7b8a99"> ${esc(it.s)}</tspan>` : ""}</text>`;
    });
    if (o.meta != null) { const mx = bx + bwMax * o.meta / max; g += `<line x1="${mx}" x2="${mx}" y1="2" y2="${H - 12}" stroke="${C.bad}" stroke-dasharray="4 3" stroke-width="1.2"/><text x="${mx}" y="${H - 2}" font-size="9" text-anchor="middle" fill="${C.bad}" font-weight="bold" font-family="${FONT}">Meta ${o.meta}%</text>`; }
    return `<svg class="ia-chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${g}</svg>`;
  }
  function chartStack1(parts, o) {
    o = o || {}; const W = o.w || 640, H = 46; const tot = parts.reduce((n, p) => n + p.v, 0); if (!tot) return "";
    let x = 0, g = "";
    parts.forEach((p, i) => { if (!p.v) return; const w = (W) * p.v / tot; g += `<rect x="${x}" y="0" width="${w}" height="22" fill="${p.c || PAL[i % PAL.length]}"/>${w > 26 ? `<text x="${x + w / 2}" y="15" font-size="10" font-weight="bold" text-anchor="middle" fill="#fff" font-family="${FONT}">${p.v}</text>` : ""}`; x += w; });
    let lx = 0; parts.forEach((p, i) => { if (!p.v) return; g += `<rect x="${lx}" y="31" width="9" height="9" fill="${p.c || PAL[i % PAL.length]}"/><text x="${lx + 13}" y="39" font-size="9.5" fill="#33475b" font-family="${FONT}">${esc(p.l)} (${Math.round(p.v / tot * 100)}%)</text>`; lx += 30 + (p.l.length + 6) * 5.3; });
    return `<svg class="ia-chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${g}</svg>`;
  }

  /* ============================================================
     PIEZAS DEL DOCUMENTO
     ============================================================ */
  const kpiGrid = (items, cols) => {
    cols = cols || 4; const rows = [];
    for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols));
    return `<table class="ia-kpis"><tbody>${rows.map(r => `<tr>${r.map(k => `<td class="ia-kpi${k.tone ? " ia-kpi--" + k.tone : ""}" style="width:${Math.floor(100 / cols)}%">
      <div class="ia-kpi__v">${k.v}</div><div class="ia-kpi__l">${esc(k.l)}</div>${k.s ? `<div class="ia-kpi__s">${k.s}</div>` : ""}</td>`).join("")}${r.length < cols ? `<td class="ia-kpi ia-kpi--blank" colspan="${cols - r.length}"></td>` : ""}</tr>`).join("")}</tbody></table>`;
  };
  const tabla = (heads, rows, o) => {
    o = o || {};
    if (!rows.length) return `<p class="ia-nodata">${o.vacio || "Sin registros en el período evaluado."}</p>`;
    const al = i => (o.al && o.al[i]) || "c";
    return `<table class="ia-tbl"><thead><tr>${heads.map((h, i) => `<th class="a-${al(i)}"${o.w && o.w[i] ? ` style="width:${o.w[i]}"` : ""}>${esc(h)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="a-${al(i)}">${c == null || c === "" ? "—" : c}</td>`).join("")}</tr>`).join("")}</tbody></table>${o.nota ? `<p class="ia-nota">${o.nota}</p>` : ""}`;
  };
  const deltaTxt = (a, b, unidad, menorMejor) => {
    if (a == null || b == null) return "";
    const d = r1(a - b); if (d === 0) return `<span class="ia-d ia-d--eq">= igual que ${esc(unidad || "el período anterior")}</span>`;
    const bueno = menorMejor ? d < 0 : d > 0;
    return `<span class="ia-d ${bueno ? "ia-d--up" : "ia-d--down"}">${d > 0 ? "▲ +" : "▼ "}${fmtN(d)}${unidad === "pts" ? " pts" : ""} vs año anterior</span>`;
  };
  // Sin registros el año anterior (0 o vacío) no se compara: evita «+7 vs año anterior» engañoso.
  const deltaN = (a, b, menorMejor) => (a == null || !b) ? "" : deltaTxt(a, b, "", menorMejor);
  const deltaP = (a, b, menorMejor) => (a == null || b == null) ? "" : deltaTxt(a, b, "pts", menorMejor);
  const cnt = v => v == null ? SR : String(v);
  const cntL = (list, v) => list ? String(v) : SR; // 0 real si hay base de registros

  function capHead(num, titulo, id, sub) {
    return `<div class="ia-cap__h" data-toc="1" data-toc-id="${id}" data-toc-t="${esc((num ? num + ". " : "") + titulo)}"><span class="ia-cap__n">${num || ""}</span><div><h1 class="ia-h1">${esc(titulo)}</h1>${sub ? `<div class="ia-cap__sub">${sub}</div>` : ""}</div></div>`;
  }
  let _sub = 0, _capN = 0;
  function h2(t, id) { _sub++; const num = _capN + "." + _sub; return `<h2 class="ia-h2" data-toc="2" data-toc-id="${id || "s" + num}" data-toc-t="${esc(num + " " + t)}"><span>${num}</span> ${esc(t)}</h2>`; }
  const h3 = t => `<h3 class="ia-h3">${esc(t)}</h3>`;

  // Campo editable (texto del informe). En exportación se imprime el contenido.
  function ed(ctx, key, ph, defHTML) {
    const val = (ctx.rec.textos || {})[key];
    const html = val != null && String(val).replace(/<[^>]*>|&nbsp;|\s/g, "") !== "" ? val : (defHTML || "");
    if (ctx.mode === "screen") {
      return `<div class="ia-ed${ctx.ro ? " ia-ed--ro" : ""}" ${ctx.ro ? "" : 'contenteditable="true"'} data-ed="${esc(key)}" data-ph="${esc(ph || "Escribe aquí…")}">${html}</div>`;
    }
    return html ? `<div class="ia-txt">${html}</div>` : `<p class="ia-pend">Sin contenido redactado.</p>`;
  }
  const bloque = (titulo, inner, cls) => `<div class="ia-blk ${cls || ""}">${titulo ? `<div class="ia-blk__t">${titulo}</div>` : ""}${inner}</div>`;

  /* ---------- Portada ---------- */
  function secPortada(ctx) {
    const r = ctx.rec, D = ctx.D, logoU = S().getConfig("informeAnual.logoUBPC", "");
    return `<section class="ia-full ia-cover" data-sec="portada">
      <div class="ia-cover__band"></div>
      <table class="ia-cover__logos"><tbody><tr>
        <td class="l"><img src="${HUAP_LOGO_SRC()}" alt="HUAP" class="ia-cover__logo"><div class="ia-cover__inst">Hospital de Urgencia<br>Asistencia Pública</div></td>
        <td class="r">${logoU ? `<img src="${logoU}" alt="UBPC" class="ia-cover__logo">` : `<div class="ia-cover__ubpc">UBPC</div>`}<div class="ia-cover__inst">Unidad de Buenas<br>Prácticas Clínicas</div></td>
      </tr></tbody></table>
      <div class="ia-cover__mid">
        <div class="ia-cover__kicker">Informe institucional</div>
        <div class="ia-cover__title">Informe Anual de Gestión</div>
        <div class="ia-cover__year">${esc(r.anio)}</div>
        <div class="ia-cover__rule"></div>
        <div class="ia-cover__unit">Unidad de Buenas Prácticas Clínicas · UBPC</div>
        <div class="ia-cover__sub">Subdirección de Gestión del Cuidado</div>
        <div class="ia-cover__per">${esc(D.periodoLabel)}</div>
      </div>
      <table class="ia-cover__meta"><tbody>
        <tr><td>Responsable de elaboración</td><td><b>${esc(r.responsable || "—")}</b>${r.cargo ? `<br><span>${esc(r.cargo)}</span>` : ""}</td></tr>
        <tr><td>Fecha de emisión</td><td><b>${fechaCL(r.fechaEmision || hoyISO())}</b></td></tr>
        <tr><td>Fecha de corte de los datos</td><td><b>${fechaCL(D.R.corte)}</b></td></tr>
        <tr><td>Versión · Estado</td><td><b>v${esc(r.version || 1)}</b> · ${esc(r.estado || "Borrador")}</td></tr>
        <tr><td>Código documental</td><td><b>${esc(r.codigo || "—")}</b></td></tr>
      </tbody></table>
      <div class="ia-cover__foot">Destinado a la Subdirección de Gestión del Cuidado y a la Dirección del HUAP</div>
    </section>`;
  }
  /* ---------- Índice ---------- */
  function secIndice(ctx) {
    const pag = ctx.rec.paginas || {};
    const items = ctx.toc.map(t => `<tr class="ia-idx__r ia-idx__r--${t.lvl}"><td class="t">${esc(t.t)}</td><td class="d"></td><td class="p"><span class="ia-idx-p" data-for="${t.id}">${pag[t.id] || "·"}</span></td></tr>`).join("");
    return `<section class="ia-cap ia-pb" data-sec="indice"><div class="ia-cap__h"><span class="ia-cap__n"></span><div><h1 class="ia-h1">Índice</h1></div></div>
      <table class="ia-idx"><tbody>${items}</tbody></table>
      ${ctx.mode === "screen" ? `<p class="ia-nota no-export">Los números de página se calculan al generar la vista previa o el PDF.</p>` : ""}</section>`;
  }
  /* ---------- Resumen ejecutivo ---------- */
  function secResumen(ctx, num) {
    const D = ctx.D;
    const k = [
      { v: fpct(D.rnao.global), l: "Cumplimiento RNAO / BPSO", s: D.rnao.global != null ? `${D.rnao.nEval} evaluación(es) · meta ${D.rnao.meta}%` : "" , tone: D.rnao.global == null ? "" : D.rnao.global >= D.rnao.meta ? "ok" : "warn" },
      { v: fpct(D.nt.prom), l: "Indicador Global NT 234", s: D.nt.prom != null ? `${D.nt.n} medición(es) · meta ${D.nt.meta}%` : "", tone: D.nt.prom == null ? "" : D.nt.prom >= D.nt.meta ? "ok" : "warn" },
      { v: cnt(D.cap.personas), l: "Funcionarios capacitados", s: D.cap.n ? `${D.cap.realizadas} actividad(es)` : "" },
      { v: D.planes.total ? String(D.planes.total) : SR, l: "Planes de mejora", s: D.planes.total ? `${D.planes.cerrados} cerrado(s)/entregado(s)` : "" }
    ];
    return `<section class="ia-cap ia-pb" data-sec="resumen">${capHead(num, "Resumen ejecutivo", "resumen", esc(D.periodoLabel) + " · datos al " + fechaCL(D.R.corte))}
      ${kpiGrid(k)}
      ${ctx.mode === "screen" && !ctx.ro ? `<div class="no-export ia-help"><button class="btn btn--ghost btn--sm" data-ia-act="resumen-cifras">📝 Insertar párrafo con las cifras del período</button> <span>Inserta un texto con las cifras registradas (sin interpretaciones) para que lo completes con tu análisis.</span></div>` : ""}
      ${bloque("Balance general del año", ed(ctx, "resumen", "Balance general del año: principales resultados, avances, brechas y desafíos…"))}
    </section>`;
  }
  function parrafoCifras(D) {
    const p = [];
    p.push(`Durante el período evaluado, ${D.periodoLabel.toLowerCase()}, con datos registrados en el Portal de Gestión Operativa al ${fechaCL(D.R.corte)}, la Unidad de Buenas Prácticas Clínicas registró:`);
    const li = [];
    if (D.rnao.nEval) li.push(`${D.rnao.nEval} evaluación(es) del Programa RNAO / BPSO, con un cumplimiento global promedio de ${fmtN(D.rnao.global)}% (meta ${D.rnao.meta}%).`);
    if (D.nt.n) li.push(`${D.nt.n} medición(es) de la Norma Técnica N.º 234, con un Indicador Global promedio de ${fmtN(D.nt.prom)}% (meta ${D.nt.meta}%); ${D.nt.unidadesEnMeta} de ${D.nt.porUnidad.length} unidad(es) con promedio en meta.`);
    if (D.epi.n && D.epi.inc != null) li.push(`Incidencia intrahospitalaria de lesiones por presión de ${fmtN(D.epi.inc)}% en ${D.epi.ev} paciente(s) evaluado(s).`);
    if (D.cap.realizadas) li.push(`${D.cap.realizadas} actividad(es) de capacitación con ${D.cap.personas} funcionario(s) capacitado(s)${D.cap.cobertura != null ? ` (cobertura ${fmtN(D.cap.cobertura)}%)` : ""}.`);
    if (D.ent.n) li.push(`${D.ent.n} entrenamiento(s) clínico(s) en el puesto de trabajo${D.ent.participantes ? ` con ${D.ent.participantes} participante(s)` : ""}.`);
    if (D.docs.n) li.push(`${D.docs.n} documento(s) gestionado(s), ${D.docs.oficializados} oficializado(s) (vigentes).`);
    if (D.planes.total) li.push(`${D.planes.total} plan(es) de mejora o implementación.`);
    if (D.colab.n) li.push(`${D.colab.n} colaboración(es) con ${D.colab.instituciones} institución(es) o unidad(es).`);
    if (D.recon.n) li.push(`${D.recon.n} reconocimiento(s) entregado(s).`);
    if (D.champ.activos) li.push(`${D.champ.activos} Champion(s) activo(s) en la Red Champion HUAP.`);
    return `<p>${esc(p[0])}</p>` + (li.length ? `<ul>${li.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p>No hay registros en los módulos para el período.</p>`) + `<p><i>[Completa aquí el análisis: logros, brechas y desafíos.]</i></p>`;
  }
  /* ---------- Presentación ---------- */
  function secPresentacion(ctx, num) {
    const pil = PILARES.map(p => `<tr><td class="ia-pil__n">${p.n}</td><td><b>${esc(p.t)}</b>${ed(ctx, "pres.p" + p.n, "Descripción del pilar…", esc(p.d))}</td></tr>`).join("");
    return `<section class="ia-cap ia-pb" data-sec="presentacion">${capHead(num, "Presentación de la Unidad", "presentacion")}
      <table class="ia-two"><tbody><tr><td>${bloque("Propósito", ed(ctx, "pres.proposito", "Propósito de la Unidad de Buenas Prácticas Clínicas…"))}</td>
        <td>${bloque("Valores institucionales", ed(ctx, "pres.valores", "Valores que guían el trabajo de la Unidad…"))}</td></tr></tbody></table>
      ${bloque("Objetivos", ed(ctx, "pres.objetivos", "Objetivo general y objetivos específicos de la Unidad…"))}
      ${h3("Cartera de servicios · cuatro pilares")}
      <table class="ia-pil"><tbody>${pil}</tbody></table>
    </section>`;
  }
  /* ---------- Gestión anual en cifras ---------- */
  function secCifras(ctx, num) {
    const D = ctx.D;
    const k = [
      { v: fpct(D.rnao.global), l: "Cumplimiento RNAO / BPSO", s: deltaP(D.rnao.global, D.rnao.globalP) || (D.rnao.global != null ? "meta " + D.rnao.meta + "%" : ""), tone: D.rnao.global == null ? "" : D.rnao.global >= D.rnao.meta ? "ok" : "warn" },
      { v: fpct(D.nt.prom), l: "Indicador Global NT 234", s: deltaP(D.nt.prom, D.nt.promP) || (D.nt.prom != null ? "meta " + D.nt.meta + "%" : ""), tone: D.nt.prom == null ? "" : D.nt.prom >= D.nt.meta ? "ok" : "warn" },
      { v: fpct(D.epi.inc), l: "Incidencia LPP intrahospitalaria", s: deltaP(D.epi.inc, D.epi.P.inc, true) },
      { v: D.indU.total ? `${D.indU.verde}/${D.indU.total}` : SR, l: "Indicadores UBPC en meta", s: D.indU.total ? "estado vigente a la fecha de corte" : "" },
      { v: D.aud.total ? String(D.aud.total) : SR, l: "Auditorías y mediciones", s: D.aud.total ? `NT 234 ${D.aud.ntMed} · RNAO ${D.aud.rnao} · LPP ${D.aud.epi}` : "" },
      { v: D.planes.total ? String(D.planes.total) : SR, l: "Planes de mejora", s: D.planes.total ? `${D.planes.cerrados} cerrado(s) / entregado(s)` : "" },
      { v: D.rnao.guiasTotal ? String(D.rnao.guiasActivas) : SR, l: "Guías BPSO activas", s: D.rnao.unidades ? `${D.rnao.unidades} unidad(es) evaluada(s)` : "" },
      { v: D.cap.n ? String(D.cap.realizadas) : SR, l: "Actividades de capacitación", s: deltaN(D.cap.realizadas, D.cap.nP) },
      { v: cnt(D.cap.personas), l: "Funcionarios capacitados", s: deltaN(D.cap.personas, D.cap.personasP) },
      { v: fpct(D.cap.cobertura), l: "Cobertura de capacitación", s: D.cap.cobertura != null ? "capacitados / población objetivo" : "" },
      { v: D.acompanamiento.n ? String(D.acompanamiento.n) : SR, l: "Acompañamiento clínico", s: D.acompanamiento.n ? `${D.acompanamiento.ent} entrenamiento(s) · ${D.acompanamiento.apoyo} intervención(es)` : "" },
      { v: D.docs.n ? String(D.docs.n) : SR, l: "Documentos gestionados", s: deltaN(D.docs.n, D.docs.nP) },
      { v: D.colab.n ? String(D.colab.n) : SR, l: "Colaboraciones", s: D.colab.n ? `${D.colab.instituciones} institución(es)/unidad(es)` : "" },
      { v: D.recon.n ? String(D.recon.n) : SR, l: "Reconocimientos", s: deltaN(D.recon.n, D.recon.nP) },
      { v: D.champ.total ? String(D.champ.activos) : SR, l: "Champions activos", s: D.champ.participaciones ? `${D.champ.participaciones} participación(es)` : "" },
      { v: (D.mat.evi.n + D.mat.evic.n + D.mat.edu.n) ? String(D.mat.evi.n + D.mat.evic.n + D.mat.edu.n) : SR, l: "Material educativo", s: (D.mat.evi.n + D.mat.evic.n + D.mat.edu.n) ? `EVI ${D.mat.evi.n} · EVI Clínico ${D.mat.evic.n} · otros ${D.mat.edu.n}` : "" }
    ];
    const am = D.actividadMes.map(m => Object.assign({ l: mesLab(m.ym) }, m));
    const hayAct = am.some(m => m.cap + m.ent + m.aud + m.otros > 0);
    const comp = [
      ["Evaluaciones RNAO / BPSO", D.rnao.nEvalP, D.rnao.nEval], ["Cumplimiento RNAO / BPSO (%)", D.rnao.globalP, D.rnao.global, "p"],
      ["Indicador Global NT 234 (%)", D.nt.promP, D.nt.prom, "p"], ["Incidencia LPP intrahospitalaria (%)", D.epi.P.inc, D.epi.inc, "p", true],
      ["Actividades de capacitación", D.cap.nP, D.cap.realizadas], ["Funcionarios capacitados", D.cap.personasP, D.cap.personas],
      ["Entrenamientos en puesto de trabajo", D.ent.nP, D.ent.n], ["Documentos gestionados", D.docs.nP, D.docs.n],
      ["Colaboraciones", D.colab.nP, D.colab.n], ["Reconocimientos", D.recon.nP, D.recon.n]
    ];
    const hayPrev = comp.some(c => c[1]);
    const compRows = comp.map(c => {
      const pr = c[1] ? c[1] : null, ac = c[2] != null && (c[2] || c[1]) ? c[2] : (c[2] || null);
      const f = v => v == null ? SR : c[3] === "p" ? fpct(v) : String(v);
      const d = pr != null && ac != null ? r1(ac - pr) : null;
      const bueno = d == null ? null : c[4] ? d < 0 : d > 0;
      return [esc(c[0]), f(pr), `<b>${f(ac)}</b>`, d == null ? "—" : `<span class="ia-d ${d === 0 ? "ia-d--eq" : bueno ? "ia-d--up" : "ia-d--down"}">${d > 0 ? "▲ +" : d < 0 ? "▼ " : "= "}${fmtN(d)}${c[3] === "p" ? " pts" : ""}</span>`];
    });
    return `<section class="ia-cap ia-pb" data-sec="cifras">${capHead(num, "Gestión anual en cifras", "cifras", "Dashboard ejecutivo consolidado automáticamente desde los módulos del portal")}
      ${kpiGrid(k, 4)}
      <p class="ia-nota">«Sin registro» indica que no hay datos ingresados en el módulo para el período; un 0 corresponde a un resultado real registrado.</p>
      ${hayAct ? bloque("Actividad registrada por mes", chartStackV(am, [{ k: "cap", l: "Capacitaciones", c: C.pet }, { k: "ent", l: "Entrenamientos", c: C.pet2 }, { k: "aud", l: "Auditorías y mediciones", c: C.az2 }, { k: "otros", l: "Intervenciones, colaboraciones y reconocimientos", c: "#9aa8b6" }], { h: 210 }), "ia-avoid") : ""}
      ${hayPrev ? bloque("Comparación con el mismo período del año anterior", tabla(["Indicador", String(Number(D.anio) - 1), String(D.anio), "Variación"], compRows, { al: ["l", "c", "c", "c"], w: ["46%", "16%", "16%", "22%"] }), "ia-avoid") : `<p class="ia-nota">No hay registros del año anterior para comparar.</p>`}
    </section>`;
  }

  /* ---------- Portada divisoria de pilar ---------- */
  function divisor(p, kpis, num) {
    return `<section class="ia-full ia-div ia-pb" data-sec="div${p.n}">
      <div class="ia-div__top"><div class="ia-div__k">Capítulo ${num}</div><div class="ia-div__n">Pilar ${p.n}</div></div>
      <div class="ia-div__mid"><div class="ia-div__t">${esc(p.t)}</div><div class="ia-div__rule"></div><div class="ia-div__d">${esc(p.d)}</div></div>
      <div class="ia-div__kpis">${kpiGrid(kpis, kpis.length > 3 ? 4 : 3)}</div>
    </section>`;
  }

  /* ---------- Pilar 1 ---------- */
  function secP1(ctx, num) {
    const D = ctx.D, N = D.nt, Ep = D.epi;
    const kp = [
      { v: D.apoyo.n ? String(D.apoyo.n) : SR, l: "Procesos intervenidos" }, { v: D.aud.total ? String(D.aud.total) : SR, l: "Auditorías y mediciones" },
      { v: fpct(N.prom), l: "Indicador Global NT 234 · acumulado" }, { v: fpct(Ep.inc), l: "Incidencia LPP intrahospitalaria" }];
    const estApoyo = sortObj(D.apoyo.porEstado);
    const apoyoRows = D.apoyo.lista.map(a => [esc(a.unidad), esc(a.problema), esc(a.intervencion), esc(a.resultado), esc(a.estado)]);
    const ntMes = D.meses.map(ym => ({ l: mesLab(ym), v: N.mesInst[ym] }));
    const ntRows = N.porUnidad.map(x => [`<b>${esc(x.unidad)}</b>`, String(x.n), fpct(x.prom), fpct(x.ultimo), `${x.enMeta}/${x.n}`, x.prev != null ? fpct(x.prev) : SR, x.prom == null ? "—" : `<span class="ia-chip ia-chip--${x.prom >= N.meta ? "ok" : x.prom >= N.meta - 10 ? "warn" : "bad"}">${x.prom >= N.meta ? "En meta" : x.prom >= N.meta - 10 ? "Seguimiento" : "Intervención"}</span>`]);
    const unis = [...new Set(N.porUnidad.map(x => x.unidad).concat(Ep.porUnidad.map(x => x.unidad)))].sort();
    const resU = unis.map(un => { const a = N.porUnidad.find(x => x.unidad === un) || {}, b = Ep.porUnidad.find(x => x.unidad === un) || {};
      return [`<b>${esc(un)}</b>`, fpct(a.prom), b.n ? String(b.ev) : SR, b.n ? String(b.intra) : SR, fpct(b.inc), fpct(b.prev)]; });
    const brAuto = [];
    N.bajoMeta.sort((a, b) => a.prom - b.prom).forEach(x => brAuto.push(`${x.unidad}: Indicador Global NT 234 acumulado ${fmtN(x.prom)}% (meta ${N.meta}%).`));
    [["Valoración de riesgo de LPP", N.ind.val], ["2 medidas de prevención indicadas", N.ind.ind], ["2 medidas de prevención ejecutadas", N.ind.eje]].forEach(([l, v]) => { if (v != null && v < N.meta) brAuto.push(`${l}: ${fmtN(v)}% acumulado institucional (bajo la meta de ${N.meta}%).`); });
    const plRows = N.planes.lista.map(p => [`<b>${esc(p.unidad)}</b>`, esc(p.estado + (p.sub ? " · " + p.sub : "")), fechaCL(p.solicitud), fechaCL(p.plazo), esc(p.indicadores)]);
    _capN = num; _sub = 0;
    return divisor(PILARES[0], kp, num) + `<section class="ia-cap ia-pb" data-sec="p1">${capHead(num, "Pilar 1 · " + PILARES[0].t, "p1")}
      ${h2("Procesos intervenidos e intervenciones realizadas")}
      ${kpiGrid([{ v: D.apoyo.n ? String(D.apoyo.n) : SR, l: "Procesos de apoyo registrados" }, { v: D.apoyo.n ? String(D.apoyo.unidades) : SR, l: "Unidades intervenidas" }].concat(estApoyo.slice(0, 2).map(e => ({ v: String(e.v), l: e.l }))), 4)}
      ${tabla(["Unidad", "Problema / brecha", "Intervención", "Resultado", "Estado"], apoyoRows, { al: ["l", "l", "l", "l", "c"], w: ["15%", "24%", "24%", "24%", "13%"] })}
      ${h2("Auditorías clínicas y mediciones")}
      ${kpiGrid([{ v: cntL(D.aud.total, D.aud.ntMed), l: "Mediciones NT 234 (unidad/mes)" }, { v: cntL(D.aud.total, D.aud.rnao), l: "Evaluaciones de guías RNAO" }, { v: cntL(D.aud.total, D.aud.epi), l: "Registros de vigilancia LPP" }, { v: cntL(D.aud.total, D.aud.informes), l: "Informes de auditoría codificados" }])}
      ${D.aud.lista.length ? tabla(["Código", "Informe de auditoría", "Fecha", "Responsable"], D.aud.lista.map(a => [esc(a.codigo), esc(a.nombre), fechaCL(a.fecha), esc(a.responsable)]), { al: ["c", "l", "c", "l"] }) : ""}
      ${h2("Rondas Clínicas UBPC")}
      ${(() => { const Rd = D.rondas; if (!Rd || !Rd.n) return `<p class="ia-nodata">Sin rondas clínicas registradas en el período.</p>`;
        const sem = v => v == null ? "—" : `<span class="ia-chip ia-chip--${v >= 80 ? "ok" : v >= 60 ? "warn" : "bad"}">${fmtN(v)}%</span>`;
        return kpiGrid([{ v: String(Rd.n), l: "Rondas realizadas", s: deltaN(Rd.n, Rd.P.n) }, { v: String(Rd.unidades.length), l: "Unidades intervenidas", s: deltaN(Rd.unidades.length, Rd.P.unidades.length) },
            { v: fpct(Rd.pAdec), l: "Comprensión adecuada del personal", s: deltaP(Rd.pAdec, Rd.P.pAdec) }, { v: Rd.cs.length ? Rd.cerr + "/" + Rd.cs.length : SR, l: "Compromisos de mejora cumplidos", s: Rd.venc ? Rd.venc + " vencido(s)" : "" }], 4)
          + (D.meses.some(ym => Rd.porMes[ym]) ? bloque("Rondas realizadas por mes", chartBarsV(D.meses.map(ym => ({ l: mesLab(ym), v: Rd.porMes[ym] || 0 })), { h: 150 }), "ia-avoid") : "")
          + tabla(["Unidad", "Rondas", "Funcionarios", "Comprensión adecuada", "Barrera principal", "Compromisos cumplidos"], Rd.porUnidad.map(x => [`<b>${esc(x.unidad)}</b>`, String(x.n), String(x.func), sem(x.pAdec), esc(x.barrera || "—"), x.comp ? x.cerr + "/" + x.comp : "—"]), { al: ["l", "c", "c", "c", "l", "c"] })
          + tabla(["Buena práctica clínica evaluada", "Rondas"], Rd.practicas.map(x => [esc(x.l), String(x.v)]), { al: ["l", "c"] })
          + (Rd.barreras.length ? bloque("Principales barreras identificadas", `<ul class="ia-ul">${Rd.barreras.slice(0, 5).map(x => `<li>${esc(x.l)} · ${x.v} ronda(s)</li>`).join("")}</ul>`) : "")
          + `<p class="ia-nota">Fuente: módulo Rondas Clínicas UBPC (NT 234 y Programa BPSO). El detalle por ronda está en Reportes → Rondas Clínicas UBPC.</p>`; })()}
      ${h2("Resultados de la Norma Técnica N.º 234")}
      ${N.n ? `${kpiGrid([{ v: fpct(N.prom), l: "Indicador Global NT 234 (acumulado del período)", s: deltaP(N.prom, N.promP) || "meta " + N.meta + "%", tone: N.prom >= N.meta ? "ok" : "warn" }, { v: String(N.n), l: "Mediciones registradas" }, { v: `${N.unidadesEnMeta}/${N.porUnidad.length}`, l: "Unidades con promedio en meta" }, { v: N.planes.total ? String(N.planes.total) : SR, l: "Planes de mejora NT 234" }])}
        ${bloque("Evolución mensual del Indicador Global institucional (2 medidas de prevención ejecutadas)", chartBarsV(ntMes, { pct: true, max: 100, meta: N.meta, h: 190 }), "ia-avoid")}
        ${tabla(["Unidad", "Mediciones", "Acumulado", "Último mes", "Meses en meta", "Período anterior", "Estado"], ntRows, { al: ["l", "c", "c", "c", "c", "c", "c"] })}` : `<p class="ia-nodata">Sin mediciones de la Norma Técnica N.º 234 registradas en el período.</p>`}
      ${h2("Indicadores de prevención de lesiones por presión")}
      ${N.n ? bloque("", chartBarsH([{ l: "Valoración de riesgo de LPP", v: N.ind.val }, { l: "2 medidas indicadas (local)", v: N.ind.ind }, { l: "2 medidas ejecutadas (Global NT 234)", v: N.ind.eje }].concat(N.ind.a8 != null ? [{ l: "Auditoría local · 8 medidas", v: N.ind.a8 }] : []), { pct: true, max: 100, meta: N.meta, lw: 220 }) + `<p class="ia-nota">Promedio de las mediciones mensuales por unidad del período. Cada indicador es independiente: no se suman ni promedian entre sí.</p>`, "ia-avoid") : `<p class="ia-nodata">Sin registros.</p>`}
      ${h2("Epidemiología de lesiones por presión")}
      ${Ep.n ? `${kpiGrid([{ v: cnt(Ep.ev), l: "Pacientes evaluados" }, { v: cnt(Ep.intra), l: "LPP intrahospitalarias" }, { v: fpct(Ep.inc), l: "Incidencia intrahospitalaria", s: deltaP(Ep.inc, Ep.P.inc, true) }, { v: fpct(Ep.prev), l: "Prevalencia", s: deltaP(Ep.prev, Ep.P.prev, true) }])}
        ${Ep.porMes.some(m => m.v != null) ? bloque("Incidencia intrahospitalaria mensual (%)", chartBarsV(Ep.porMes.map(m => ({ l: mesLab(m.ym), v: m.v, c: C.az2 })), { pct: true, h: 170 }), "ia-avoid") : ""}
        <p class="ia-nota">Solo registros validados. Se suman los conteos mensuales del período (un paciente puede contarse en meses distintos).</p>` : `<p class="ia-nodata">Sin registros validados de vigilancia de LPP en el período.</p>`}
      ${h2("Resultados por unidad y servicio")}
      ${tabla(["Unidad / servicio", "Global NT 234", "Evaluados LPP", "LPP intrahosp.", "Incidencia", "Prevalencia"], resU, { al: ["l", "c", "c", "c", "c", "c"] })}
      ${h2("Brechas identificadas")}
      ${brAuto.length ? bloque("Brechas según los registros del período", `<ul class="ia-ul">${brAuto.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`) : ""}
      ${bloque("Otras brechas identificadas", ed(ctx, "p1.brechas", "Brechas detectadas en flujos, procesos o registros…"))}
      ${h2("Planes de mejora y estado de cumplimiento")}
      ${N.planes.total ? kpiGrid(sortObj(N.planes.porEstado, 4).map(e => ({ v: String(e.v), l: e.l })), 4) : ""}
      ${tabla(["Unidad", "Estado", "Solicitud", "Plazo", "Indicadores a trabajar"], plRows, { al: ["l", "c", "c", "c", "l"], w: ["17%", "17%", "12%", "12%", "42%"], vacio: "Sin planes de mejora NT 234 solicitados en el período." })}
      ${h2("Análisis y recomendaciones")}
      ${ed(ctx, "p1.analisis", "Análisis del pilar y recomendaciones para la gestión del cuidado…")}
    </section>`;
  }
  /* ---------- Pilar 2 ---------- */
  function secP2(ctx, num) {
    const D = ctx.D, d = D.docs;
    _capN = num; _sub = 0;
    const kp = [{ v: d.n ? String(d.n) : SR, l: "Documentos gestionados" }, { v: cntL(d.n, d.oficializados), l: "Oficializados (vigentes)" }, { v: cntL(d.n, d.revision), l: "En revisión" }, { v: cntL(d.n, d.pendientes), l: "Pendientes de aprobación" }];
    const COLS = { "Borrador": "#9aa8b6", "En revisión": C.warn, "Vigente": C.pet, "Enviado a Calidad": C.az2, "Obsoleto": "#5b6b7c" };
    const ciclo = Object.keys(d.porEstado).map(k => ({ l: k, v: d.porEstado[k], c: COLS[k] }));
    const lista = d.lista.slice(0, 40).map(x => [esc(x.nombre) + (x.codigo ? `<div class="ia-cod">${esc(x.codigo)}</div>` : ""), esc(x.tipo), esc(x.version), esc(x.unidad), esc(x.estado), fechaCL(x.fecha)]);
    return divisor(PILARES[1], kp, num) + `<section class="ia-cap ia-pb" data-sec="p2">${capHead(num, "Pilar 2 · " + PILARES[1].t, "p2")}
      ${h2("Estado del ciclo documental")}
      ${kpiGrid([{ v: d.n ? String(d.n) : SR, l: "Documentos gestionados", s: deltaN(d.n, d.nP) }, { v: cntL(d.n, d.elaborados), l: "Elaborados (versión 1)" }, { v: cntL(d.n, d.actualizados), l: "Actualizados (nueva versión)" }, { v: cntL(d.n, d.oficializados), l: "Oficializados (vigentes)" },
        { v: cntL(d.n, d.revision), l: "En revisión" }, { v: cntL(d.n, d.pendientes), l: "Pendientes de aprobación", s: d.n ? "enviados a Calidad" : "" }, { v: cntL(d.n, d.borrador), l: "En borrador" }, { v: cntL(d.n, d.obsoletos), l: "Obsoletos" }], 4)}
      ${ciclo.length ? bloque("Distribución por estado del ciclo documental", chartStack1(ciclo), "ia-avoid") : ""}
      ${h2("Documentos del período")}
      ${tabla(["Documento", "Tipo", "Versión", "Unidad responsable", "Estado", "Fecha"], lista, { al: ["l", "c", "c", "l", "c", "c"], w: ["34%", "13%", "8%", "19%", "14%", "12%"], nota: d.lista.length > 40 ? `Se muestran 40 de ${d.lista.length} documentos.` : "" })}
      ${h2("Participación de unidades y servicios")}
      ${Object.keys(d.porUnidad).length ? bloque("", chartBarsH(sortObj(d.porUnidad, 12).map(x => ({ l: x.l, v: x.v })), { lw: 200 }), "ia-avoid") : `<p class="ia-nodata">Sin registros.</p>`}
      ${h2("Protocolos de enfermería y documentos de trabajo")}
      <table class="ia-two"><tbody><tr>
        <td>${bloque("Control de protocolos de enfermería", d.protocolos.total ? tabla(["Vigencia", "Protocolos"], sortObj(d.protocolos.porVigencia).map(x => [esc(x.l), String(x.v)]), { al: ["l", "c"] }) + `<p class="ia-nota">${d.protocolos.periodo} con fecha en el período · estado vigente a la fecha de corte.</p>` : `<p class="ia-nodata">Sin registros.</p>`)}</td>
        <td>${bloque("Documentos de trabajo del portal", d.trabajo.n ? tabla(["Estado", "Documentos"], sortObj(d.trabajo.porEstado).map(x => [esc(x.l), String(x.v)]), { al: ["l", "c"] }) : `<p class="ia-nodata">Sin registros en el período.</p>`)}</td>
      </tr></tbody></table>
      ${h2("Principales avances y pendientes")}
      ${d.pendLista.length ? bloque("Documentos pendientes a la fecha de corte", tabla(["Documento", "Estado", "Unidad"], d.pendLista.slice(0, 25).map(x => [esc(x.nombre), esc(x.estado), esc(x.unidad)]), { al: ["l", "c", "l"] })) : ""}
      ${ed(ctx, "p2.avances", "Principales avances y pendientes de la gestión documental…")}
    </section>`;
  }
  /* ---------- Pilar 3 ---------- */
  function secP3(ctx, num) {
    const D = ctx.D, R3 = D.rnao;
    _capN = num; _sub = 0;
    const kp = [{ v: R3.guiasTotal ? String(R3.guiasActivas) : SR, l: "Guías BPSO activas" }, { v: fpct(R3.global), l: "Cumplimiento global" }, { v: R3.nEval ? String(R3.nEval) : SR, l: "Evaluaciones" }, { v: D.champ.total ? String(D.champ.activos) : SR, l: "Champions activos" }];
    const etapaActual = g => { const e = g.etapas.filter(x => x.n > 0 && x.k !== "sostenibilidad"); return e.length ? e[e.length - 1].l : "Sin registros"; };
    const resumenG = D.guias.map(g => [`<b>${esc(g.nombre)}</b>${g.area ? `<div class="ia-cod">${esc(g.area)}</div>` : ""}`, esc(g.estado || "—"), String(g.unidades.length), g.nLB ? String(g.nLB) : SR, fpct(g.global), esc(etapaActual(g))]);
    const conDatos = g => g.nEval || g.nLB || g.planes.length || g.champs || g.caps || g.ents || g.acciones.total || g.comite.length;
    const sinDatos = D.guias.filter(g => !conDatos(g));
    const guiasHTML = D.guias.filter(conDatos).map(g => {
      const etRows = g.etapas.map((e, i) => [`<b>${i + 1}. ${esc(e.l)}</b>`, e.n ? `<span class="ia-chip ia-chip--ok">Con registros</span>` : (e.k === "sostenibilidad" ? `<span class="ia-chip">Registro manual</span>` : `<span class="ia-chip">Sin registro</span>`), esc(e.det || "—"),
        ctx.mode === "screen" ? `<div class="ia-ed ia-ed--cell${ctx.ro ? " ia-ed--ro" : ""}" ${ctx.ro ? "" : 'contenteditable="true"'} data-ed="p3.${g.slug}.et.${e.k}" data-ph="Comentario…">${(ctx.rec.textos || {})["p3." + g.slug + ".et." + e.k] || ""}</div>` : ((ctx.rec.textos || {})["p3." + g.slug + ".et." + e.k] || "")]);
      const cmp = g.porUnidad.map(x => [`<b>${esc(x.unidad)}</b>`, x.lb != null ? fpct(x.lb) + `<div class="ia-cod">${fechaCL(x.lbFecha)}</div>` : SR, x.ult != null ? fpct(x.ult) + `<div class="ia-cod">${fechaCL(x.ultFecha)}</div>` : SR, x.lb != null && x.ult != null ? `<span class="ia-d ${x.ult - x.lb >= 0 ? "ia-d--up" : "ia-d--down"}">${x.ult - x.lb >= 0 ? "▲ +" : "▼ "}${fmtN(r1(x.ult - x.lb))} pts</span>` : "—", String(x.nEval)]);
      const info = [g.lider ? `<b>Líder de guía:</b> ${esc(g.lider)}${g.liderUnidad && g.liderUnidad !== "—" ? " (" + esc(g.liderUnidad) + ")" : ""}` : "", g.resolucion ? `<b>Resolución:</b> ${esc(g.resolucion)}` : "", g.unidades.length ? `<b>Unidades implementadoras:</b> ${g.unidades.map(esc).join(", ")}` : ""].filter(Boolean).join("<br>");
      return `<div class="ia-guia">${h2("Guía · " + g.nombre, "g-" + g.slug)}
        <div class="ia-guia__info">${info || `<span class="ia-sr">Sin datos de la guía registrados</span>`}</div>
        ${kpiGrid([{ v: fpct(g.global), l: "Cumplimiento global del período", s: g.global != null ? "meta " + g.meta + "%" : "", tone: g.global == null ? "" : g.global >= g.meta ? "ok" : "warn" }, { v: String(g.nEval), l: "Evaluaciones en el período" }, { v: g.champs ? `${g.champsAct}/${g.champs}` : SR, l: "Champions activos" }, { v: g.planes.length ? String(g.planes.length) : SR, l: "Planes de implementación" }])}
        ${h3("Etapas de implementación")}
        ${tabla(["Etapa", "Estado", "Registros en el portal", "Comentario"], etRows, { al: ["l", "c", "l", "l"], w: ["19%", "15%", "33%", "33%"] })}
        ${h3("Línea base y evaluaciones posteriores por unidad")}
        ${tabla(["Unidad", "Línea base", "Última evaluación del período", "Variación", "Evaluaciones"], cmp, { al: ["l", "c", "c", "c", "c"], vacio: "Sin mediciones registradas para esta guía." })}
        ${g.indicadores.length ? bloque("Indicadores de la guía (última evaluación del período por unidad, promedio)", chartBarsH(g.indicadores.map(i => ({ l: i.l, v: i.v })), { pct: true, max: 100, meta: g.meta, lw: 230 }), "ia-avoid") : ""}
        ${g.planes.length ? h3("Planes de implementación") + tabla(["Unidad", "Objetivo / brecha", "Inicio", "Término", "Acciones", "Estado"], g.planes.map(p => [esc(p.unidad), esc(p.objetivo), fechaCL(p.inicio), fechaCL(p.fin), p.acciones ? `${p.accDone}/${p.acciones} completadas` : "—", esc(p.estado)]), { al: ["l", "l", "c", "c", "c", "c"] }) : ""}
        ${g.comite.length ? h3("Comité implementador") + tabla(["Nombre", "Cargo", "Unidad"], g.comite.map(c => [esc(c.nombre), esc(c.cargo), esc(c.unidad)]), { al: ["l", "l", "l"], w: ["36%", "28%", "36%"] }) : ""}
        ${bloque("Brechas, avances y desafíos de la guía", ed(ctx, "p3." + g.slug + ".analisis", "Brechas, avances y desafíos de esta guía…"))}
      </div>`;
    }).join("");
    const champG = D.guias.filter(g => g.champs).map(g => [esc(g.nombre), String(g.champsAct), String(g.champs), String(g.part), fnum(g.horas)]);
    return divisor(PILARES[2], kp, num) + `<section class="ia-cap ia-pb" data-sec="p3">${capHead(num, "Pilar 3 · " + PILARES[2].t, "p3")}
      ${h2("Estado general del programa")}
      ${kpiGrid([{ v: R3.guiasTotal ? String(R3.guiasActivas) : SR, l: "Guías BPSO activas", s: R3.guiasTotal ? `${R3.guiasTotal} registrada(s)` : "" }, { v: fpct(R3.global), l: "Cumplimiento global promedio", s: deltaP(R3.global, R3.globalP) || (R3.global != null ? "meta " + R3.meta + "%" : ""), tone: R3.global == null ? "" : R3.global >= R3.meta ? "ok" : "warn" },
        { v: R3.nEval ? String(R3.nEval) : SR, l: "Evaluaciones del período", s: R3.nEval ? `${R3.nLB} de línea base` : "" }, { v: R3.unidades ? String(R3.unidades) : SR, l: "Unidades implementadoras evaluadas" },
        { v: R3.planes ? String(R3.planes) : SR, l: "Planes de implementación", s: R3.planes ? `${R3.planesCerr} cerrado(s)` : "" }, { v: D.champ.total ? String(D.champ.activos) : SR, l: "Champions activos" }, { v: D.champ.participaciones ? String(D.champ.participaciones) : SR, l: "Participaciones de Champions" }, { v: R3.comite.length ? String(R3.comite.length) : SR, l: "Integrantes de comités" }], 4)}
      ${h2("Guías priorizadas y estado de implementación")}
      ${tabla(["Guía", "Estado", "Unidades", "Mediciones línea base", "Cumplimiento del período", "Etapa con registros más avanzada"], resumenG, { al: ["l", "c", "c", "c", "c", "c"], vacio: "Sin guías BPSO registradas." })}
      ${D.guias.some(g => g.global != null) ? bloque("Cumplimiento global por guía en el período", chartBarsH(D.guias.map(g => ({ l: g.nombre, v: g.global })), { pct: true, max: 100, meta: R3.meta, lw: 200 }), "ia-avoid") : ""}
      ${guiasHTML}
      ${sinDatos.length ? bloque("Guías sin registros en el período", `<p style="margin:0">${sinDatos.map(g => `<b>${esc(g.nombre)}</b>${g.estado ? " (" + esc(g.estado) + ")" : ""}`).join(" · ")}</p><p class="ia-nota" style="margin-bottom:0">No registran evaluaciones, planes, capacitaciones ni Champions entre ${fechaCL(D.R.desde)} y ${fechaCL(D.R.hasta)}; por eso no se desarrollan en una sección propia.</p>`) : ""}
      ${h2("Formación y participación de Champions")}
      ${tabla(["Guía", "Champions activos", "Champions registrados", "Participaciones del período", "Horas"], champG, { al: ["l", "c", "c", "c", "c"], vacio: "Sin Champions asociados a guías." })}
      ${h2("Principales hitos del programa")}
      ${tabla(["Fecha", "Hito", "Descripción"], R3.hitos.map(h => [fechaCL(h.fecha), `<b>${esc(h.titulo)}</b>`, esc(h.desc)]), { al: ["c", "l", "l"], vacio: "Sin hitos del programa registrados en el período." })}
      ${h2("Brechas, avances y desafíos del programa")}
      ${ed(ctx, "p3.desafios", "Síntesis de brechas, avances y desafíos del Programa RNAO / BPSO…")}
    </section>`;
  }
  /* ---------- Pilar 4 ---------- */
  function secP4(ctx, num) {
    const D = ctx.D, c = D.cap, e = D.ent, m = D.mat, ch = D.champ;
    _capN = num; _sub = 0;
    const kp = [{ v: c.n ? String(c.realizadas) : SR, l: "Capacitaciones" }, { v: cnt(c.personas), l: "Funcionarios capacitados" }, { v: e.n ? String(e.n) : SR, l: "Entrenamientos" }, { v: ch.total ? String(ch.activos) : SR, l: "Champions activos" }];
    const capRows = c.lista.map(a => [fechaCL(a.fecha), `<b>${esc(a.actividad)}</b><div class="ia-cod">${esc(a.tipo)} · ${esc(a.programa)}</div>`, esc(a.estamento), esc(a.unidades), a.personas == null ? SR : String(a.personas), a.po ? fpct(a.personas != null ? a.personas / a.po * 100 : null) : "—", esc(a.estado)]);
    const entRows = e.lista.map(a => [fechaCL(a.fecha), `<b>${esc(a.actividad || a.tipo)}</b><div class="ia-cod">${esc(a.tipo)}${a.guia ? " · " + esc(a.guia) : ""}</div>`, esc(a.unidad), a.participantes == null ? "—" : String(a.participantes), a.minutos == null ? "—" : String(a.minutos), esc(a.estado)]);
    const horasEnt = e.minutos ? r1(e.minutos / 60) : null;
    const matRows = [
      ["Boletines EVI | Evidencia que transforma", m.evi.n ? `${m.evi.n} edición(es)` : SR, m.evi.n ? `${m.evi.evidencias} evidencia(s) difundida(s)` : ""],
      ["EVI Clínico", m.evic.n ? `${m.evic.n} edición(es)` : SR, m.evic.lista.map(x => x.titulo).filter(Boolean).slice(0, 4).map(esc).join("; ")],
      ["Evidencia científica difundida (evidencia de la semana)", m.evSem ? `${m.evSem} publicación(es)` : SR, ""]
    ].concat(Object.keys(m.edu.porTipo).length ? sortObj(m.edu.porTipo).map(x => [esc(x.l), `${x.v} material(es)`, "Material educativo codificado (UBPC-EDU)"]) : [["Infografías, guías rápidas, material audiovisual y recursos digitales", SR, "Registra el material en el Generador de código (Material educativo)"]])
      .concat(m.presentaciones ? [["Presentaciones / material (UBPC-PPT)", `${m.presentaciones}`, ""]] : []).concat(m.fichas ? [["Fichas técnicas / instrumentos (UBPC-FIC)", `${m.fichas}`, ""]] : []);
    const chU = sortObj(ch.porUnidad, 12).map(x => ({ l: x.l, v: x.v }));
    return divisor(PILARES[3], kp, num) + `<section class="ia-cap ia-pb" data-sec="p4">${capHead(num, "Pilar 4 · " + PILARES[3].t, "p4")}
      ${h2("Capacitación clínica in situ")}
      ${kpiGrid([{ v: c.n ? String(c.realizadas) : SR, l: "Actividades realizadas", s: c.programadas ? `${c.programadas} programada(s)/pendiente(s)` : deltaN(c.realizadas, c.nP) }, { v: cnt(c.personas), l: "Funcionarios capacitados", s: deltaN(c.personas, c.personasP) }, { v: fpct(c.cobertura), l: "Cobertura", s: c.cobertura != null ? "capacitados / población objetivo" : "" }, { v: c.temas.length ? String(c.temas.length) : SR, l: "Temáticas abordadas" }])}
      ${c.porMes.some(x => x.v) ? bloque("Funcionarios capacitados por mes", chartBarsV(c.porMes.map(x => ({ l: mesLab(x.ym), v: x.n ? x.v : null })), { h: 170 }), "ia-avoid") : ""}
      <table class="ia-two"><tbody><tr>
        <td>${bloque("Participación por estamento", Object.keys(c.porEstamento).length ? chartBarsH(sortObj(c.porEstamento, 8).map(x => ({ l: x.l, v: x.v })), { w: 330, lw: 110 }) : `<p class="ia-nodata">Sin registros.</p>`)}</td>
        <td>${bloque("Participación por unidad", Object.keys(c.porUnidad).length ? chartBarsH(sortObj(c.porUnidad, 8).map(x => ({ l: x.l, v: x.v })), { w: 330, lw: 120 }) : `<p class="ia-nodata">Sin registros.</p>`)}</td>
      </tr></tbody></table>
      ${tabla(["Fecha", "Actividad", "Estamento", "Unidades", "Capacitados", "Cobertura", "Estado"], capRows, { al: ["c", "l", "c", "l", "c", "c", "c"], w: ["11%", "28%", "13%", "20%", "10%", "9%", "9%"] })}
      ${bloque("Evaluaciones de conocimiento", ed(ctx, "p4.evalConocimiento", "Resultados de pre y post test u otras evaluaciones de conocimiento (el portal aún no registra este dato)…"))}
      ${h2("Entrenamiento clínico en puesto de trabajo")}
      ${kpiGrid([{ v: e.n ? String(e.n) : SR, l: "Acompañamientos realizados", s: deltaN(e.n, e.nP) }, { v: e.n ? String(Object.keys(e.unidades).length) : SR, l: "Unidades intervenidas" }, { v: cnt(e.participantes), l: "Participantes" }, { v: horasEnt == null ? SR : fmtN(horasEnt) + " h", l: "Tiempo de entrenamiento" }])}
      ${e.competencias.length ? bloque("Competencias y temas reforzados", `<ul class="ia-ul ia-ul--cols">${e.competencias.slice(0, 30).map(x => `<li>${esc(x)}</li>`).join("")}</ul>`) : ""}
      ${tabla(["Fecha", "Competencia / tema", "Unidad(es)", "Participantes", "Minutos", "Estado"], entRows, { al: ["c", "l", "l", "c", "c", "c"] })}
      ${bloque("Resultados y seguimiento", ed(ctx, "p4.entResultados", "Resultados observados y seguimiento de los entrenamientos…"))}
      ${h2("Material educativo y transferencia del conocimiento")}
      ${tabla(["Producto", "Cantidad en el período", "Detalle"], matRows, { al: ["l", "c", "l"], w: ["38%", "20%", "42%"] })}
      ${m.evi.lista.length ? tabla(["Edición EVI", "Fecha", "Evidencias", "Áreas"], m.evi.lista.map(x => ["N.º " + esc(x.num), fechaCL(x.fecha), String(x.n), esc(x.areas)]), { al: ["c", "c", "c", "l"] }) : ""}
      ${bloque("Otros productos de transferencia del conocimiento", ed(ctx, "p4.material", "Infografías, guías rápidas, material audiovisual u otros recursos no registrados en el portal…"))}
      ${h2("Red Champion HUAP")}
      ${kpiGrid([{ v: ch.total ? String(ch.activos) : SR, l: "Champions activos", s: ch.total ? `${ch.total} registrado(s) · ${ch.nombrados} nombrado(s) en el período` : "" }, { v: ch.participaciones ? String(ch.participaciones) : (ch.total ? "0" : SR), l: "Actividades / participaciones" }, { v: fpct(ch.tasa), l: "Champions activos que participaron" }, { v: ch.horas ? fmtN(ch.horas) + " h" : (ch.total ? "0 h" : SR), l: "Horas de participación" }])}
      <table class="ia-two"><tbody><tr>
        <td>${bloque("Distribución por unidad y servicio", chU.length ? chartBarsH(chU, { w: 330, lw: 120 }) : `<p class="ia-nodata">Sin registros.</p>`)}</td>
        <td>${bloque("Actividades desarrolladas por tipo", Object.keys(ch.porTipo).length ? chartBarsH(sortObj(ch.porTipo, 8).map(x => ({ l: x.l, v: x.v })), { w: 330, lw: 130 }) : `<p class="ia-nodata">Sin participaciones registradas.</p>`)}</td>
      </tr></tbody></table>
      ${Object.keys(ch.porEstamento).length ? `<p class="ia-nota">Por estamento: ${sortObj(ch.porEstamento).map(x => esc(x.l) + " " + x.v).join(" · ")}.</p>` : ""}
      <table class="ia-two"><tbody><tr>
        <td>${bloque("Proyectos e iniciativas", ed(ctx, "p4.champProyectos", "Proyectos e iniciativas de los Champions…"))}</td>
        <td>${bloque("Reconocimientos a Champions", ed(ctx, "p4.champRecon", "Reconocimientos entregados a Champions…"))}</td></tr></tbody></table>
      ${bloque("Seguimiento y sostenibilidad de la red", ed(ctx, "p4.champSeg", "Seguimiento, permanencia y sostenibilidad de la Red Champion…"))}
    </section>`;
  }
  /* ---------- Red de colaboración ---------- */
  function secColab(ctx, num) {
    const D = ctx.D, k = D.colab;
    _capN = num; _sub = 0;
    const rows = l => l.map(c => [fechaCL(c.fecha), `<b>${esc(c.institucion)}</b>${c.tipo ? `<div class="ia-cod">${esc(c.tipo)}</div>` : ""}`, esc(c.unidad), esc(c.contacto), esc(c.objetivo), esc(c.resultado)]);
    const H = ["Fecha", "Institución / unidad", "Unidad HUAP", "Profesional de contacto", "Objetivo", "Resultado"], A = { al: ["c", "l", "l", "l", "l", "l"], w: ["10%", "18%", "13%", "15%", "22%", "22%"] };
    return `<section class="ia-cap ia-pb" data-sec="colab">${capHead(num, "Red de colaboración", "colab")}
      ${kpiGrid([{ v: k.n ? String(k.n) : SR, l: "Colaboraciones del período", s: deltaN(k.n, k.nP) }, { v: cntL(k.n, k.internas.length), l: "Internas (HUAP)" }, { v: cntL(k.n, k.externas.length), l: "Externas" }, { v: k.n ? String(k.instituciones) : SR, l: "Instituciones / unidades" }])}
      ${h2("Colaboraciones internas")}${tabla(H, rows(k.internas), A)}
      ${h2("Colaboraciones externas")}${tabla(H, rows(k.externas), A)}
      ${bloque("Resultados del trabajo colaborativo", ed(ctx, "colab.analisis", "Resultados e impacto del trabajo colaborativo…"))}
    </section>`;
  }
  /* ---------- Reconocimientos ---------- */
  function secRecon(ctx, num) {
    const D = ctx.D, k = D.recon;
    const top = sortObj(k.porUnidad, 10);
    return `<section class="ia-cap ia-pb" data-sec="recon">${capHead(num, "Reconocimientos", "recon")}
      ${kpiGrid([{ v: k.n ? String(k.n) : SR, l: "Reconocimientos entregados", s: deltaN(k.n, k.nP) }, { v: k.n ? String(top.length) : SR, l: "Unidades reconocidas" }, { v: top.length ? esc(top[0].l) : SR, l: "Unidad con más reconocimientos", s: top.length ? top[0].v + " reconocimiento(s)" : "" }])}
      ${top.length > 1 ? bloque("Unidades destacadas", chartBarsH(top.map(x => ({ l: x.l, v: x.v })), { lw: 200 }), "ia-avoid") : ""}
      ${tabla(["Fecha", "Unidad", "Tipo", "Motivo", "Resultado / buena práctica asociada"], k.lista.map(r => [fechaCL(r.fecha), `<b>${esc(r.unidad)}</b>`, esc(r.tipo), esc(r.motivo), esc(r.practica)]), { al: ["c", "l", "c", "l", "l"], w: ["10%", "16%", "16%", "29%", "29%"] })}
      ${bloque("Comentarios", ed(ctx, "recon.analisis", "Comentarios sobre los reconocimientos del año…"))}
    </section>`;
  }
  /* ---------- Hitos ---------- */
  function secHitos(ctx, num) {
    const D = ctx.D, rec = ctx.rec;
    const extras = (rec.hitosExtra || []).map((h, i) => Object.assign({ fuente: "manual", idx: i }, h)).filter(h => norm(h.fecha));
    const auto = rec.hitosAuto === false ? D.hitosAuto.filter(h => h.fuente === "hito") : D.hitosAuto;
    const todos = auto.concat(extras).sort((a, b) => norm(a.fecha).localeCompare(norm(b.fecha)));
    const meses = D.meses;
    const filas = meses.map(ym => {
      const l = todos.filter(h => ymOf(h.fecha) === ym);
      const max = 6, vis = l.slice(0, max);
      return `<tr class="ia-tl__r"><td class="ia-tl__m"><b>${MESL[Number(ym.slice(5, 7)) - 1]}</b></td><td class="ia-tl__dot"><span></span></td><td class="ia-tl__c">${vis.length ? vis.map(h => `<div class="ia-tl__i ia-tl__i--${h.fuente}"><b>${esc(h.titulo)}</b>${h.desc ? ` <span>· ${esc(h.desc)}</span>` : ""}${ctx.mode === "screen" && h.fuente === "manual" && !ctx.ro ? ` <button class="ia-x no-export" data-ia-act="hito-del" data-i="${h.idx}" title="Quitar">✕</button>` : ""}</div>`).join("") + (l.length > max ? `<div class="ia-tl__more">y ${l.length - max} registro(s) más</div>` : "") : `<span class="ia-sr">Sin hitos registrados</span>`}</td></tr>`;
    }).join("");
    const form = ctx.mode === "screen" && !ctx.ro ? `<div class="ia-addrow no-export"><b>Agregar hito:</b> <input type="date" class="input input--sm" id="ia-h-f" min="${D.R.desde}" max="${D.R.hastaNominal || D.R.hasta}"> <input class="input input--sm" id="ia-h-t" placeholder="Título del hito" style="min-width:220px"> <input class="input input--sm" id="ia-h-d" placeholder="Descripción (opcional)" style="min-width:220px"> <button class="btn btn--primary btn--sm" data-ia-act="hito-add">+ Agregar</button>
      <label style="margin-left:auto"><input type="checkbox" id="ia-h-auto" ${rec.hitosAuto === false ? "" : "checked"}> Incluir registros destacados de los módulos</label></div>` : "";
    return `<section class="ia-cap ia-pb" data-sec="hitos">${capHead(num, "Hitos del año", "hitos", "Línea de tiempo de " + MESL[Number(meses[0].slice(5, 7)) - 1] + " a " + MESL[Number(meses[meses.length - 1].slice(5, 7)) - 1] + " de " + D.anio)}
      ${form}<table class="ia-tl"><tbody>${filas}</tbody></table>
      <p class="ia-nota">Incluye los hitos registrados en el portal${rec.hitosAuto === false ? "" : ", reconocimientos, líneas base RNAO, documentos oficializados, colaboraciones externas y el resumen mensual de capacitaciones"} y los hitos agregados en este informe.</p>
    </section>`;
  }
  /* ---------- Balance ---------- */
  const BAL = [["logros", "Principales logros", C.ok], ["brechas", "Brechas identificadas", C.warn], ["dificultades", "Dificultades operativas", C.bad], ["oportunidades", "Oportunidades de mejora", C.az2], ["pendientes", "Acciones pendientes", C.gr]];
  function secBalance(ctx, num) {
    return `<section class="ia-cap ia-pb" data-sec="balance">${capHead(num, "Balance de gestión", "balance")}
      <table class="ia-bal"><tbody>${BAL.map(b => `<tr><td class="ia-bal__h" style="border-left-color:${b[2]}"><b>${esc(b[1])}</b></td><td class="ia-bal__c">${ed(ctx, "bal." + b[0], b[1] + "…")}</td></tr>`).join("")}</tbody></table>
    </section>`;
  }
  /* ---------- Proyecciones ---------- */
  const PROY_COLS = [["pilar", "Pilar estratégico"], ["objetivo", "Objetivo"], ["actividad", "Actividad o proyecto"], ["meta", "Meta"], ["responsable", "Responsable"], ["plazo", "Plazo"], ["indicador", "Indicador de seguimiento"]];
  function secProy(ctx, num) {
    const rows = ctx.rec.proy && ctx.rec.proy.length ? ctx.rec.proy : [];
    const scr = ctx.mode === "screen" && !ctx.ro;
    const body = rows.map((r, i) => `<tr>${PROY_COLS.map(c => `<td class="a-l">${scr ? `<div class="ia-ed ia-ed--cell" contenteditable="true" data-proy="${i}" data-f="${c[0]}" data-ph="…">${esc(r[c[0]] || "")}</div>` : esc(r[c[0]] || "")}</td>`).join("")}${scr ? `<td class="no-export"><button class="ia-x" data-ia-act="proy-del" data-i="${i}" title="Quitar fila">✕</button></td>` : ""}</tr>`).join("");
    return `<section class="ia-cap ia-pb" data-sec="proy">${capHead(num, "Proyecciones para " + (Number(ctx.rec.anio) + 1), "proy")}
      ${rows.length ? `<table class="ia-tbl ia-tbl--proy"><thead><tr>${PROY_COLS.map(c => `<th class="a-l">${esc(c[1])}</th>`).join("")}${scr ? `<th class="no-export"></th>` : ""}</tr></thead><tbody>${body}</tbody></table>` : `<p class="ia-pend">Sin proyecciones registradas.</p>`}
      ${scr ? `<div class="ia-addrow no-export"><button class="btn btn--ghost btn--sm" data-ia-act="proy-add">+ Agregar fila</button> <button class="btn btn--ghost btn--sm" data-ia-act="proy-pilares">+ Agregar una fila por pilar</button></div>` : ""}
    </section>`;
  }
  /* ---------- Conclusiones ---------- */
  function secConcl(ctx, num) {
    const r = ctx.rec;
    return `<section class="ia-cap ia-pb" data-sec="concl">${capHead(num, "Conclusiones", "concl")}
      ${ed(ctx, "concl", "Cierre anual de la gestión de la UBPC…")}
      <table class="ia-firmas"><tbody><tr>
        <td><div class="ia-firma__l"></div><b>${esc(r.responsable || "Responsable UBPC")}</b><div>${esc(r.cargo || "Coordinación Unidad de Buenas Prácticas Clínicas")}</div></td>
        <td><div class="ia-firma__l"></div><b>Subdirección de Gestión del Cuidado</b><div>Revisión y aprobación</div></td>
      </tr></tbody></table>
    </section>`;
  }
  /* ---------- Anexos ---------- */
  function secAnexos(ctx, num) {
    const an = ctx.rec.anexos || [];
    const scr = ctx.mode === "screen" && !ctx.ro;
    const items = an.map((a, i) => `<div class="ia-anx ia-avoid"><div class="ia-anx__h"><b>Anexo ${i + 1}.</b> ${esc(a.titulo || a.tipo || "")} <span class="ia-cod">${esc(a.tipo || "")}</span>${scr ? ` <button class="ia-x no-export" data-ia-act="anx-del" data-i="${i}" title="Quitar">✕</button>${i ? ` <button class="ia-x no-export" data-ia-act="anx-up" data-i="${i}" title="Subir">↑</button>` : ""}` : ""}</div>
      ${a.img ? `<img class="ia-anx__img" src="${a.img}" alt="">` : ""}${a.desc ? `<div class="ia-anx__d">${esc(a.desc)}</div>` : ""}${a.enlace ? `<div class="ia-anx__d">Enlace: ${esc(a.enlace)}</div>` : ""}</div>`).join("");
    const form = scr ? `<div class="ia-addrow ia-addrow--col no-export"><b>Agregar anexo</b>
      <div class="ia-addrow"><select class="input input--sm" id="ia-a-tipo">${["Fotografía", "Gráfico", "Tabla", "Documento", "Evidencia"].map(t => `<option>${t}</option>`).join("")}</select>
      <input class="input input--sm" id="ia-a-tit" placeholder="Título del anexo" style="min-width:220px"> <input class="input input--sm" id="ia-a-desc" placeholder="Descripción / pie de imagen" style="min-width:240px"></div>
      <div class="ia-addrow"><label>Imagen (JPG/PNG): <input type="file" id="ia-a-img" accept="image/*"></label> <input class="input input--sm" id="ia-a-link" placeholder="Enlace al documento o evidencia (opcional)" style="min-width:260px"> <button class="btn btn--primary btn--sm" data-ia-act="anx-add">+ Agregar anexo</button></div>
      <span class="ia-nota">Las imágenes se reducen automáticamente para no sobrecargar el portal.</span></div>` : "";
    return `<section class="ia-cap ia-pb" data-sec="anexos">${capHead(num, "Anexos", "anexos")}${form}${items || `<p class="ia-pend">Sin anexos incorporados.</p>`}</section>`;
  }

  const RENDER = { portada: secPortada, indice: secIndice, resumen: secResumen, presentacion: secPresentacion, cifras: secCifras, p1: secP1, p2: secP2, p3: secP3, p4: secP4, colab: secColab, recon: secRecon, hitos: secHitos, balance: secBalance, proy: secProy, concl: secConcl, anexos: secAnexos };
  function seccionesDe(rec) {
    const saved = Array.isArray(rec.secciones) ? rec.secciones : [];
    const out = saved.filter(s => secMeta(s.k)).map(s => ({ k: s.k, on: s.on !== false }));
    SECCIONES.forEach(s => { if (!out.some(x => x.k === s.k)) out.push({ k: s.k, on: true }); });
    // La portada siempre va primero y activa.
    const i = out.findIndex(x => x.k === "portada"); const p = out.splice(i, 1)[0]; p.on = true; out.unshift(p);
    return out;
  }
  // Documento completo. mode: screen | pdf | word
  function renderDoc(rec, D, mode, ro) {
    const secs = seccionesDe(rec).filter(s => s.on);
    const ctx = { rec, D, mode, ro, toc: [] };
    let n = 0;
    const numDe = {}; secs.forEach(s => { if (!secMeta(s.k).sinNum) numDe[s.k] = ++n; });
    const parts = secs.map(s => { _capN = numDe[s.k] || 0; _sub = 0; return { k: s.k, html: s.k === "indice" ? "" : RENDER[s.k](ctx, numDe[s.k]) }; });
    // Índice: se arma con los títulos reales (capítulos y subcapítulos).
    const tmp = document.createElement("div"); tmp.innerHTML = parts.map(p => p.html).join("");
    ctx.toc = [...tmp.querySelectorAll("[data-toc]")].map(el => ({ id: el.dataset.tocId, t: el.dataset.tocT, lvl: el.dataset.toc }));
    const idx = parts.find(p => p.k === "indice"); if (idx) idx.html = secIndice(ctx);
    return `<div class="ia-doc ia-doc--${mode}">${parts.map(p => p.html).join("")}</div>`;
  }

  /* ============================================================
     ESTILOS DEL DOCUMENTO (pantalla, PDF) — verde petróleo, azul, gris
     ============================================================ */
  const IA_CSS = `
  .ia-doc{font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#1e2b3a;font-size:10.5pt;line-height:1.42;background:#fff}
  .ia-doc *{box-sizing:border-box}
  .ia-doc p{margin:.25em 0 .5em}
  .ia-doc p,.ia-doc li,.ia-txt,.ia-ed:not(.ia-ed--cell),.ia-pil td,.ia-bal__c{text-align:justify;text-justify:inter-word;hyphens:auto;-webkit-hyphens:auto}
  .ia-doc td p,.ia-doc .ia-tbl td,.ia-doc .ia-cover p,.ia-anx__d,.ia-help{text-align:inherit}
  .ia-full{position:relative;overflow:hidden}
  .ia-doc--screen .ia-full{min-height:620px}
  .ia-doc--screen .ia-cap,.ia-doc--screen .ia-full{border-bottom:1px dashed #c9d3de;padding-bottom:28px;margin-bottom:28px}
  .ia-cover{display:flex;flex-direction:column;padding:0 4px}
  .ia-cover__band{height:10px;background:linear-gradient(90deg,${C.pet},${C.az});border-radius:2px;margin-bottom:26px}
  .ia-cover__logos{width:100%;border-collapse:collapse}.ia-cover__logos td{vertical-align:middle;padding:0}.ia-cover__logos td.r{text-align:right}
  .ia-cover__logo{height:64px;width:auto;display:inline-block;vertical-align:middle}
  .ia-cover__ubpc{display:inline-block;vertical-align:middle;padding:16px 16px;line-height:1;border-radius:12px;background:${C.pet};color:#fff;font:800 20px Georgia,serif;letter-spacing:2px}
  .ia-cover__inst{display:inline-block;vertical-align:middle;margin:0 10px;font-size:9.5pt;color:${C.gr};line-height:1.25;text-align:left}
  .ia-cover__mid{flex:1;display:flex;flex-direction:column;justify-content:center;text-align:center;padding:40px 10px}
  .ia-cover__kicker{font-size:10pt;letter-spacing:4px;text-transform:uppercase;color:${C.pet};font-weight:700}
  .ia-cover__title{font-family:Georgia,'Times New Roman',serif;font-size:34pt;font-weight:700;color:${C.az};line-height:1.1;margin-top:10px}
  .ia-cover__year{font-family:Georgia,serif;font-size:60pt;font-weight:700;color:${C.pet};line-height:1;margin-top:6px}
  .ia-cover__rule{width:90px;height:4px;background:${C.pet};margin:18px auto;border-radius:2px}
  .ia-cover__unit{font-size:14pt;color:${C.az};font-weight:700}.ia-cover__sub{font-size:12pt;color:${C.gr};margin-top:3px}
  .ia-cover__per{display:inline-block;margin:14px auto 0;padding:4px 14px;border:1px solid ${C.pet};border-radius:999px;color:${C.pet};font-size:10pt;font-weight:600}
  .ia-cover__meta{width:78%;margin:0 auto 18px;border-collapse:collapse;font-size:9.5pt}
  .ia-cover__meta td{padding:5px 10px;border-bottom:1px solid ${C.gr2}}.ia-cover__meta td:first-child{color:${C.gr};width:46%}.ia-cover__meta span{color:${C.gr};font-size:9pt}
  .ia-cover__foot{text-align:center;font-size:9pt;color:#fff;background:${C.az};padding:8px;border-radius:3px}
  .ia-cap__h{display:flex;align-items:center;gap:12px;border-bottom:3px solid ${C.pet};padding-bottom:7px;margin:0 0 12px}
  .ia-cap__n{font-family:Georgia,serif;font-size:26pt;font-weight:700;color:${C.pet};min-width:30px;line-height:1}
  .ia-h1{font-family:Georgia,serif;font-size:17pt;color:${C.az};margin:0;line-height:1.15}
  .ia-cap__sub{font-size:9pt;color:${C.gr};margin-top:2px}
  .ia-h2{font-family:Georgia,serif;font-size:12.5pt;color:${C.az};margin:16px 0 7px;padding:4px 0 4px 9px;border-left:4px solid ${C.pet};background:${C.gr3};break-after:avoid;page-break-after:avoid}
  .ia-h2 span{color:${C.pet};font-weight:700;margin-right:3px}
  .ia-h3{font-size:10.5pt;color:${C.pet};margin:11px 0 5px;text-transform:uppercase;letter-spacing:.4px;break-after:avoid;page-break-after:avoid}
  .ia-kpis{width:100%;border-collapse:separate;border-spacing:6px;margin:2px -6px 4px;table-layout:fixed;width:calc(100% + 12px)}
  .ia-kpi{background:#fff;border:1px solid ${C.gr2};border-top:3px solid ${C.pet};border-radius:4px;padding:7px 8px;vertical-align:top;break-inside:avoid}
  .ia-kpi--ok{border-top-color:${C.ok}}.ia-kpi--warn{border-top-color:${C.warn}}.ia-kpi--blank{border:none;background:none}
  .ia-kpi__v{font-family:Georgia,serif;font-size:17pt;font-weight:700;color:${C.az};line-height:1.1}
  .ia-kpi__l{font-size:8.6pt;font-weight:700;color:#33475b;margin-top:2px;line-height:1.2}
  .ia-kpi__s{font-size:7.8pt;color:${C.gr};margin-top:2px;line-height:1.2}
  .ia-kpi .ia-sr{font-family:'Segoe UI',Arial,sans-serif;font-size:10pt}
  .ia-sr{color:#8a97a6;font-style:italic;font-weight:600}
  .ia-d{font-weight:700;font-size:8pt}.ia-d--up{color:${C.ok}}.ia-d--down{color:${C.bad}}.ia-d--eq{color:${C.gr}}
  .ia-tbl{width:100%;border-collapse:collapse;font-size:8.8pt;margin:5px 0 8px}
  .ia-tbl th{background:${C.az};color:#fff;font-weight:700;padding:5px 6px;border:1px solid ${C.az};font-size:8.4pt;line-height:1.2}
  .ia-tbl td{padding:4px 6px;border:1px solid ${C.gr2};vertical-align:top;line-height:1.3}
  .ia-tbl tbody tr:nth-child(even) td{background:#f7f9fb}
  .ia-tbl tr{break-inside:avoid;page-break-inside:avoid}
  .a-c{text-align:center}.a-l{text-align:left}.a-r{text-align:right}
  .ia-cod{font-size:7.8pt;color:${C.gr};font-weight:400}
  .ia-nota{font-size:8pt;color:${C.gr};margin:3px 0 8px}
  .ia-nodata{font-size:9pt;color:#8a97a6;font-style:italic;background:${C.gr3};padding:6px 9px;border-radius:3px;margin:4px 0 8px}
  .ia-pend{font-size:9pt;color:#8a97a6;font-style:italic}
  .ia-blk{border:1px solid ${C.gr2};border-radius:4px;padding:8px 10px;margin:6px 0 9px;background:#fff}
  .ia-blk__t{font-size:9pt;font-weight:700;color:${C.pet};text-transform:uppercase;letter-spacing:.3px;margin-bottom:5px}
  .ia-avoid,.ia-chart{break-inside:avoid;page-break-inside:avoid}
  .ia-chart{display:block;width:100%;height:auto;max-width:100%}
  .ia-two{width:100%;border-collapse:separate;border-spacing:8px 0;margin:0 -8px;width:calc(100% + 16px);table-layout:fixed}.ia-two>tbody>tr>td{vertical-align:top;width:50%}
  .ia-ul{margin:2px 0 4px 18px;padding:0}.ia-ul li{margin:2px 0}.ia-ul--cols{columns:2;column-gap:20px}
  .ia-chip{display:inline-block;padding:1px 8px;border-radius:999px;background:${C.gr3};color:${C.gr};font-size:7.8pt;font-weight:700;border:1px solid ${C.gr2};white-space:nowrap}
  .ia-chip--ok{background:#e3f2ea;color:${C.ok};border-color:#bfe2cd}.ia-chip--warn{background:#fbf0e0;color:${C.warn};border-color:#f0d8b2}.ia-chip--bad{background:#f8e4e6;color:${C.bad};border-color:#efc3c8}
  .ia-txt ul,.ia-txt ol,.ia-ed ul,.ia-ed ol{margin:3px 0 5px 20px;padding:0}
  .ia-pil{width:100%;border-collapse:collapse}.ia-pil td{border-bottom:1px solid ${C.gr2};padding:7px 6px;vertical-align:top}
  .ia-pil__n{width:44px;text-align:center;font-family:Georgia,serif;font-size:20pt;font-weight:700;color:#fff;background:${C.pet};border-bottom:1px solid #fff !important}
  .ia-idx{width:100%;border-collapse:collapse;font-size:10.5pt}.ia-idx td{padding:4px 2px;vertical-align:bottom}
  .ia-idx .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:560px}.ia-idx .d{border-bottom:1px dotted #9aa8b6;width:100%}.ia-idx .p{text-align:right;width:40px;font-weight:700;color:${C.pet}}
  .ia-idx__r--1 td{font-weight:700;color:${C.az};padding-top:8px}.ia-idx__r--2 td.t{padding-left:22px;font-size:9.5pt;color:#33475b;font-weight:400}
  .ia-div{display:flex;flex-direction:column;background:linear-gradient(160deg,${C.az} 0%,${C.pet} 100%);color:#fff;padding:42px 36px;border-radius:4px}
  .ia-div__top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid rgba(255,255,255,.35);padding-bottom:10px}
  .ia-div__k{font-size:10pt;letter-spacing:3px;text-transform:uppercase;opacity:.85}.ia-div__n{font-family:Georgia,serif;font-size:42pt;font-weight:700;line-height:1}
  .ia-div__mid{flex:1;display:flex;flex-direction:column;justify-content:center}
  .ia-div__t{font-family:Georgia,serif;font-size:26pt;font-weight:700;line-height:1.15}
  .ia-div__rule{width:80px;height:4px;background:#fff;margin:18px 0;border-radius:2px;opacity:.9}
  .ia-div__d{font-size:11.5pt;line-height:1.5;opacity:.95;max-width:560px}
  .ia-div__kpis .ia-kpi{background:rgba(255,255,255,.96);border-top-color:${C.pet2}}
  .ia-guia{border-top:2px solid ${C.gr2};margin-top:14px;padding-top:2px}
  .ia-guia__info{font-size:9pt;color:#33475b;background:${C.gr3};border-radius:3px;padding:6px 9px;margin:3px 0 6px}
  .ia-tl{width:100%;border-collapse:collapse}.ia-tl td{vertical-align:top;padding:5px 4px;border-bottom:1px solid ${C.gr3}}
  .ia-tl__r{break-inside:avoid;page-break-inside:avoid}
  .ia-tl__m{width:86px;text-align:right;color:${C.az};text-transform:capitalize;font-size:9.5pt}
  .ia-tl__dot{width:22px;text-align:center}.ia-tl__dot span{display:inline-block;width:11px;height:11px;border-radius:50%;background:${C.pet};margin-top:3px;box-shadow:0 0 0 3px ${C.pet3}}
  .ia-tl__i{font-size:9pt;margin:0 0 3px;padding-left:7px;border-left:3px solid ${C.pet2}}.ia-tl__i span{color:${C.gr}}
  .ia-tl__i--manual{border-left-color:${C.az2}}.ia-tl__i--hito{border-left-color:${C.pet}}.ia-tl__more{font-size:8pt;color:${C.gr};font-style:italic}
  .ia-bal{width:100%;border-collapse:collapse}.ia-bal td{border:1px solid ${C.gr2};vertical-align:top;padding:8px 10px}
  .ia-bal__h{width:26%;border-left:5px solid ${C.pet} !important;background:${C.gr3};color:${C.az};font-size:10pt}
  .ia-bal tr{break-inside:avoid;page-break-inside:avoid}
  .ia-tbl--proy td{font-size:8.6pt}
  .ia-firmas{width:100%;border-collapse:collapse;margin-top:46px;break-inside:avoid}.ia-firmas td{width:50%;text-align:center;padding:0 22px;font-size:9.5pt;color:#33475b}
  .ia-firma__l{border-top:1px solid #1e2b3a;margin:0 10px 5px}
  .ia-anx{border:1px solid ${C.gr2};border-radius:4px;padding:8px 10px;margin:0 0 10px}
  .ia-anx__h{font-size:10pt;color:${C.az};margin-bottom:5px}.ia-anx__img{display:block;max-width:100%;max-height:520px;margin:4px auto;border-radius:3px}
  .ia-anx__d{font-size:9pt;color:#33475b;text-align:center}
  /* Edición en pantalla */
  .ia-ed{min-height:34px;padding:6px 8px;border:1px dashed #9fc9c5;border-radius:4px;background:#f6fbfa;outline:none}
  .ia-ed:focus{border-style:solid;border-color:${C.pet};background:#fff;box-shadow:0 0 0 3px ${C.pet3}}
  .ia-ed:empty:before{content:attr(data-ph);color:#98a6b3;font-style:italic}
  .ia-ed:empty{text-align:left}
  .ia-ed--cell{min-height:22px;padding:3px 5px;font-size:8.6pt}
  .ia-ed--ro{border-color:transparent;background:none}
  .ia-help{display:flex;gap:8px;align-items:center;font-size:8.5pt;color:${C.gr};margin:4px 0}
  .ia-addrow{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0 10px;font-size:9pt}.ia-addrow--col{flex-direction:column;align-items:flex-start;background:${C.gr3};padding:8px 10px;border-radius:4px}
  .ia-x{border:1px solid ${C.gr2};background:#fff;border-radius:4px;cursor:pointer;font-size:9px;padding:0 5px;color:${C.bad}}
  /* PDF / impresión */
  .ia-doc--pdf .ia-pb{break-before:page;page-break-before:always}
  .ia-doc--pdf .ia-ed{border:none;background:none;padding:0}
  `;

  /* ============================================================
     CONSTRUCTOR (pantalla)
     ============================================================ */
  let HUAP_DATA = "";
  const HUAP_LOGO_SRC = () => HUAP_DATA || "assets/img/huap-logo.png";
  function cargarLogo() {
    if (HUAP_DATA) return Promise.resolve(HUAP_DATA);
    return fetch("assets/img/huap-logo.png").then(r => r.blob()).then(b => new Promise(ok => { const fr = new FileReader(); fr.onload = () => { HUAP_DATA = fr.result; ok(HUAP_DATA); }; fr.readAsDataURL(b); })).catch(() => "");
  }
  function estilo() {
    if (!document.getElementById("ia-style")) { const st = document.createElement("style"); st.id = "ia-style"; st.textContent = IA_CSS + BUILDER_CSS; document.head.appendChild(st); }
  }
  const BUILDER_CSS = `
  .iab{display:grid;grid-template-columns:300px minmax(0,1fr);gap:16px;align-items:start}
  .iab-side{position:sticky;top:10px;display:flex;flex-direction:column;gap:10px;max-height:calc(100vh - 20px);overflow:auto;padding-bottom:10px}
  .iab-card{background:var(--surface,#fff);border:1px solid var(--border,#e3e8ee);border-radius:12px;padding:10px 12px}
  .iab-card h4{margin:0 0 7px;font-size:.82rem;text-transform:uppercase;letter-spacing:.4px;color:${C.pet}}
  .iab-f{display:flex;flex-direction:column;gap:2px;margin-bottom:6px;font-size:.78rem;font-weight:600;color:var(--text-2,#40536f)}
  .iab-f .input{width:100%}
  .iab-row2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .iab-secs{list-style:none;margin:0;padding:0;font-size:.78rem}
  .iab-secs li{display:flex;align-items:center;gap:5px;padding:3px 2px;border-bottom:1px solid var(--border,#eef2f5)}
  .iab-secs li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .iab-secs li.off span{color:#9aa8b6;text-decoration:line-through}
  .iab-secs button{border:1px solid var(--border,#e3e8ee);background:var(--surface,#fff);border-radius:5px;cursor:pointer;font-size:10px;padding:0 5px;line-height:16px}
  .iab-hist{font-size:.76rem;display:flex;flex-direction:column;gap:4px}
  .iab-hist a{display:flex;justify-content:space-between;gap:6px;padding:5px 7px;border-radius:7px;border:1px solid var(--border,#e3e8ee);text-decoration:none;color:inherit}
  .iab-hist a.cur{border-color:${C.pet};background:${C.pet3}}
  .iab-top{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;position:sticky;top:0;z-index:5;background:var(--bg,#f4f7fa);padding:6px 0}
  .iab-top .sp{flex:1}
  .iab-state{font-size:.75rem;color:var(--text-muted,#5a6b84)}
  .iab-paper{background:#fff;box-shadow:0 6px 30px -12px rgba(23,50,77,.35);border-radius:6px;padding:44px 52px;max-width:860px;margin:0 auto}
  .iab-rich{display:flex;gap:3px;align-items:center;padding:3px 6px;border:1px solid var(--border,#e3e8ee);border-radius:8px;background:var(--surface,#fff)}
  .iab-rich button{border:none;background:none;cursor:pointer;font-weight:700;padding:2px 7px;border-radius:5px}.iab-rich button:hover{background:${C.pet3}}
  .iab-badge{display:inline-block;padding:2px 9px;border-radius:999px;font-size:.72rem;font-weight:700}
  .iab-badge--b{background:#fbf0e0;color:${C.warn}}.iab-badge--c{background:#e3f2ea;color:${C.ok}}
  @media (max-width:1100px){.iab{grid-template-columns:1fr}.iab-side{position:static;max-height:none}.iab-paper{padding:20px 14px}}
  `;

  function nuevoRegistro(anio) {
    const me = U.auth.current();
    const prev = S().all(COL).filter(r => String(r.anio) === String(anio));
    const y = Number(anio), hoy = hoyISO();
    return {
      anio: y, periodoTipo: "anual", desde: y + "-01-01", hasta: y + "-12-31", corte: hoy < y + "-12-31" ? hoy : y + "-12-31",
      responsable: me ? me.nombre : "", cargo: me && me.cargo ? me.cargo : "Coordinación UBPC", version: prev.length ? Math.max(...prev.map(r => Number(r.version) || 1)) + 1 : 1,
      codigo: "UBPC-IAG-" + y, estado: "Borrador", secciones: SECCIONES.map(s => ({ k: s.k, on: true })), textos: {}, proy: [], hitosExtra: [], anexos: [], hitosAuto: true
    };
  }
  function recActual(params) {
    if (params && params.id) { const r = S().get(COL, params.id); if (r) return r; }
    const list = S().all(COL).sort((a, b) => (b.anio - a.anio) || ((b.version || 1) - (a.version || 1)));
    return list[0] || null;
  }

  function view() {
    return `<a class="btn btn--ghost btn--sm no-print" href="#/coord/reportes" style="margin-bottom:.4rem">← Reportes</a><div class="page-head"><h1>Informe Anual de Gestión</h1>
      <p>Informe institucional de la UBPC para la Subdirección de Gestión del Cuidado y la Dirección del HUAP. Se alimenta automáticamente de los módulos del portal.</p></div>
      <div id="ia-root"></div>`;
  }

  function bind(main, params) {
    estilo(); cargarLogo();
    const root = document.getElementById("ia-root"); if (!root) return;
    let rec = recActual(params);
    if (!rec) { root.innerHTML = inicioHTML(); bindInicio(root); return; }
    mountBuilder(root, rec);
  }
  function inicioHTML() {
    const y = new Date().getFullYear();
    const anios = []; for (let a = y + 1; a >= y - 4; a--) anios.push(a);
    return `<div class="card" style="max-width:640px">
      <h3 class="card__title" style="margin-top:0">Crear el Informe Anual de Gestión</h3>
      <p class="card__hint">Elige el año a informar. El informe toma los registros de todos los módulos del portal; tú completas el análisis, el balance, las proyecciones y los anexos.</p>
      <div class="flex" style="gap:.6rem;align-items:center"><select class="select" id="ia-new-y">${anios.map(a => `<option ${a === y ? "selected" : ""}>${a}</option>`).join("")}</select>
      <button class="btn btn--primary" id="ia-new">Crear informe</button></div></div>`;
  }
  function bindInicio(root) {
    const b = root.querySelector("#ia-new"); if (b) b.onclick = () => { const r = S().insert(COL, nuevoRegistro(root.querySelector("#ia-new-y").value)); location.hash = "#/coord/informeAnual?id=" + r.id; };
  }

  // Limpia el HTML de los campos editables (solo formato básico).
  function limpiar(html) {
    const d = document.createElement("div"); d.innerHTML = html;
    const OK = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, UL: 1, OL: 1, LI: 1, P: 1, BR: 1, DIV: 1, SPAN: 1 };
    const walk = n => { [...n.childNodes].forEach(c => { if (c.nodeType === 1) { if (!OK[c.tagName]) { if (/SCRIPT|STYLE|IFRAME|OBJECT/.test(c.tagName)) c.remove(); else { walk(c); c.replaceWith(...c.childNodes); } return; } [...c.attributes].forEach(a => c.removeAttribute(a.name)); walk(c); } }); };
    walk(d); return d.innerHTML.trim();
  }

  function mountBuilder(root, rec) {
    const u = ui();
    const ro = rec.estado === "Cerrado";
    const D = ro && rec.snapshot ? rec.snapshot : computeData(rec);
    const secs = seccionesDe(rec);
    const lista = S().all(COL).sort((a, b) => (b.anio - a.anio) || ((b.version || 1) - (a.version || 1)));
    const y = new Date().getFullYear(); const anios = []; for (let a = y + 1; a >= y - 6; a--) anios.push(a);
    const scrollY = window.scrollY;
    root.innerHTML = `<div class="iab">
      <aside class="iab-side">
        <div class="iab-card"><h4>Informe</h4>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>${esc(rec.anio)} · v${esc(rec.version || 1)}</b><span class="iab-badge ${ro ? "iab-badge--c" : "iab-badge--b"}">${ro ? "🔒 Cerrado" : "✏️ Borrador"}</span></div>
          <div class="iab-row2"><label class="iab-f">Año<select class="input input--sm" id="ia-anio" ${ro ? "disabled" : ""}>${anios.map(a => `<option ${String(a) === String(rec.anio) ? "selected" : ""}>${a}</option>`).join("")}</select></label>
          <label class="iab-f">Período<select class="input input--sm" id="ia-per" ${ro ? "disabled" : ""}>${[["anual", "Anual"], ["s1", "1er semestre"], ["s2", "2° semestre"], ["custom", "Personalizado"]].map(p => `<option value="${p[0]}" ${rec.periodoTipo === p[0] ? "selected" : ""}>${p[1]}</option>`).join("")}</select></label></div>
          ${rec.periodoTipo === "custom" ? `<div class="iab-row2"><label class="iab-f">Desde<input type="date" class="input input--sm" id="ia-desde" value="${esc(rec.desde || "")}" ${ro ? "disabled" : ""}></label><label class="iab-f">Hasta<input type="date" class="input input--sm" id="ia-hasta" value="${esc(rec.hasta || "")}" ${ro ? "disabled" : ""}></label></div>` : ""}
          <label class="iab-f">Fecha de corte de los datos<input type="date" class="input input--sm" id="ia-corte" value="${esc(rec.corte || "")}" ${ro ? "disabled" : ""}></label>
          <label class="iab-f">Responsable de elaboración<input class="input input--sm" id="ia-resp" value="${esc(rec.responsable || "")}" ${ro ? "disabled" : ""}></label>
          <label class="iab-f">Cargo<input class="input input--sm" id="ia-cargo" value="${esc(rec.cargo || "")}" ${ro ? "disabled" : ""}></label>
          <div class="iab-row2"><label class="iab-f">Código documental<input class="input input--sm" id="ia-cod" value="${esc(rec.codigo || "")}" ${ro ? "disabled" : ""}></label>
          <label class="iab-f">Versión<input class="input input--sm" id="ia-ver" value="${esc(rec.version || 1)}" disabled></label></div>
          <label class="iab-f">Logo UBPC (portada, opcional)<input type="file" accept="image/*" id="ia-logo" ${ro ? "disabled" : ""}></label>
          <div class="iab-state" id="ia-state">${D.generado ? "Datos calculados el " + u.fechaCL(D.generado) + (ro ? " (congelados al cierre)" : "") : ""}</div>
        </div>
        <div class="iab-card"><h4>Secciones</h4><ul class="iab-secs">${secs.map((s, i) => { const m = secMeta(s.k); return `<li class="${s.on ? "" : "off"}"><input type="checkbox" data-sec-on="${s.k}" ${s.on ? "checked" : ""} ${m.fija || ro ? "disabled" : ""}><span title="${esc(m.t)}">${esc(m.t)}</span>${m.fija || ro ? "" : `<button data-sec-mv="${s.k}" data-d="-1" ${i <= 1 ? "disabled" : ""} title="Subir">↑</button><button data-sec-mv="${s.k}" data-d="1" ${i === secs.length - 1 ? "disabled" : ""} title="Bajar">↓</button>`}</li>`; }).join("")}</ul></div>
        <div class="iab-card"><h4>Historial de informes</h4><div class="iab-hist">${lista.map(r => `<a href="#/coord/informeAnual?id=${r.id}" class="${r.id === rec.id ? "cur" : ""}"><span><b>${esc(r.anio)}</b> · v${esc(r.version || 1)}</span><span>${r.estado === "Cerrado" ? "🔒 " + u.fechaCL(r.fechaCierre) : "✏️ " + u.fechaCL(r.fechaModificacion || r.fechaCreacion)}</span></a>`).join("")}</div>
          <div class="flex" style="gap:.4rem;margin-top:.5rem"><select class="input input--sm" id="ia-new-y">${anios.map(a => `<option ${a === y ? "selected" : ""}>${a}</option>`).join("")}</select><button class="btn btn--ghost btn--sm" id="ia-new">+ Nuevo informe</button></div></div>
      </aside>
      <div>
        <div class="iab-top">
          ${ro ? "" : `<button class="btn btn--primary btn--sm" id="ia-save">💾 Guardar borrador</button><button class="btn btn--ghost btn--sm" id="ia-refresh" title="Vuelve a leer los registros de los módulos">🔄 Actualizar datos</button>
          <span class="iab-rich" title="Formato del texto seleccionado"><button data-rc="bold"><b>B</b></button><button data-rc="italic"><i>I</i></button><button data-rc="underline"><u>U</u></button><button data-rc="insertUnorderedList">• Lista</button><button data-rc="insertOrderedList">1. Lista</button></span>`}
          <span class="sp"></span>
          <button class="btn btn--ghost btn--sm" id="ia-prev">👁️ Vista previa</button>
          <button class="btn btn--ghost btn--sm" id="ia-pdf">⬇️ PDF</button>
          <button class="btn btn--ghost btn--sm" id="ia-word">📄 Word</button>
          ${ro ? `<button class="btn btn--ghost btn--sm" id="ia-reopen">↩️ Nueva versión editable</button>` : `<button class="btn btn--ghost btn--sm" id="ia-close" style="border-color:${C.pet};color:${C.pet}">🔒 Cerrar informe</button><button class="btn btn--ghost btn--sm" id="ia-del" title="Eliminar este borrador" style="color:${C.bad}">🗑️</button>`}
        </div>
        <div class="iab-paper" id="ia-paper">${renderDoc(rec, D, "screen", ro)}</div>
      </div></div>`;
    window.scrollTo(0, scrollY);

    const save = (patch, silent) => { Object.assign(rec, patch || {}); S().update(COL, rec.id, Object.assign({}, patch || {})); rec = S().get(COL, rec.id) || rec; if (!silent) { const st = document.getElementById("ia-state"); if (st) st.textContent = "Borrador guardado " + new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" }); } };
    const rerender = () => mountBuilder(root, S().get(COL, rec.id));
    const leerTextos = () => {
      const t = Object.assign({}, rec.textos || {});
      root.querySelectorAll("[data-ed]").forEach(el => { t[el.dataset.ed] = limpiar(el.innerHTML); });
      const proy = (rec.proy || []).map(r => Object.assign({}, r));
      root.querySelectorAll("[data-proy]").forEach(el => { const i = Number(el.dataset.proy); if (proy[i]) proy[i][el.dataset.f] = el.innerText.trim(); });
      return { textos: t, proy };
    };
    let tmr = null;
    if (!ro) root.querySelector("#ia-paper").addEventListener("input", e => {
      if (!e.target.closest("[data-ed],[data-proy]")) return;
      clearTimeout(tmr); tmr = setTimeout(() => save(leerTextos()), 700);
    });
    const field = (id, k, conv) => { const el = root.querySelector(id); if (el && !ro) el.onchange = () => { save(Object.assign(leerTextos(), { [k]: conv ? conv(el.value) : el.value })); rerender(); }; };
    field("#ia-anio", "anio", v => Number(v)); field("#ia-per", "periodoTipo"); field("#ia-desde", "desde"); field("#ia-hasta", "hasta"); field("#ia-corte", "corte"); field("#ia-resp", "responsable"); field("#ia-cargo", "cargo"); field("#ia-cod", "codigo");
    const lg = root.querySelector("#ia-logo"); if (lg) lg.onchange = async () => { const f = lg.files[0]; if (!f) return; const durl = await reducirImagen(f, 500, "image/png"); S().setConfig("informeAnual.logoUBPC", durl); u.toast("Logo UBPC guardado", "ok"); rerender(); };
    root.querySelectorAll("[data-sec-on]").forEach(cb => cb.onchange = () => { const s = seccionesDe(rec).map(x => x.k === cb.dataset.secOn ? { k: x.k, on: cb.checked } : x); save(Object.assign(leerTextos(), { secciones: s })); rerender(); });
    root.querySelectorAll("[data-sec-mv]").forEach(b => b.onclick = () => { const s = seccionesDe(rec); const i = s.findIndex(x => x.k === b.dataset.secMv), j = i + Number(b.dataset.d); if (j < 1 || j >= s.length) return; [s[i], s[j]] = [s[j], s[i]]; save(Object.assign(leerTextos(), { secciones: s })); rerender(); });
    root.querySelectorAll("[data-rc]").forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => { document.execCommand(b.dataset.rc, false, null); }; });
    const on = (id, fn) => { const el = root.querySelector(id); if (el) el.onclick = fn; };
    on("#ia-save", () => { save(leerTextos()); u.toast("Borrador guardado", "ok"); });
    on("#ia-refresh", () => { save(leerTextos(), true); rerender(); u.toast("Datos actualizados desde los módulos", "ok"); });
    on("#ia-new", () => { const yy = root.querySelector("#ia-new-y").value; const r = S().insert(COL, nuevoRegistro(yy)); location.hash = "#/coord/informeAnual?id=" + r.id; });
    on("#ia-prev", () => { if (!ro) save(leerTextos(), true); vistaPrevia(S().get(COL, rec.id)); });
    on("#ia-pdf", () => { if (!ro) save(leerTextos(), true); descargarPDF(S().get(COL, rec.id)); });
    on("#ia-word", () => { if (!ro) save(leerTextos(), true); descargarWord(S().get(COL, rec.id)); });
    on("#ia-close", () => {
      save(leerTextos(), true);
      u.modal({ title: "Cerrar el informe definitivo", body: `<p>Al cerrar el informe <b>${esc(rec.anio)} v${esc(rec.version || 1)}</b> se <b>congelan los datos</b> a la fecha de corte (${fechaCL(rangoDe(rec).corte)}): aunque cambien los módulos, este informe no cambia.</p><p>Después podrás crear una nueva versión editable si necesitas actualizarlo.</p>`,
        footer: `<button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" data-ok>🔒 Cerrar informe</button>`,
        onMount(m) { m.querySelector("[data-ok]").onclick = () => { save({ estado: "Cerrado", snapshot: computeData(rec), fechaCierre: new Date().toISOString(), fechaEmision: hoyISO() }, true); u.closeModal(); u.toast("Informe cerrado", "ok"); rerender(); }; } });
    });
    on("#ia-reopen", () => { const base = S().get(COL, rec.id); const nv = Object.assign({}, base); ["id", "codigo_", "snapshot", "fechaCierre", "fechaCreacion", "fechaModificacion", "paginas"].forEach(k => delete nv[k]);
      nv.estado = "Borrador"; nv.version = Math.max(...S().all(COL).filter(r => String(r.anio) === String(base.anio)).map(r => Number(r.version) || 1)) + 1; const r = S().insert(COL, nv); location.hash = "#/coord/informeAnual?id=" + r.id; });
    on("#ia-del", () => u.confirmDelete("¿Eliminar este borrador del Informe Anual? Los datos de los módulos no se modifican.", () => { S().remove(COL, rec.id); location.hash = "#/coord/informeAnual"; U.router && U.router.render && U.router.render(); }));
    // Acciones dentro del documento
    root.querySelector("#ia-paper").addEventListener("click", async e => {
      const b = e.target.closest("[data-ia-act]"); if (!b || ro) return;
      const act = b.dataset.iaAct, i = Number(b.dataset.i);
      const cur = leerTextos();
      if (act === "resumen-cifras") { const el = root.querySelector('[data-ed="resumen"]'); if (el) { el.innerHTML = parrafoCifras(D) + el.innerHTML; save(leerTextos()); } return; }
      if (act === "proy-add") { cur.proy.push({}); save(cur); rerender(); return; }
      if (act === "proy-pilares") { PILARES.forEach(p => cur.proy.push({ pilar: "Pilar " + p.n + " · " + p.t })); save(cur); rerender(); return; }
      if (act === "proy-del") { cur.proy.splice(i, 1); save(cur); rerender(); return; }
      if (act === "hito-add") { const f = root.querySelector("#ia-h-f").value, t = root.querySelector("#ia-h-t").value.trim(), d = root.querySelector("#ia-h-d").value.trim();
        if (!f || !t) { u.toast("Indica la fecha y el título del hito", "danger"); return; } save(Object.assign(cur, { hitosExtra: (rec.hitosExtra || []).concat([{ fecha: f, titulo: t, desc: d }]) })); rerender(); return; }
      if (act === "hito-del") { const h = (rec.hitosExtra || []).slice(); h.splice(i, 1); save(Object.assign(cur, { hitosExtra: h })); rerender(); return; }
      if (act === "anx-add") {
        const file = root.querySelector("#ia-a-img").files[0];
        const a = { tipo: root.querySelector("#ia-a-tipo").value, titulo: root.querySelector("#ia-a-tit").value.trim(), desc: root.querySelector("#ia-a-desc").value.trim(), enlace: root.querySelector("#ia-a-link").value.trim() };
        if (!a.titulo && !file && !a.enlace) { u.toast("Agrega al menos un título, una imagen o un enlace", "danger"); return; }
        if (file) { b.disabled = true; b.textContent = "Procesando…"; try { a.img = await reducirImagen(file, 1400, "image/jpeg"); } catch (er) { u.toast("No se pudo leer la imagen", "danger"); b.disabled = false; return; } }
        save(Object.assign(cur, { anexos: (rec.anexos || []).concat([a]) })); rerender(); u.toast("Anexo agregado", "ok"); return;
      }
      if (act === "anx-del") { const l = (rec.anexos || []).slice(); l.splice(i, 1); save(Object.assign(cur, { anexos: l })); rerender(); return; }
      if (act === "anx-up") { const l = (rec.anexos || []).slice(); [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(Object.assign(cur, { anexos: l })); rerender(); return; }
    });
    const ha = root.querySelector("#ia-h-auto"); if (ha) ha.onchange = () => { save(Object.assign(leerTextos(), { hitosAuto: ha.checked })); rerender(); };
  }

  function reducirImagen(file, maxSide, type) {
    return new Promise((ok, err) => {
      const fr = new FileReader();
      fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, maxSide / Math.max(im.width, im.height)); const c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const x = c.getContext("2d"); if (type === "image/jpeg") { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); } x.drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL(type, 0.8)); }; im.onerror = err; im.src = fr.result; };
      fr.onerror = err; fr.readAsDataURL(file);
    });
  }

  /* ============================================================
     PDF: A4 vertical, encabezado institucional, numeración, índice
     con número de página real y sin cortar tablas ni gráficos.
     ============================================================ */
  const VEND_V = "20260731";
  function cargarScript(src) {
    return new Promise((ok, err) => {
      if (document.querySelector(`script[data-src="${src}"]`)) return ok();
      const s = document.createElement("script"); s.src = src + "?v=" + VEND_V; s.dataset.src = src;
      s.onload = () => ok(); s.onerror = () => err(new Error("No se pudo cargar " + src)); document.head.appendChild(s);
    });
  }
  const MM = 96 / 25.4;
  const PG = { mx: 15, mt: 19, mb: 15 };
  function cortes(rep, pageH, win) {
    const gcs = win.getComputedStyle.bind(win);
    const r0 = rep.getBoundingClientRect().top, total = rep.scrollHeight;
    const atom = [], heads = [], forced = [];
    const SEL = "tr, li, p, h1, h2, h3, svg, img, .ia-kpi, .ia-kpis, .ia-blk, .ia-avoid, .ia-cap__h, .ia-firmas, .ia-anx, .ia-guia__info, .ia-nodata, .ia-full";
    rep.querySelectorAll("*").forEach(el => {
      const cs = gcs(el); if (cs.display === "none") return;
      const b = el.getBoundingClientRect(); if (!b.height) return;
      const top = b.top - r0, bot = b.bottom - r0;
      if (el.matches(SEL) || cs.breakInside === "avoid" || cs.pageBreakInside === "avoid") atom.push([top, bot]);
      if (/^H[1-3]$/.test(el.tagName) || el.tagName === "THEAD" || el.classList.contains("ia-blk__t") || cs.breakAfter === "avoid" || cs.pageBreakAfter === "avoid") heads.push([top, bot]);
      if (el.classList.contains("ia-pb")) forced.push(top);
    });
    const doc = rep.ownerDocument, tw = doc.createTreeWalker(rep, 4), rg = doc.createRange();
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!n.nodeValue.trim()) continue; rg.selectNodeContents(n); for (const rc of rg.getClientRects()) if (rc.height) atom.push([rc.top - r0 - 1, rc.bottom - r0 + 1]); }
    const cuts = []; let start = 0;
    while (start < total - 2) {
      let cut = start + pageH;
      // Un salto forzado (inicio de capítulo) es definitivo: no se ajusta.
      const f = forced.filter(t => t > start + 2 && t <= cut);
      if (f.length) { cut = Math.min(...f); cuts.push([start, cut]); start = cut; continue; }
      if (cut >= total) { cuts.push([start, total]); break; }
      for (let i = 0; i < 14; i++) {
        let nc = cut;
        atom.forEach(([t, b]) => { if (t < nc && b > nc + 0.5 && t > start + 1 && b - t <= pageH) nc = Math.min(nc, t); });
        heads.forEach(([t, b]) => { if (t > start + 1 && b <= nc && nc - b < 26) nc = Math.min(nc, t); }); // título o encabezado de tabla sin contenido debajo → pasa a la hoja siguiente
        if (nc === cut) break; cut = nc;
      }
      if (cut <= start + 40) cut = Math.min(total, start + pageH);
      cuts.push([start, cut]); start = cut;
      // Si lo que sigue es un salto forzado inmediato, no dejar hoja vacía.
    }
    return cuts.filter(([a, b]) => b - a > 4);
  }
  async function marco(rec, D) {
    await cargarLogo();
    const W = Math.round((210 - PG.mx * 2) * MM), pageH = Math.floor((297 - PG.mt - PG.mb) * MM);
    const fr = document.createElement("iframe");
    fr.setAttribute("aria-hidden", "true");
    fr.style.cssText = `position:fixed;left:-12000px;top:0;width:${W}px;height:1200px;border:0;visibility:hidden`;
    document.body.appendChild(fr);
    const d = fr.contentDocument;
    const fonts = [...document.querySelectorAll('link[rel="stylesheet"]')].filter(l => /fonts\.googleapis/.test(l.href)).map(l => `<link rel="stylesheet" href="${l.href}">`).join("");
    d.open();
    d.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<base href="${document.baseURI}">${fonts}<style>html,body{margin:0;padding:0;background:#fff}${IA_CSS}</style></head><body><div id="ia-pdf-root" style="width:${W}px">${renderDoc(rec, D, "pdf", true)}</div></body></html>`);
    d.close();
    await new Promise(r => { if (d.readyState === "complete") r(); else fr.onload = () => r(); setTimeout(r, 3000); });
    if (d.fonts && d.fonts.ready) { try { await d.fonts.ready; } catch (e) {} }
    await Promise.all([...d.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 4000); })));
    // Portada y divisorias ocupan exactamente una hoja.
    d.querySelectorAll(".ia-full").forEach(el => { el.style.height = (pageH - 2) + "px"; });
    const rep = d.querySelector(".ia-doc");
    return { fr, d, rep, W, pageH };
  }
  async function generarPDF(rec) {
    const D = rec.estado === "Cerrado" && rec.snapshot ? rec.snapshot : computeData(rec);
    await cargarScript("assets/vendor/html2canvas-pro.min.js"); await cargarScript("assets/vendor/jspdf.umd.min.js");
    const M = await marco(rec, D);
    try {
      const win = M.fr.contentWindow;
      let cuts = cortes(M.rep, M.pageH, win);
      // Número de página de cada capítulo/subcapítulo → índice.
      const r0 = M.rep.getBoundingClientRect().top;
      const pag = {};
      M.d.querySelectorAll("[data-toc]").forEach(el => { const t = el.getBoundingClientRect().top - r0 + 2; const i = cuts.findIndex(([a, b]) => t >= a && t < b); pag[el.dataset.tocId] = i + 1; });
      M.d.querySelectorAll(".ia-idx-p").forEach(s => { s.textContent = pag[s.dataset.for] || "—"; });
      cuts = cortes(M.rep, M.pageH, win);
      const h2c = typeof window.html2canvas === "function" ? window.html2canvas : window.html2canvas.html2canvas;
      const canvas = await h2c(M.rep, { scale: 1.7, backgroundColor: "#ffffff", useCORS: true, logging: false, windowWidth: M.W, windowHeight: 1200, scrollX: 0, scrollY: 0 });
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
      const k = canvas.width / M.rep.getBoundingClientRect().width;
      const N = cuts.length;
      const corte = fechaCL(D.R.corte);
      cuts.forEach(([a, b], i) => {
        const y0 = Math.round(a * k), h = Math.max(1, Math.min(canvas.height - y0, Math.round((b - a) * k)));
        const pc = document.createElement("canvas"); pc.width = canvas.width; pc.height = h;
        const ctx = pc.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, pc.width, h);
        ctx.drawImage(canvas, 0, y0, canvas.width, h, 0, 0, canvas.width, h);
        if (i) pdf.addPage();
        pdf.addImage(pc.toDataURL("image/jpeg", 0.85), "JPEG", PG.mx, PG.mt, 210 - PG.mx * 2, (h / k) / MM, undefined, "FAST");
        if (i === 0) return; // la portada no lleva encabezado ni pie
        pdf.setDrawColor(11, 110, 110); pdf.setLineWidth(0.5); pdf.line(PG.mx, 13.2, 210 - PG.mx, 13.2);
        if (HUAP_DATA) { try { pdf.addImage(HUAP_DATA, "PNG", PG.mx, 5.2, 7, 7); } catch (e) {} }
        pdf.setFont("helvetica", "bold"); pdf.setFontSize(8.5); pdf.setTextColor(23, 50, 77);
        pdf.text("Informe Anual de Gestión " + rec.anio + " · UBPC", PG.mx + 9, 9.3);
        pdf.setFont("helvetica", "normal"); pdf.setFontSize(7.5); pdf.setTextColor(91, 107, 124);
        pdf.text("Unidad de Buenas Prácticas Clínicas · Hospital de Urgencia Asistencia Pública", PG.mx + 9, 12.2);
        pdf.text("Subdirección de Gestión del Cuidado", 210 - PG.mx, 9.3, { align: "right" });
        pdf.setDrawColor(227, 232, 238); pdf.setLineWidth(0.3); pdf.line(PG.mx, 297 - 10.5, 210 - PG.mx, 297 - 10.5);
        pdf.setFontSize(7.5); pdf.setTextColor(91, 107, 124);
        pdf.text(`${rec.codigo || ""}  ·  v${rec.version || 1}  ·  ${rec.estado || "Borrador"}  ·  Datos al ${corte}`, PG.mx, 297 - 6.5);
        pdf.setFont("helvetica", "bold"); pdf.setTextColor(11, 110, 110);
        pdf.text(`Página ${i + 1} de ${N}`, 210 - PG.mx, 297 - 6.5, { align: "right" });
      });
      if (JSON.stringify(rec.paginas || {}) !== JSON.stringify(pag)) { S().update(COL, rec.id, { paginas: pag }); }
      return { pdf, nombre: nombreArchivo(rec) + ".pdf" };
    } finally { M.fr.remove(); }
  }
  const nombreArchivo = rec => ("Informe Anual de Gestion UBPC " + rec.anio + " v" + (rec.version || 1)).replace(/\s+/g, " ");
  async function conEspera(btnSel, txt, fn) {
    const b = document.querySelector(btnSel); const t0 = b ? b.textContent : "";
    if (b) { b.disabled = true; b.textContent = txt; }
    try { return await fn(); } catch (e) { console.error(e); ui().toast("No se pudo generar el archivo: " + (e.message || e), "danger"); }
    finally { if (b) { b.disabled = false; b.textContent = t0; } }
  }
  function descargarPDF(rec) {
    return conEspera("#ia-pdf", "Generando PDF…", async () => { const r = await generarPDF(rec); r.pdf.save(r.nombre); ui().toast("PDF descargado", "ok"); });
  }
  function vistaPrevia(rec) {
    return conEspera("#ia-prev", "Preparando…", async () => {
      const r = await generarPDF(rec);
      const url = r.pdf.output("bloburl");
      ui().modal({ title: "Vista previa · Informe Anual de Gestión " + rec.anio, wide: true,
        body: `<iframe src="${url}" style="width:100%;height:76vh;border:1px solid #e3e8ee;border-radius:8px" title="Vista previa del informe"></iframe>`,
        footer: `<span class="muted" style="margin-right:auto;font-size:.8rem">Así queda el PDF: índice con páginas, encabezado y numeración.</span><button class="btn btn--ghost" data-close>Cerrar</button><button class="btn btn--primary" data-dl>⬇️ Descargar PDF</button>`,
        onMount(m) { m.querySelector("[data-dl]").onclick = () => r.pdf.save(r.nombre); } });
      // Actualiza los números del índice en pantalla.
      const p = (S().get(COL, rec.id) || {}).paginas || {};
      document.querySelectorAll("#ia-paper .ia-idx-p").forEach(s => { if (p[s.dataset.for]) s.textContent = p[s.dataset.for]; });
    });
  }

  /* ============================================================
     WORD editable (.doc MHTML con imágenes, encabezado, pie con
     número de página, saltos por capítulo e índice actualizable)
     ============================================================ */
  async function svgAPng(svg) {
    const w = Number(svg.getAttribute("width")) || 640, h = Number(svg.getAttribute("height")) || 200;
    const xml = new XMLSerializer().serializeToString(svg);
    const src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
    const im = await new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = src; });
    const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return { data: c.toDataURL("image/png"), w, h };
  }
  const WORD_CSS = `
    body{font-family:Calibri,'Segoe UI',Arial,sans-serif;font-size:10.5pt;color:#1e2b3a}
    p{margin:0 0 5pt;text-align:justify}
    li{text-align:justify}
    td p{text-align:left}
    h1{font-family:Georgia,serif;font-size:17pt;color:#17324d;margin:0 0 8pt;border-bottom:2.25pt solid #0b6e6e;padding-bottom:4pt;mso-outline-level:1}
    h2{font-family:Georgia,serif;font-size:12.5pt;color:#17324d;margin:12pt 0 5pt;border-left:3pt solid #0b6e6e;padding-left:6pt;background:#f4f6f9;mso-outline-level:2}
    h3{font-size:10.5pt;color:#0b6e6e;margin:9pt 0 4pt;text-transform:uppercase}
    table{border-collapse:collapse;width:100%}
    .ia-tbl th{background:#17324d;color:#fff;font-size:8.5pt;padding:4pt 5pt;border:1px solid #17324d}
    .ia-tbl td{font-size:8.8pt;padding:3pt 5pt;border:1px solid #d9e0e8;vertical-align:top}
    .a-c{text-align:center}.a-l{text-align:left}
    .ia-kpis td.ia-kpi{border:1px solid #d9e0e8;border-top:2.25pt solid #0b6e6e;padding:5pt;vertical-align:top}
    .ia-kpi__v{font-family:Georgia,serif;font-size:16pt;font-weight:bold;color:#17324d}
    .ia-kpi__l{font-size:8.5pt;font-weight:bold;color:#33475b}.ia-kpi__s{font-size:7.5pt;color:#5b6b7c}
    .ia-sr{color:#8a97a6;font-style:italic}.ia-cod{font-size:7.5pt;color:#5b6b7c}
    .ia-nota{font-size:8pt;color:#5b6b7c}.ia-nodata,.ia-pend{font-size:9pt;color:#8a97a6;font-style:italic}
    .ia-blk{border:1px solid #d9e0e8;padding:5pt 7pt;margin:4pt 0 7pt}.ia-blk__t{font-size:9pt;font-weight:bold;color:#0b6e6e;text-transform:uppercase}
    .ia-d--up{color:#2f8a5b;font-weight:bold}.ia-d--down{color:#b93a46;font-weight:bold}.ia-d--eq{color:#5b6b7c}
    .ia-chip{font-size:8pt;font-weight:bold;color:#5b6b7c}.ia-chip--ok{color:#2f8a5b}.ia-chip--warn{color:#c9822b}.ia-chip--bad{color:#b93a46}
    .ia-bal td{border:1px solid #d9e0e8;padding:6pt;vertical-align:top}.ia-bal__h{background:#f4f6f9;width:26%;color:#17324d}
    .ia-pil td{border-bottom:1px solid #d9e0e8;padding:5pt;vertical-align:top}.ia-pil__n{background:#0b6e6e;color:#fff;font-size:18pt;font-weight:bold;text-align:center;width:36pt}
    .ia-idx td{font-size:10.5pt;padding:2pt}.ia-idx__r--2 td{font-size:9.5pt;padding-left:16pt}
    .ia-tl td{border-bottom:1px solid #eef2f5;padding:4pt;vertical-align:top}.ia-tl__m{width:70pt;text-align:right;color:#17324d}.ia-tl__i{font-size:9pt;border-left:2.25pt solid #139a92;padding-left:5pt;margin-bottom:2pt}
    .ia-firmas td{text-align:center;width:50%;padding-top:40pt}
    .ia-cover-w{text-align:center}
    p.MsoHeader,p.MsoFooter{font-size:8pt;color:#5b6b7c;margin:0}
    @page Section1{size:21cm 29.7cm;margin:2.2cm 1.6cm 1.8cm 1.6cm;mso-header-margin:.8cm;mso-footer-margin:.7cm;mso-header:h1;mso-footer:f1;mso-title-page:yes}
    div.Section1{page:Section1}
    table#hdrftr{margin:0 0 0 900in;width:1px;height:1px;overflow:hidden}
  `;

  /* ---------- Word: estilos EN LÍNEA (Word ignora la mayoría de las clases) ---------- */
  function imgSize(src) { return new Promise(ok => { const i = new Image(); i.onload = () => ok({ w: i.naturalWidth || 1, h: i.naturalHeight || 1 }); i.onerror = () => ok(null); i.src = src; setTimeout(() => ok(null), 4000); }); }
  // Fija ancho y alto proporcionales (sin esto Word estira las imágenes).
  async function fijarImagenes(root, maxW, maxH) {
    for (const im of [...root.querySelectorAll("img")]) {
      const src = im.getAttribute("src") || ""; if (!/^data:image\//.test(src)) continue;
      const z = await imgSize(src); if (!z) continue;
      const logo = im.classList.contains("ia-cover__logo") || im.dataset.logo;
      const MW = logo ? 140 : (Number(im.getAttribute("width")) || maxW || 600), MH = logo ? 62 : (maxH || 420);
      const k = Math.min(MW / z.w, MH / z.h, logo ? 10 : 1);
      im.setAttribute("width", String(Math.max(1, Math.round(z.w * k)))); im.setAttribute("height", String(Math.max(1, Math.round(z.h * k))));
      im.setAttribute("style", `width:${Math.round(z.w * k)}px;height:${Math.round(z.h * k)}px`);
    }
  }
  function wordify(root) {
    const d = root.ownerDocument;
    const st = (sel, css) => root.querySelectorAll(sel).forEach(el => el.setAttribute("style", css + ";" + (el.getAttribute("style") || "")));
    const toP = (el, css) => { const p = d.createElement("p"); p.innerHTML = el.innerHTML; p.setAttribute("style", "margin:0;" + css); el.replaceWith(p); return p; };
    const FT = "font-family:Calibri,Arial,sans-serif";
    // Bloques con borde → tabla de una celda (Word no dibuja bien bordes de div)
    [...root.querySelectorAll(".ia-blk")].reverse().forEach(b => {
      const t = b.querySelector(":scope > .ia-blk__t"); const tt = t ? t.innerHTML : ""; if (t) t.remove();
      const tb = d.createElement("table"); tb.setAttribute("width", "100%"); tb.setAttribute("cellspacing", "0"); tb.setAttribute("cellpadding", "0");
      tb.setAttribute("style", "border-collapse:collapse;width:100%;margin:4pt 0 8pt");
      tb.innerHTML = `<tr><td style="border:1px solid #d9e0e8;padding:5pt 8pt;vertical-align:top">${tt ? `<p style="margin:0 0 4pt;font-size:9pt;font-weight:bold;color:#0b6e6e;text-transform:uppercase;${FT}">${tt}</p>` : ""}${b.innerHTML}</td></tr>`;
      b.replaceWith(tb);
    });
    // Tarjetas de indicadores
    root.querySelectorAll("table.ia-kpis").forEach(t => { t.setAttribute("width", "100%"); t.setAttribute("cellspacing", "0"); t.setAttribute("style", "border-collapse:collapse;width:100%;margin:2pt 0 8pt"); });
    root.querySelectorAll("td.ia-kpi").forEach(td => {
      const tone = td.classList.contains("ia-kpi--ok") ? "#2f8a5b" : td.classList.contains("ia-kpi--warn") ? "#c9822b" : "#0b6e6e";
      td.setAttribute("style", td.classList.contains("ia-kpi--blank") ? "border:none" : `border:1px solid #d9e0e8;border-top:3pt solid ${tone};padding:5pt 6pt;vertical-align:top;background:#ffffff`);
    });
    root.querySelectorAll(".ia-kpi__v").forEach(el => toP(el, "font-family:Georgia,serif;font-size:16pt;font-weight:bold;color:#17324d;line-height:1.1"));
    root.querySelectorAll(".ia-kpi__l").forEach(el => toP(el, `font-size:8.5pt;font-weight:bold;color:#33475b;${FT}`));
    root.querySelectorAll(".ia-kpi__s").forEach(el => toP(el, `font-size:7.5pt;color:#5b6b7c;${FT}`));
    // Tablas de datos
    root.querySelectorAll("table.ia-tbl").forEach(t => { t.setAttribute("width", "100%"); t.setAttribute("cellspacing", "0"); t.setAttribute("cellpadding", "0"); t.setAttribute("style", "border-collapse:collapse;width:100%;margin:4pt 0 8pt"); });
    root.querySelectorAll("table.ia-tbl th").forEach(th => th.setAttribute("style", `background:#17324d;color:#ffffff;font-size:8.5pt;font-weight:bold;padding:4pt 5pt;border:1px solid #17324d;text-align:${th.classList.contains("a-l") ? "left" : "center"};${FT}` + (th.style.width ? ";width:" + th.style.width : "")));
    root.querySelectorAll("table.ia-tbl tbody tr").forEach((tr, i) => tr.querySelectorAll("td").forEach(td => td.setAttribute("style", `font-size:8.8pt;padding:3pt 5pt;border:1px solid #d9e0e8;vertical-align:top;text-align:${td.classList.contains("a-l") ? "left" : td.classList.contains("a-r") ? "right" : "center"};${i % 2 ? "background:#f7f9fb;" : ""}${FT}`)));
    // Dos columnas
    root.querySelectorAll("table.ia-two").forEach(t => { t.setAttribute("width", "100%"); t.setAttribute("style", "border-collapse:collapse;width:100%"); t.querySelectorAll(":scope > tbody > tr > td").forEach((td, i) => td.setAttribute("style", `width:50%;vertical-align:top;border:none;padding:0 ${i ? 0 : 6}pt 0 ${i ? 6 : 0}pt`)); });
    // Pilares, balance, índice, línea de tiempo, firmas
    root.querySelectorAll("table.ia-pil, table.ia-bal, table.ia-idx, table.ia-tl, table.ia-firmas").forEach(t => { t.setAttribute("width", "100%"); t.setAttribute("cellspacing", "0"); t.setAttribute("style", "border-collapse:collapse;width:100%;margin:4pt 0 8pt"); });
    st(".ia-pil td", "border-bottom:1px solid #d9e0e8;padding:5pt 6pt;vertical-align:top");
    st(".ia-pil td.ia-pil__n", "background:#0b6e6e;color:#ffffff;font-family:Georgia,serif;font-size:18pt;font-weight:bold;text-align:center;width:36pt;vertical-align:middle");
    st(".ia-bal td", "border:1px solid #d9e0e8;padding:6pt 8pt;vertical-align:top");
    root.querySelectorAll(".ia-bal td.ia-bal__h").forEach(td => td.setAttribute("style", `background:#f4f6f9;color:#17324d;width:26%;border:1px solid #d9e0e8;border-left:4pt solid ${(td.style.borderLeftColor || "#0b6e6e")};padding:6pt 8pt;vertical-align:top;${FT}`));
    st(".ia-idx td", `padding:1.5pt 2pt;font-size:9.5pt;border-bottom:1px dotted #c9d3de;${FT}`);
    st(".ia-idx tr.ia-idx__r--1 td", "font-weight:bold;color:#17324d");
    st(".ia-idx tr.ia-idx__r--2 td.t", "padding-left:16pt;font-size:8.5pt;font-weight:normal;color:#33475b");
    st(".ia-idx td.p", "text-align:right;width:40pt;color:#0b6e6e;font-weight:bold");
    st(".ia-tl td", "border-bottom:1px solid #eef2f5;padding:4pt;vertical-align:top");
    st(".ia-tl td.ia-tl__m", "width:70pt;text-align:right;color:#17324d;text-transform:capitalize");
    root.querySelectorAll(".ia-tl__dot").forEach(td => { td.innerHTML = "●"; td.setAttribute("style", "width:14pt;text-align:center;color:#0b6e6e;vertical-align:top;border-bottom:1px solid #eef2f5"); });
    root.querySelectorAll(".ia-tl__i").forEach(el => toP(el, `font-size:9pt;border-left:2.25pt solid #139a92;padding-left:5pt;margin:0 0 2pt;${FT}`));
    st(".ia-firmas td", "text-align:center;width:50%;padding:40pt 18pt 0;border:none;font-size:9.5pt");
    root.querySelectorAll(".ia-firma__l").forEach(el => toP(el, "border-top:1px solid #1e2b3a;font-size:2pt;margin:0 10pt 4pt").innerHTML = "&nbsp;");
    // Títulos
    root.querySelectorAll(".ia-cap__h").forEach(h => {
      const n = h.querySelector(".ia-cap__n"), t = h.querySelector("h1"), sub = h.querySelector(".ia-cap__sub");
      const x = d.createElement("div");
      x.innerHTML = `<h1 style="font-family:Georgia,serif;font-size:17pt;color:#17324d;margin:0 0 2pt;border-bottom:2.25pt solid #0b6e6e;padding-bottom:4pt;mso-outline-level:1">${n && n.textContent.trim() ? `<span style="color:#0b6e6e">${esc(n.textContent.trim())}.</span> ` : ""}${t ? esc(t.textContent) : ""}</h1>${sub ? `<p style="font-size:9pt;color:#5b6b7c;margin:0 0 8pt;${FT}">${sub.innerHTML}</p>` : ""}`;
      h.replaceWith(...x.childNodes);
    });
    root.querySelectorAll("h2.ia-h2").forEach(h => h.setAttribute("style", "font-family:Georgia,serif;font-size:12.5pt;color:#17324d;margin:12pt 0 5pt;border-left:3pt solid #0b6e6e;padding:2pt 0 2pt 6pt;background:#f4f6f9;mso-outline-level:2"));
    root.querySelectorAll("h2.ia-h2 span").forEach(sp => sp.setAttribute("style", "color:#0b6e6e"));
    st("h3.ia-h3", `font-size:10.5pt;color:#0b6e6e;margin:9pt 0 4pt;text-transform:uppercase;${FT}`);
    // Textos auxiliares
    root.querySelectorAll(".ia-nota").forEach(el => el.setAttribute("style", `font-size:8pt;color:#5b6b7c;margin:2pt 0 7pt;${FT}`));
    root.querySelectorAll(".ia-nodata,.ia-pend").forEach(el => el.setAttribute("style", `font-size:9pt;color:#8a97a6;font-style:italic;background:#f4f6f9;padding:4pt 6pt;margin:3pt 0 7pt;${FT}`));
    st(".ia-sr", "color:#8a97a6;font-style:italic");
    st(".ia-cod", "font-size:7.5pt;color:#5b6b7c");
    st(".ia-d--up", "color:#2f8a5b;font-weight:bold;font-size:8pt"); st(".ia-d--down", "color:#b93a46;font-weight:bold;font-size:8pt"); st(".ia-d--eq", "color:#5b6b7c;font-size:8pt");
    root.querySelectorAll(".ia-chip").forEach(c => c.setAttribute("style", `font-size:8pt;font-weight:bold;color:${c.classList.contains("ia-chip--ok") ? "#2f8a5b" : c.classList.contains("ia-chip--warn") ? "#c9822b" : c.classList.contains("ia-chip--bad") ? "#b93a46" : "#5b6b7c"}`));
    root.querySelectorAll(".ia-guia__info").forEach(el => el.setAttribute("style", `font-size:9pt;color:#33475b;background:#f4f6f9;padding:5pt 7pt;margin:3pt 0 6pt;${FT}`));
    root.querySelectorAll(".ia-txt p, .ia-txt li, section p:not([style]), section li").forEach(p => { if (!p.closest("td") || p.closest(".ia-bal__c,.ia-pil")) p.setAttribute("style", (p.getAttribute("style") || "") + `;text-align:justify;${FT};font-size:10.5pt;margin:0 0 5pt`); });
    root.querySelectorAll(".ia-anx__d").forEach(el => el.setAttribute("style", `font-size:9pt;color:#33475b;text-align:center;${FT}`));
    root.querySelectorAll(".ia-anx__h").forEach(el => el.setAttribute("style", `font-size:10pt;color:#17324d;margin:6pt 0 4pt;${FT}`));
  }
  async function descargarWord(rec) {
    return conEspera("#ia-word", "Generando Word…", async () => {
      await cargarLogo();
      const D = rec.estado === "Cerrado" && rec.snapshot ? rec.snapshot : computeData(rec);
      const xdoc = document.implementation.createHTMLDocument("w");
      const host = xdoc.createElement("div"); host.innerHTML = renderDoc(rec, D, "word", true); xdoc.body.appendChild(host);
      const imgs = []; let nImg = 0;
      const addImg = (data, mime) => { const n = ++nImg; const ext = /png/.test(mime) ? "png" : "jpg"; const loc = `file:///C:/ubpc/informe_files/image${String(n).padStart(3, "0")}.${ext}`; imgs.push({ loc, mime, b64: data.split(",")[1] }); return loc; };
      try {
        for (const svg of [...host.querySelectorAll("svg")]) {
          try { const p = await svgAPng(svg); const loc = addImg(p.data, "image/png"); const ww = Math.min(640, p.w); const img = xdoc.createElement("img"); img.setAttribute("src", loc); img.width = ww; img.height = Math.round(p.h * ww / p.w); svg.replaceWith(img); } catch (e) { svg.remove(); }
        }
        host.querySelectorAll("img").forEach(im => { if (/huap-logo/.test(im.getAttribute("src") || "") && HUAP_DATA) im.setAttribute("src", HUAP_DATA); });
        await fijarImagenes(host, 600, 460);
        host.querySelectorAll("img").forEach(im => { const s = im.getAttribute("src") || ""; if (/^data:image\//.test(s)) im.setAttribute("src", addImg(s, s.slice(5, s.indexOf(";")))); });
        // Portada para Word (tabla, sin flex)
        const cov = host.querySelector(".ia-cover");
        if (cov) {
          const logos = cov.querySelector(".ia-cover__logos"); const meta = cov.querySelector(".ia-cover__meta");
          if (logos) { logos.setAttribute("width", "100%"); logos.setAttribute("style", "border-collapse:collapse;width:100%");
            logos.querySelectorAll("td").forEach((td, i) => td.setAttribute("style", `border:none;vertical-align:middle;text-align:${i ? "right" : "left"};width:50%;padding:0`));
            logos.querySelectorAll(".ia-cover__inst").forEach(x => { const sp = xdoc.createElement("span"); sp.innerHTML = " " + x.innerHTML.replace(/<br\s*\/?>/g, " "); sp.setAttribute("style", "font-size:9pt;color:#5b6b7c;font-family:Calibri,Arial,sans-serif"); x.replaceWith(sp); });
            logos.querySelectorAll(".ia-cover__ubpc").forEach(x => { const sp = xdoc.createElement("span"); sp.textContent = "UBPC"; sp.setAttribute("style", "background:#0b6e6e;color:#ffffff;font-family:Georgia,serif;font-size:16pt;font-weight:bold;padding:4pt 10pt"); x.replaceWith(sp); }); }
          if (meta) { meta.querySelectorAll("td").forEach((td, i) => td.setAttribute("style", `border-bottom:1px solid #e3e8ee;padding:4pt 6pt;font-size:9.5pt;font-family:Calibri,Arial,sans-serif;${i % 2 ? "" : "color:#5b6b7c;width:45%"}`)); }
          cov.outerHTML = `<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%;margin-bottom:14pt"><tr><td style="background:#0b6e6e;height:6pt;font-size:3pt;line-height:6pt;border:none">&nbsp;</td></tr></table><div class="ia-cover-w" style="text-align:center">${logos ? logos.outerHTML : ""}<p style="margin-top:80pt;font-size:10pt;letter-spacing:3pt;color:#0b6e6e;text-transform:uppercase"><b>Informe institucional</b></p>
            <p style="font-family:Georgia,serif;font-size:32pt;color:#17324d;margin:6pt 0"><b>Informe Anual de Gestión</b></p>
            <p style="font-family:Georgia,serif;font-size:54pt;color:#0b6e6e;margin:0"><b>${esc(rec.anio)}</b></p>
            <p style="font-size:14pt;color:#17324d;margin-top:20pt"><b>Unidad de Buenas Prácticas Clínicas · UBPC</b></p><p style="font-size:12pt;color:#5b6b7c">Subdirección de Gestión del Cuidado</p>
            <p style="font-size:10pt;color:#0b6e6e;margin-bottom:60pt">${esc(D.periodoLabel)}</p>${meta ? meta.outerHTML.replace('class="ia-cover__meta"', 'style="width:80%;margin:0 auto;font-size:9.5pt" align="center"') : ""}</div>`;
        }
        // Portadas divisorias como página de título de capítulo
        host.querySelectorAll(".ia-div").forEach(dv => {
          const n = dv.querySelector(".ia-div__n"), t = dv.querySelector(".ia-div__t"), de = dv.querySelector(".ia-div__d"), kp = dv.querySelector(".ia-kpis"), k = dv.querySelector(".ia-div__k");
          dv.outerHTML = `<br clear=all style="page-break-before:always"><table style="width:100%;background:#17324d"><tr><td style="background:#0b6e6e;color:#fff;padding:40pt 24pt">
            <p style="color:#d9efed;font-size:10pt;letter-spacing:3pt;text-transform:uppercase">${k ? esc(k.textContent) : ""}</p>
            <p style="color:#fff;font-family:Georgia,serif;font-size:38pt;margin:0"><b>${n ? esc(n.textContent) : ""}</b></p>
            <p style="color:#fff;font-family:Georgia,serif;font-size:24pt;margin:14pt 0"><b>${t ? esc(t.textContent) : ""}</b></p>
            <p style="color:#fff;font-size:11.5pt">${de ? esc(de.textContent) : ""}</p></td></tr></table>${kp ? kp.outerHTML : ""}`;
        });
        // Saltos de página por capítulo e índice actualizable de Word
        host.querySelectorAll(".ia-pb").forEach(s => { if (s.classList.contains("ia-cap")) s.insertAdjacentHTML("beforebegin", `<br clear=all style="page-break-before:always">`); });
        const idx = host.querySelector('[data-sec="indice"] .ia-idx');
        // Índice estático con las páginas calculadas en el PDF (si aún no se generó, sin números).
        if (idx) { idx.querySelectorAll(".ia-idx-p").forEach(sp => { sp.textContent = (rec.paginas || {})[sp.dataset.for] || ""; });
          if (!Object.keys(rec.paginas || {}).length) idx.insertAdjacentHTML("beforebegin", `<p class="ia-nota">Los números de página del índice se completan después de generar la vista previa o el PDF.</p>`); }
        host.querySelectorAll(".no-export,[data-ia-act]").forEach(n => n.remove());
        wordify(host);
        const corte = fechaCL(D.R.corte);
        const body = `<div class="Section1">${host.innerHTML}
          <table id="hdrftr" border="0" cellspacing="0" cellpadding="0"><tr><td>
          <div style="mso-element:header" id="h1"><p class="MsoHeader" style="border-bottom:1px solid #0b6e6e;padding-bottom:2pt"><b style="color:#17324d">Informe Anual de Gestión ${esc(rec.anio)} · UBPC</b> — Unidad de Buenas Prácticas Clínicas · Hospital de Urgencia Asistencia Pública</p></div>
          <div style="mso-element:footer" id="f1"><p class="MsoFooter">${esc(rec.codigo || "")} · v${esc(rec.version || 1)} · Datos al ${corte}<span style="mso-tab-count:3"></span> Página <!--[if supportFields]><span style='mso-element:field-begin'></span> PAGE <span style='mso-element:field-separator'></span><![endif]-->1<!--[if supportFields]><span style='mso-element:field-end'></span><![endif]--> de <!--[if supportFields]><span style='mso-element:field-begin'></span> NUMPAGES <span style='mso-element:field-separator'></span><![endif]-->1<!--[if supportFields]><span style='mso-element:field-end'></span><![endif]--></p></div>
          </td></tr></table></div>`;
        const html = `<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<title>Informe Anual de Gestión ${esc(rec.anio)}</title>
          <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>${WORD_CSS}</style></head><body>${body}</body></html>`;
        const B = "----=_NextPart_UBPC_IAG";
        const b64 = s => { const bytes = new TextEncoder().encode(s); let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin).replace(/.{76}/g, "$&\r\n"); };
        let mht = `MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="${B}"; type="text/html"\r\n\r\n--${B}\r\nContent-Location: file:///C:/ubpc/informe.htm\r\nContent-Transfer-Encoding: base64\r\nContent-Type: text/html; charset="utf-8"\r\n\r\n${b64(html)}\r\n`;
        imgs.forEach(im => { mht += `\r\n--${B}\r\nContent-Location: ${im.loc}\r\nContent-Transfer-Encoding: base64\r\nContent-Type: ${im.mime}\r\n\r\n${im.b64.replace(/.{76}/g, "$&\r\n")}\r\n`; });
        mht += `\r\n--${B}--\r\n`;
        const blob = new Blob([mht], { type: "application/msword" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombreArchivo(rec) + ".doc"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        ui().toast("Word descargado (editable)", "ok");
      } finally { host.remove(); }
    });
  }

  U.informeAnual = { computeData, renderDoc, generarPDF, nuevoRegistro, SECCIONES, PILARES,
    // Motor compartido con otros documentos institucionales (p. ej. Plan Anual de Trabajo).
    engine: { IA_CSS, C, cortes, wordify, fijarImagenes, cargarScript, cargarLogo, logo: () => HUAP_DATA, recActual: () => recActual(null) } };
  U.coord.views.informeAnual = view;
  U.coord.binders.informeAnual = bind;
})();
