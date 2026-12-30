/* ============================================================
   PLAN ANUAL DE TRABAJO UBPC — documento exportable
   Plantilla «Plan de Trabajo UBPC» de Documentos de trabajo.
   - Contenido inicial tomado SOLO de registros existentes (Informe Anual
     del año anterior, indicadores con ficha técnica, actividades ya
     programadas en los módulos). Lo que no existe queda «[por completar]».
   - Exportación PDF (A4 vertical + páginas horizontales para matrices y
     carta Gantt) y Word editable, con la identidad del Informe Anual.
   - No crea ni modifica módulos ni registros: solo lee.
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui;
  const esc = s => ui().esc(s);
  const E = () => (U.informeAnual && U.informeAnual.engine) || {};
  const MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  const PILARES = [
    { n: 1, t: "Apoyo y mejora continua de flujos y procesos en gestión del cuidado" },
    { n: 2, t: "Gestión documental clínica y administrativa" },
    { n: 3, t: "Programa RNAO / BPSO" },
    { n: 4, t: "Programa de fortalecimiento de buenas prácticas clínicas" }
  ];
  const SUBL = [
    { k: "4.1", t: "Capacitación clínica in situ", re: /capacit|curso|taller|charla|inducci/ },
    { k: "4.2", t: "Entrenamiento clínico en puesto de trabajo", re: /entrena|puesto de trabajo|acompa|simulaci|tutor/ },
    { k: "4.3", t: "Material educativo y transferencia del conocimiento", re: /material|bolet|evi\b|infograf|difusi|video|c[aá]psula|gu[ií]a r[aá]pida|transferencia/ },
    { k: "4.4", t: "Red de Champions Clínicos", re: /champion/ }
  ];
  const MAT_H = ["Actividad", "Meta anual", "Responsable", "Plazo", "Medio de verificación"];
  const planYear = () => { const d = new Date(); return d.getMonth() >= 6 ? d.getFullYear() + 1 : d.getFullYear(); };
  const titulo = y => "Plan Anual de Trabajo UBPC " + (y || planYear());
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const isoOf = s => { s = String(s || "").slice(0, 10); return /^\d{4}-\d{2}(-\d{2})?$/.test(s) ? s : ""; };
  const fechaCL = s => { s = isoOf(s); return s ? (s.length === 7 ? s.slice(5, 7) + "-" + s.slice(0, 4) : s.slice(8, 10) + "-" + s.slice(5, 7) + "-" + s.slice(0, 4)) : ""; };
  const fmtN = v => String(Math.round(v * 10) / 10).replace(".", ",");
  const txt = h => { const d = document.createElement("div"); d.innerHTML = h || ""; return (d.textContent || "").replace(/\s+/g, " ").trim(); };
  const PH = t => `[${t}]`;

  /* ---------- Fuentes (solo lectura) ---------- */
  function informeBase(y) {
    const l = S().all("informesAnuales").filter(r => String(r.anio) === String(y));
    if (!l.length) return null;
    return l.sort((a, b) => ((b.estado === "Cerrado") - (a.estado === "Cerrado")) || ((b.version || 1) - (a.version || 1)))[0];
  }
  function datosBase(y, inf) {
    const IA = U.informeAnual; if (!IA) return null;
    if (inf && inf.estado === "Cerrado" && inf.snapshot) return inf.snapshot;
    const hoy = ui().hoyISO();
    try { return IA.computeData({ anio: y, periodoTipo: "anual", corte: hoy < y + "-12-31" ? hoy : y + "-12-31" }); } catch (e) { return null; }
  }
  const pilarDe = r => { const m = /pilar\s*([1-4])/i.exec(r.pilar || ""); return m ? Number(m[1]) : null; };
  const sublDe = r => { const t = norm((r.actividad || "") + " " + (r.objetivo || "") + " " + (r.pilar || "")); const s = SUBL.find(x => x.re.test(t)); return s ? s.k : ""; };

  /* ---------- Contenido inicial del editor ---------- */
  const row = cells => `<tr>${cells.map(c => `<td>${c == null || c === "" ? "—" : c}</td>`).join("")}</tr>`;
  const vacio = n => row(Array(n).fill("—"));
  const thead = h => `<thead><tr>${h.map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead>`;
  function matriz(rows) { return `<table class="pt-mat">${thead(MAT_H)}<tbody>${rows.length ? rows.map(r => row([esc(r.actividad), esc(r.meta), esc(r.responsable), esc(r.plazo), esc(r.medio)])).join("") : vacio(5)}</tbody></table>`; }

  function build() {
    const Y = planYear(), B = Y - 1;
    const inf = informeBase(B), D = datosBase(B, inf);
    const proy = ((inf && inf.proy) || []).filter(r => (r.actividad || "").trim());
    const T = (inf && inf.textos) || {};

    // 1. Presentación y prioridades
    const base = [];
    if (D) {
      if (D.rnao.global != null) base.push(["Cumplimiento global RNAO / BPSO", fmtN(D.rnao.global) + "%", "≥ " + D.rnao.meta + "%", D.rnao.nEval + " evaluación(es)"]);
      if (D.nt.prom != null) base.push(["Indicador Global Norma Técnica N.º 234", fmtN(D.nt.prom) + "%", "≥ " + D.nt.meta + "%", D.nt.unidadesEnMeta + " de " + D.nt.porUnidad.length + " unidad(es) en meta"]);
      if (D.epi.inc != null) base.push(["Incidencia de LPP intrahospitalaria", fmtN(D.epi.inc) + "%", "—", D.epi.ev + " paciente(s) evaluado(s)"]);
      if (D.cap.personas != null) base.push(["Funcionarios capacitados", String(D.cap.personas), "—", D.cap.realizadas + " actividad(es)" + (D.cap.cobertura != null ? " · cobertura " + fmtN(D.cap.cobertura) + "%" : "")]);
      if (D.docs.n) base.push(["Documentos gestionados", String(D.docs.n), "—", D.docs.oficializados + " oficializado(s) · " + D.docs.pendLista.length + " pendiente(s)"]);
      if (D.champ.total) base.push(["Champions activos", String(D.champ.activos), "—", D.champ.participaciones + " participación(es)"]);
    }
    const pend = [];
    if (D) {
      if (D.nt.bajoMeta.length) pend.push(`Unidades bajo la meta NT 234 en ${B}: ${D.nt.bajoMeta.map(x => esc(x.unidad) + " (" + fmtN(x.prom) + "%)").join(", ")}.`);
      if (D.docs.pendLista.length) pend.push(`${D.docs.pendLista.length} documento(s) sin oficializar (en borrador, revisión o enviados a Calidad).`);
    }
    const plNT = S().all("planesNT234").filter(p => !/cerrad|entregad|complet|anulad/i.test((p.estado || "") + " " + (p.subestado || "")));
    if (plNT.length) pend.push(`${plNT.length} plan(es) de mejora NT 234 abiertos: ${[...new Set(plNT.map(p => p.unidad).filter(Boolean))].map(esc).join(", ") || "—"}.`);
    const plR = S().all("planesIntervencion").filter(p => !/cerrad|suspend/i.test(p.estadoCierre || ""));
    if (plR.length) pend.push(`${plR.length} plan(es) de implementación RNAO / BPSO en ejecución.`);
    const brIA = txt(T["bal.brechas"]), pnIA = txt(T["bal.pendientes"]);
    if (brIA) pend.push(`Brechas declaradas en el Informe Anual ${B}: ${esc(brIA)}`);
    if (pnIA) pend.push(`Acciones pendientes declaradas en el Informe Anual ${B}: ${esc(pnIA)}`);

    // 2. Objetivos específicos (desde las proyecciones del Informe Anual, si existen)
    const objP = n => { const l = [...new Set(proy.filter(r => pilarDe(r) === n).map(r => (r.objetivo || "").trim()).filter(Boolean))]; return l.length ? l.map(esc).join("<br>") : PH("Definir objetivo específico"); };

    // 3. Matrices por pilar
    const mk = r => ({ actividad: r.actividad, meta: r.meta, responsable: r.responsable, plazo: r.plazo, medio: r.medio || "" });
    const porP = n => proy.filter(r => pilarDe(r) === n);
    const p4 = porP(4);
    const ents = S().all("entrenamientoBPSO").filter(e => String(e.fecha || "").slice(0, 4) === String(Y))
      .map(e => ({ actividad: e.actividad || e.tipo || "", meta: e.participantes ? e.participantes + " participante(s)" : "", responsable: e.responsable || "", plazo: fechaCL(e.fecha), medio: "Registro de entrenamiento en el portal" }));
    const subRows = k => p4.filter(r => sublDe(r) === k).map(mk).concat(k === "4.2" ? ents : []);
    const sinSub = p4.filter(r => !sublDe(r)).map(mk);

    // 4. Plan anual de capacitación (actividades ya programadas en el módulo)
    const acts = S().all("actividades").filter(a => String(a.fecha || "").slice(0, 4) === String(Y)).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    const capRow = a => row([`<strong>${esc(a.actividad || "")}</strong>${a.tipo ? " · " + esc(a.tipo) : ""}`, esc(a.modalidad || ""), esc([a.estamento, [].concat(a.unidadesParticipantes || []).join(", ") || a.unidadResp].filter(Boolean).join(" · ")), a.poblacionObjetivo ? esc(a.poblacionObjetivo) + " persona(s)" : "", fechaCL(a.fecha), esc(a.responsable || "")]);
    const CAP_H = ["Actividad formativa", "Modalidad", "Público objetivo", "Cobertura esperada", "Fecha", "Responsable"];
    const conf = acts.filter(a => /curso|complet/i.test(a.estado || "")), pendC = acts.filter(a => !/curso|complet/i.test(a.estado || ""));

    // 6. Indicadores (fichas técnicas existentes)
    const IC = U.indicadoresCalc || {};
    const inds = S().all("indicadores").slice().sort((a, b) => String(a.programa || "").localeCompare(String(b.programa || "")) || String(a.nombre || "").localeCompare(String(b.nombre || "")));
    const unid = i => (i.unidadMedida && !/porcentaje/i.test(i.unidadMedida)) ? "" : "%";
    const lb = i => { let v = null; try { v = IC.currentValue ? IC.currentValue(i, { hasta: B + "-~" }) : null; } catch (e) {} if (v == null && i.lineaBase !== "" && i.lineaBase != null && !isNaN(Number(i.lineaBase))) return fmtN(Number(i.lineaBase)) + unid(i) + "<br><small>línea base de la ficha</small>"; return v == null ? "Sin registro" : fmtN(v) + unid(i); };
    const meta = i => { if (i.meta === "" || i.meta == null) return "—"; const m = fmtN(Number(i.meta)) + unid(i);
      if (i.sentido === "Dentro de un rango" && i.metaMax !== "" && i.metaMax != null) return fmtN(Number(i.meta)) + "–" + fmtN(Number(i.metaMax)) + unid(i);
      return (i.sentido === "Menor es mejor" ? "≤ " : "≥ ") + m; };
    const indRows = inds.map(i => row([`<strong>${esc(i.nombre || "")}</strong>${i.codigo || i.codigoNquire ? `<br><small>${esc(i.codigo || i.codigoNquire)}${i.programa ? " · " + esc(i.programa) : ""}</small>` : ""}`, lb(i), meta(i), esc(i.periodicidad || ""), esc(i.responsable || "")])).join("");

    // 7. Recursos y coordinación (datos existentes como apoyo)
    const refs = S().all("usuarios").filter(u => u.rol === "referente" && u.nombre).map(u => esc(u.nombre));
    const unImpl = [...new Set(S().all("guiasBPSO").filter(g => g.estado === "Activa").reduce((a, g) => a.concat((g.unidades || []).map(x => x.unidad)), []).filter(Boolean))];

    return `<h2 data-pt="presentacion">1. Presentación y prioridades ${Y}</h2>
      <p>${PH("Propósito del plan en 3 a 4 líneas: qué busca la UBPC en " + Y + " a partir de los resultados, brechas y compromisos pendientes de " + B)}</p>
      <h3>Punto de partida ${B}</h3>
      ${base.length ? `<table class="pt-base">${thead(["Ámbito", "Resultado " + B, "Meta", "Base del dato"])}<tbody>${base.map(r => row(r.map(esc))).join("")}</tbody></table>` : `<p>${PH("Sin resultados " + B + " registrados en el portal")}</p>`}
      <h3>Brechas y compromisos pendientes</h3>
      ${pend.length ? `<ul>${pend.map(x => `<li>${x}</li>`).join("")}</ul>` : `<p>${PH("Registrar brechas y compromisos pendientes")}</p>`}
      <h3>Prioridades ${Y}</h3>
      <ol><li>${PH("Prioridad 1")}</li><li>${PH("Prioridad 2")}</li><li>${PH("Prioridad 3")}</li></ol>
      <h2 data-pt="objetivos">2. Objetivos</h2>
      <p><strong>Objetivo general:</strong> ${PH("Redactar el objetivo general del plan")}</p>
      <table class="pt-obj">${thead(["Pilar de la cartera de servicios", "Objetivo específico " + Y])}<tbody>${PILARES.map(p => row([`<strong>Pilar ${p.n}.</strong> ${esc(p.t)}`, objP(p.n)])).join("")}</tbody></table>
      <h2 data-pt="pilares" data-orient="land">3. Plan de trabajo por pilares</h2>
      <p>Solo actividades planificadas y validadas para ${Y}. La carta Gantt (capítulo 5) se arma con la columna <strong>Plazo</strong> (ej.: «marzo», «abril a junio», «1er semestre», «trimestral», «todo el año», «15-05-${Y}»).</p>
      ${[1, 2, 3].map(n => `<h3>Pilar ${n} · ${esc(PILARES[n - 1].t)}</h3>${matriz(porP(n).map(mk))}`).join("")}
      <h3>Pilar 4 · ${esc(PILARES[3].t)}</h3>
      ${SUBL.map(s => `<h4>${s.k} ${esc(s.t)}</h4>${matriz(subRows(s.k))}${s.k === "4.1" ? `<p><em>Detalle de las actividades formativas en el capítulo 4 · Plan anual de capacitación.</em></p>` : ""}`).join("")}
      ${sinSub.length ? `<h4>Pilar 4 · actividades sin sublínea asignada</h4>${matriz(sinSub)}` : ""}
      <h2 data-pt="capacitacion" data-orient="land">4. Plan anual de capacitación</h2>
      <h3>Actividades confirmadas</h3>
      <table class="pt-cap">${thead(CAP_H)}<tbody>${conf.length ? conf.map(capRow).join("") : vacio(6)}</tbody></table>
      <h3>Pendientes de coordinación con Capacitación</h3>
      <table class="pt-cap">${thead(CAP_H)}<tbody>${pendC.length ? pendC.map(capRow).join("") : vacio(6)}</tbody></table>
      ${acts.length ? `<p><em>Actividades registradas para ${Y} en el módulo de Capacitación: «En curso / Completado» se consideran confirmadas y «Pendiente», por coordinar.</em></p>` : ""}
      <h2 data-pt="gantt" data-orient="land">5. Cronograma anual</h2>
      <div class="pt-gantt" contenteditable="false">${ganttHTML(null, Y)}</div>
      <h2 data-pt="indicadores">6. Indicadores y metas</h2>
      <table class="pt-ind">${thead(["Indicador", "Línea base " + B, "Meta " + Y, "Periodicidad", "Responsable"])}<tbody>${indRows || vacio(5)}</tbody></table>
      <p><em>Indicadores y metas según su ficha técnica vigente (módulo Indicadores UBPC). Línea base: último resultado registrado de ${B}.</em></p>
      <h2 data-pt="recursos">7. Recursos, seguimiento y evaluación</h2>
      <table class="pt-rec">${thead(["Ámbito", "Definición para " + Y])}<tbody>
        ${row(["<strong>Recursos necesarios</strong>", PH("Recursos humanos, materiales, tiempo protegido y espacios")])}
        ${row(["<strong>Referentes técnicos</strong>", (refs.length ? "Referente(s) técnico(s) registrado(s): " + refs.join(", ") + ". " : "") + PH("Necesidad de referentes técnicos por pilar o guía")])}
        ${row(["<strong>Coordinación con unidades y servicios</strong>", (unImpl.length ? "Unidades implementadoras BPSO: " + unImpl.map(esc).join(", ") + ". " : "") + PH("Jefaturas y servicios con los que se coordinará")])}
        ${row(["<strong>Seguimiento de actividades e indicadores</strong>", PH("Instancia, frecuencia y responsable del seguimiento")])}
        ${row(["<strong>Evaluación semestral y cierre anual</strong>", PH("Fechas del corte semestral y del cierre anual, y a quién se informa")])}
      </tbody></table>`;
  }

  /* ---------- Plazo → meses (para la carta Gantt) ---------- */
  const MRE = /\b(ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic)[a-z]*\.?/g;
  const MIDX = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11 };
  function mesesDe(plazo) {
    const t = norm(plazo).trim(); const out = new Set();
    if (!t || t === "—" || t === "-") return out;
    const rng = (a, b) => { for (let i = a; i <= b; i++) out.add(i); };
    if (/todo el ano|anual|permanente|continu|mensual|ene\w*\s*(a|-|–|al)\s*dic/.test(t)) { rng(0, 11); return out; }
    if (/trimestral/.test(t)) { [2, 5, 8, 11].forEach(i => out.add(i)); }
    if (/semestral/.test(t)) { [5, 11].forEach(i => out.add(i)); }
    if (/(1er|1º|1°|primer|1)\s*semestre|\bs1\b/.test(t)) rng(0, 5);
    if (/(2do|2º|2°|segundo|2)\s*semestre|\bs2\b/.test(t)) rng(6, 11);
    [[/(1er|1º|1°|primer|1)\s*trimestre|\b[tq]1\b/, 0], [/(2do|2º|2°|segundo|2)\s*trimestre|\b[tq]2\b/, 3], [/(3er|3º|3°|tercer|3)\s*trimestre|\b[tq]3\b/, 6], [/(4to|4º|4°|cuarto|4)\s*trimestre|\b[tq]4\b/, 9]].forEach(([re, a]) => { if (re.test(t)) rng(a, a + 2); });
    let m; const re1 = /(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/g; while ((m = re1.exec(t))) { const k = Number(m[2]) - 1; if (k >= 0 && k < 12) out.add(k); }
    const re2 = /(\d{4})-(\d{2})(-\d{2})?/g; while ((m = re2.exec(t))) { const k = Number(m[2]) - 1; if (k >= 0 && k < 12) out.add(k); }
    const toks = []; MRE.lastIndex = 0; while ((m = MRE.exec(t))) toks.push({ i: MIDX[m[1]], s: m.index, e: m.index + m[0].length });
    toks.forEach((k, j) => { out.add(k.i); const nx = toks[j + 1]; if (nx && /^\s*(a|al|-|–|—|hasta|y hasta)\s*$/.test(t.slice(k.e, nx.s)) && nx.i >= k.i) rng(k.i, nx.i); });
    return out;
  }
  // Lee las matrices del capítulo «Plan de trabajo por pilares» desde el documento.
  function actividadesDe(root) {
    if (!root) return [];
    const kids = [...root.children]; const out = [];
    let i = kids.findIndex(el => el.tagName === "H2" && (el.dataset.pt === "pilares" || /plan de trabajo por pilares/i.test(el.textContent)));
    if (i < 0) return out;
    let pil = "", sub = "";
    for (i++; i < kids.length && kids[i].tagName !== "H2"; i++) {
      const el = kids[i];
      // Fin del capítulo 3 aunque el título del capítulo siguiente quede anidado o sin formato de H2.
      if (el.querySelector && el.querySelector("h2,[data-pt]")) break;
      if (/^\s*[4-7]\.\s*(plan anual de capacitaci|cronograma|indicadores y metas|recursos)/i.test(el.textContent || "") && /^H[1-6]$|^P$|^DIV$/.test(el.tagName) && (el.textContent || "").length < 80) break;
      if (el.tagName === "H3") { pil = el.textContent.trim(); sub = ""; continue; }
      if (el.tagName === "H4") { sub = el.textContent.trim(); continue; }
      const tbls = el.tagName === "TABLE" ? [el] : [...el.querySelectorAll("table")];
      tbls.forEach(tb => {
        const hs = [...tb.querySelectorAll("tr:first-child th, thead th")].map(h => norm(h.textContent));
        const ia = hs.findIndex(h => /actividad/.test(h)), ip = hs.findIndex(h => /plazo/.test(h));
        // Solo matrices por pilar (con columna «Plazo»); el plan de capacitación no entra en la carta Gantt.
        if (ia < 0 || ip < 0 || tb.classList.contains("pt-cap")) return;
        [...tb.querySelectorAll("tr")].filter(r => r.querySelector("td")).forEach(r => {
          const c = [...r.children]; const a = (c[ia] && c[ia].textContent || "").trim();
          if (!a || a === "—" || a === "-") return;
          const pl = ip >= 0 && c[ip] ? c[ip].textContent.trim() : "";
          out.push({ pilar: pil, sub, act: a, plazo: pl, meses: mesesDe(pl) });
        });
      });
    }
    return out;
  }
  function ganttHTML(root, year) {
    const acts = actividadesDe(root);
    const head = `<thead><tr><th class="g-a">Actividad</th><th class="g-p">Plazo</th>${MES.map(m => `<th class="g-m">${m}</th>`).join("")}</tr></thead>`;
    if (!acts.length) return `<table class="pt-g">${head}<tbody><tr><td colspan="14" class="g-v">Sin actividades en las matrices del capítulo 3. La carta Gantt se completa sola al registrar actividades con su plazo.</td></tr></tbody></table>`;
    let body = "", lp = null, ls = null;
    acts.forEach(a => {
      if (a.pilar !== lp) { body += `<tr class="g-pil"><td colspan="14">${esc(a.pilar || "Sin pilar")}</td></tr>`; lp = a.pilar; ls = null; }
      if (a.sub && a.sub !== ls) { body += `<tr class="g-sub"><td colspan="14">${esc(a.sub)}</td></tr>`; ls = a.sub; }
      const cells = a.meses.size ? MES.map((m, i) => `<td class="g-c${a.meses.has(i) ? " on" : ""}">${a.meses.has(i) ? "■" : ""}</td>`).join("")
        : `<td colspan="12" class="g-v">Plazo por definir</td>`;
      body += `<tr><td class="g-a">${esc(a.act)}</td><td class="g-p">${esc(a.plazo || "—")}</td>${cells}</tr>`;
    });
    return `<table class="pt-g">${head}<tbody>${body}</tbody></table><p class="pt-g-nota">Generada automáticamente desde la columna «Plazo» de las matrices por pilar${year ? " · año " + year : ""}.</p>`;
  }
  function refreshGantt(bodyEl) {
    const g = bodyEl && bodyEl.querySelector(".pt-gantt"); if (!g) return;
    const y = (/20\d\d/.exec((document.getElementById("doc-title") || {}).value || "") || [planYear()])[0];
    const h = ganttHTML(bodyEl, y); if (g.innerHTML !== h) g.innerHTML = h;
  }

  /* ---------- Estilos ---------- */
  const PT_CSS = () => { const C = E().C || { pet: "#0b6e6e", az: "#17324d", gr3: "#f4f6f9", gr2: "#e3e8ee" }; return `
    .pt-doc .ia-tbl td small{font-size:7.6pt;color:#5b6b7c}
    .pt-doc .ia-tbl.pt-mat th:nth-child(1){width:33%}.pt-doc .ia-tbl.pt-mat th:nth-child(2){width:18%}.pt-doc .ia-tbl.pt-mat th:nth-child(3){width:15%}.pt-doc .ia-tbl.pt-mat th:nth-child(4){width:12%}.pt-doc .ia-tbl.pt-mat th:nth-child(5){width:22%}
    .pt-doc .ia-tbl.pt-obj td:first-child,.pt-doc .ia-tbl.pt-rec td:first-child{width:34%;background:${C.gr3}}
    .pt-doc .ia-tbl.pt-ind th:nth-child(1){width:42%}.pt-doc .ia-tbl.pt-ind td:nth-child(n+2){text-align:center}
    .pt-doc h3.ia-h3{margin-top:8px}
    .pt-g{width:100%;border-collapse:collapse;font-size:8.2pt;table-layout:fixed}
    .pt-g th{background:${C.az};color:#fff;padding:4px 3px;border:1px solid ${C.az};font-size:7.8pt}
    .pt-g td{border:1px solid ${C.gr2};padding:3px 4px;vertical-align:middle}
    .pt-g .g-a{width:31%;text-align:left}.pt-g .g-p{width:13%;text-align:left;font-size:7.6pt;color:#5b6b7c}.pt-g .g-m{width:4.65%}
    .pt-g .g-c{text-align:center;color:transparent;font-size:6pt}.pt-g .g-c.on{background:${C.pet};color:${C.pet}}
    .pt-g tr.g-pil td{background:${C.pet};color:#fff;font-weight:700;font-size:8.4pt}
    .pt-g tr.g-sub td{background:#d9efed;color:${C.az};font-weight:700}
    .pt-g .g-v{color:#8a97a6;font-style:italic;text-align:center}
    .pt-g tr{break-inside:avoid;page-break-inside:avoid}
    .pt-g-nota{font-size:7.8pt;color:#5b6b7c;margin:3px 0 0}
    .pt-ph{color:#8a97a6;font-style:italic}`; };
  const EDITOR_CSS = `.doc-page__body .pt-gantt{margin:6px 0 12px;user-select:none}
    .doc-page__body .pt-gantt table.pt-g td,.doc-page__body .pt-gantt table.pt-g th{padding:3px 4px}
    .doc-page__body h4{font-size:.95rem;color:#0b6e6e;margin:10px 0 4px}`;
  function estiloEditor() {
    if (document.getElementById("pt-style")) return;
    const st = document.createElement("style"); st.id = "pt-style"; st.textContent = PT_CSS() + EDITOR_CSS; document.head.appendChild(st);
  }

  /* ---------- Modelo exportable ---------- */
  function meta(tituloDoc, rec, me) {
    rec = rec || {};
    const y = (/20\d\d/.exec(tituloDoc || "") || [planYear()])[0];
    const est = (U.docsEditor && U.docsEditor.ESTADOS && U.docsEditor.ESTADOS[rec.estado || "borrador"]) || null;
    return { y, titulo: tituloDoc || titulo(y), codigo: rec.codigo || "", version: rec.version || 1, estado: est ? est.label : "Borrador",
      responsable: rec.finalizadoPor || rec.aprobadoPor || (me ? me.nombre : ""), cargo: me && me.cargo ? me.cargo : "Coordinación UBPC",
      fecha: (rec.fechaFinalizado || rec.fechaModificacion || new Date().toISOString()).slice(0, 10) };
  }
  // Separa el documento editado en capítulos y lo pasa al formato del Informe Anual.
  function capitulos(bodyHTML) {
    const d = document.implementation.createHTMLDocument("p"); const root = d.createElement("div"); root.innerHTML = bodyHTML || ""; d.body.appendChild(root);
    root.querySelectorAll(".doc-cover, .doc-pagebreak").forEach(n => n.remove());
    const g = root.querySelector(".pt-gantt"); if (g) { g.innerHTML = ganttHTML(root); g.removeAttribute("contenteditable"); }
    const caps = []; let cur = null;
    [...root.childNodes].forEach(n => {
      if (n.nodeType === 1 && n.tagName === "H2") { cur = { t: n.textContent.trim(), land: n.dataset.orient === "land" || /plan de trabajo por pilares|plan anual de capacitaci|cronograma/i.test(n.textContent), nodes: [] }; caps.push(cur); return; }
      if (!cur) { if (n.nodeType === 1 && n.textContent.trim()) { cur = { t: "", land: false, nodes: [] }; caps.push(cur); } else return; }
      cur.nodes.push(n);
    });
    return caps.map((c, i) => {
      const m = /^(\d+)[.)]?\s*(.*)$/.exec(c.t); const num = m ? m[1] : (c.t ? String(i + 1) : ""), tt = m ? m[2] : c.t;
      const box = d.createElement("div"); c.nodes.forEach(n => box.appendChild(n));
      let sub = 0;
      box.querySelectorAll("h3").forEach(h => { sub++; const x = d.createElement("h2"); x.className = "ia-h2"; x.setAttribute("data-toc", "2"); x.setAttribute("data-toc-id", "c" + num + "-" + sub); x.setAttribute("data-toc-t", num + "." + sub + " " + h.textContent.trim()); x.innerHTML = `<span>${num}.${sub}</span> ${esc(h.textContent.trim())}`; h.replaceWith(x); });
      box.querySelectorAll("h4").forEach(h => { const x = d.createElement("h3"); x.className = "ia-h3"; x.textContent = h.textContent.trim(); h.replaceWith(x); });
      box.querySelectorAll("table").forEach(t => { if (!t.classList.contains("pt-g")) t.classList.add("ia-tbl"); t.removeAttribute("style"); t.querySelectorAll("td,th").forEach(x => { if (!x.closest(".pt-g")) x.removeAttribute("style"); }); });
      // Textos «[por completar]» en gris (solo nodos de texto, sin duplicar).
      const tw = d.createTreeWalker(box, 4), tn = []; for (let n = tw.nextNode(); n; n = tw.nextNode()) if (/\[[^\[\]]{2,240}\]/.test(n.nodeValue)) tn.push(n);
      tn.forEach(n => { const sp = d.createElement("span"); sp.innerHTML = esc(n.nodeValue).replace(/\[([^\[\]]{2,240})\]/g, '<span class="pt-ph">[$1]</span>'); n.replaceWith(...sp.childNodes); });
      box.querySelectorAll("p").forEach(p => { if (!p.textContent.trim() && !p.querySelector("img")) p.remove(); });
      const id = "cap" + (num || i);
      const head = tt ? `<div class="ia-cap__h" data-toc="1" data-toc-id="${id}" data-toc-t="${esc((num ? num + ". " : "") + tt)}"><span class="ia-cap__n">${esc(num)}</span><div><h1 class="ia-h1">${esc(tt)}</h1></div></div>` : "";
      return { num, t: tt, land: c.land, html: `<section class="ia-cap" data-cap="${id}">${head}${box.innerHTML}</section>` };
    });
  }
  function portada(M) {
    const logo = (E().logo && E().logo()) || "assets/img/huap-logo.png", logoU = S().getConfig("informeAnual.logoUBPC", "");
    return `<section class="ia-full ia-cover">
      <div class="ia-cover__band"></div>
      <table class="ia-cover__logos"><tbody><tr>
        <td class="l"><img src="${logo}" alt="HUAP" class="ia-cover__logo"><div class="ia-cover__inst">Hospital de Urgencia<br>Asistencia Pública</div></td>
        <td class="r">${logoU ? `<img src="${logoU}" alt="UBPC" class="ia-cover__logo">` : `<div class="ia-cover__ubpc">UBPC</div>`}<div class="ia-cover__inst">Unidad de Buenas<br>Prácticas Clínicas</div></td>
      </tr></tbody></table>
      <div class="ia-cover__mid">
        <div class="ia-cover__kicker">Planificación institucional</div>
        <div class="ia-cover__title">Plan Anual de Trabajo UBPC</div>
        <div class="ia-cover__year">${esc(M.y)}</div>
        <div class="ia-cover__rule"></div>
        <div class="ia-cover__unit">Unidad de Buenas Prácticas Clínicas · UBPC</div>
        <div class="ia-cover__sub">Subdirección de Gestión del Cuidado</div>
      </div>
      <table class="ia-cover__meta"><tbody>
        <tr><td>Responsable</td><td><b>${esc(M.responsable || "—")}</b>${M.cargo ? `<br><span>${esc(M.cargo)}</span>` : ""}</td></tr>
        <tr><td>Dependencia</td><td><b>Subdirección de Gestión del Cuidado · HUAP</b></td></tr>
        <tr><td>Fecha</td><td><b>${fechaCL(M.fecha)}</b></td></tr>
        <tr><td>Versión · Estado</td><td><b>v${esc(M.version)}</b> · ${esc(M.estado)}</td></tr>
        ${M.codigo ? `<tr><td>Código documental</td><td><b>${esc(M.codigo)}</b></td></tr>` : ""}
      </tbody></table>
      <div class="ia-cover__foot">Hospital de Urgencia Asistencia Pública · Unidad de Buenas Prácticas Clínicas</div>
    </section>`;
  }
  function indice(caps, pag) {
    const items = [];
    caps.forEach(c => { const d = document.createElement("div"); d.innerHTML = c.html; d.querySelectorAll("[data-toc]").forEach(el => items.push({ id: el.dataset.tocId, t: el.dataset.tocT, lvl: el.dataset.toc })); });
    return `<section class="ia-cap"><div class="ia-cap__h"><span class="ia-cap__n"></span><div><h1 class="ia-h1">Índice</h1></div></div>
      <table class="ia-idx"><tbody>${items.map(t => `<tr class="ia-idx__r ia-idx__r--${t.lvl}"><td class="t">${esc(t.t)}</td><td class="d"></td><td class="p"><span class="ia-idx-p" data-for="${t.id}">${(pag && pag[t.id]) || ""}</span></td></tr>`).join("")}</tbody></table></section>`;
  }
  // Tramos: portada | índice | capítulos agrupados por orientación (vertical / horizontal).
  function tramos(caps) {
    const out = [{ k: "cover", land: false }, { k: "index", land: false }];
    caps.forEach(c => { const last = out[out.length - 1]; if (last.k === "caps" && last.land === c.land) last.caps.push(c); else out.push({ k: "caps", land: c.land, caps: [c] }); });
    return out;
  }

  /* ---------- PDF ---------- */
  const MM = 96 / 25.4, PG = { mx: 15, mt: 19, mb: 15 };
  async function iframeTramo(html, land) {
    const W = Math.round(((land ? 297 : 210) - PG.mx * 2) * MM), pageH = Math.floor(((land ? 210 : 297) - PG.mt - PG.mb) * MM);
    const fr = document.createElement("iframe"); fr.setAttribute("aria-hidden", "true");
    fr.style.cssText = `position:fixed;left:-14000px;top:0;width:${W}px;height:1200px;border:0;visibility:hidden`;
    document.body.appendChild(fr);
    const d = fr.contentDocument;
    const fonts = [...document.querySelectorAll('link[rel="stylesheet"]')].filter(l => /fonts\.googleapis/.test(l.href)).map(l => `<link rel="stylesheet" href="${l.href}">`).join("");
    d.open(); d.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<base href="${document.baseURI}">${fonts}<style>html,body{margin:0;padding:0;background:#fff}${E().IA_CSS}${PT_CSS()}</style></head><body><div class="ia-doc ia-doc--pdf pt-doc" style="width:${W}px">${html}</div></body></html>`); d.close();
    await new Promise(r => { if (d.readyState === "complete") r(); else fr.onload = () => r(); setTimeout(r, 3000); });
    if (d.fonts && d.fonts.ready) { try { await d.fonts.ready; } catch (e) {} }
    await Promise.all([...d.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 4000); })));
    d.querySelectorAll(".ia-full").forEach(el => { el.style.height = (pageH - 2) + "px"; });
    return { fr, d, rep: d.querySelector(".ia-doc"), W, pageH, land };
  }
  async function generarPDF(tituloDoc, bodyHTML, rec, me) {
    const eng = E(); if (!eng.cortes) throw new Error("Motor de exportación no disponible");
    await eng.cargarScript("assets/vendor/html2canvas-pro.min.js"); await eng.cargarScript("assets/vendor/jspdf.umd.min.js"); await eng.cargarLogo();
    const M = meta(tituloDoc, rec, me), caps = capitulos(bodyHTML), TR = tramos(caps);
    // Dentro de un tramo horizontal, cada capítulo empieza en hoja nueva.
    const htmlTramo = (t, pag) => t.k === "cover" ? portada(M) : t.k === "index" ? indice(caps, pag) : t.caps.map((c, i) => i && t.land ? c.html.replace('<section class="ia-cap"', '<section class="ia-cap ia-pb"') : c.html).join("");
    const frames = [];
    try {
      for (const t of TR) frames.push(Object.assign(await iframeTramo(htmlTramo(t), t.land), { t }));
      frames.forEach(f => { f.cuts = eng.cortes(f.rep, f.pageH, f.fr.contentWindow); });
      // Números de página reales para el índice
      const pag = {}; let base = 0;
      frames.forEach(f => { const r0 = f.rep.getBoundingClientRect().top;
        f.d.querySelectorAll("[data-toc]").forEach(el => { const y = el.getBoundingClientRect().top - r0 + 2; const i = f.cuts.findIndex(([a, b]) => y >= a && y < b); pag[el.dataset.tocId] = base + i + 1; });
        base += f.cuts.length; });
      const fi = frames.find(f => f.t.k === "index"); if (fi) { fi.d.querySelectorAll(".ia-idx-p").forEach(s => { s.textContent = pag[s.dataset.for] || ""; }); fi.cuts = eng.cortes(fi.rep, fi.pageH, fi.fr.contentWindow); }
      const N = frames.reduce((n, f) => n + f.cuts.length, 0);
      const h2c = typeof window.html2canvas === "function" ? window.html2canvas : window.html2canvas.html2canvas;
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
      let pn = 0; const logo = eng.logo && eng.logo();
      for (const f of frames) {
        const canvas = await h2c(f.rep, { scale: 1.7, backgroundColor: "#ffffff", useCORS: true, logging: false, windowWidth: f.W, windowHeight: 1200, scrollX: 0, scrollY: 0 });
        const k = canvas.width / f.rep.getBoundingClientRect().width;
        const PW = f.land ? 297 : 210, PH = f.land ? 210 : 297;
        f.cuts.forEach(([a, b]) => {
          const y0 = Math.round(a * k), h = Math.max(1, Math.min(canvas.height - y0, Math.round((b - a) * k)));
          const pc = document.createElement("canvas"); pc.width = canvas.width; pc.height = h;
          const cx = pc.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, pc.width, h); cx.drawImage(canvas, 0, y0, canvas.width, h, 0, 0, canvas.width, h);
          if (pn) pdf.addPage("a4", f.land ? "landscape" : "portrait");
          pn++;
          pdf.addImage(pc.toDataURL("image/jpeg", 0.85), "JPEG", PG.mx, PG.mt, PW - PG.mx * 2, (h / k) / MM, undefined, "FAST");
          if (f.t.k === "cover") return;
          pdf.setDrawColor(11, 110, 110); pdf.setLineWidth(0.5); pdf.line(PG.mx, 13.2, PW - PG.mx, 13.2);
          if (logo) { try { pdf.addImage(logo, "PNG", PG.mx, 5.2, 7, 7); } catch (e) {} }
          pdf.setFont("helvetica", "bold"); pdf.setFontSize(8.5); pdf.setTextColor(23, 50, 77);
          pdf.text("Plan Anual de Trabajo UBPC " + M.y, PG.mx + 9, 9.3);
          pdf.setFont("helvetica", "normal"); pdf.setFontSize(7.5); pdf.setTextColor(91, 107, 124);
          pdf.text("Unidad de Buenas Prácticas Clínicas · Hospital de Urgencia Asistencia Pública", PG.mx + 9, 12.2);
          pdf.text("Subdirección de Gestión del Cuidado", PW - PG.mx, 9.3, { align: "right" });
          pdf.setDrawColor(227, 232, 238); pdf.setLineWidth(0.3); pdf.line(PG.mx, PH - 10.5, PW - PG.mx, PH - 10.5);
          pdf.text([M.codigo, "v" + M.version, M.estado].filter(Boolean).join("  ·  "), PG.mx, PH - 6.5);
          pdf.setFont("helvetica", "bold"); pdf.setTextColor(11, 110, 110);
          pdf.text(`Página ${pn} de ${N}`, PW - PG.mx, PH - 6.5, { align: "right" });
        });
      }
      return { pdf, nombre: M.titulo.replace(/[^\wÁÉÍÓÚáéíóúÑñ .-]+/g, " ").replace(/\s+/g, " ").trim() + " v" + M.version, pag };
    } finally { frames.forEach(f => f.fr.remove()); }
  }
  async function conEspera(id, txtB, fn) {
    const b = document.getElementById(id); const t0 = b ? b.innerHTML : "";
    if (b) { b.disabled = true; b.textContent = txtB; }
    try { return await fn(); } catch (e) { console.error(e); ui().toast("No se pudo generar: " + (e.message || e), "danger"); }
    finally { if (b) { b.disabled = false; b.innerHTML = t0; } }
  }
  let _pag = {};
  function exportPDF(tituloDoc, bodyHTML, rec, me) {
    return conEspera("doc-print", "Generando PDF…", async () => {
      const r = await generarPDF(tituloDoc, bodyHTML, rec, me); _pag = r.pag;
      const url = r.pdf.output("bloburl");
      ui().modal({ title: "Vista previa · " + tituloDoc, wide: true,
        body: `<iframe src="${url}" style="width:100%;height:76vh;border:1px solid #e3e8ee;border-radius:8px" title="Vista previa del plan"></iframe>`,
        footer: `<button class="btn btn--ghost" data-close>Cerrar</button><button class="btn btn--primary" data-dl>⬇️ Descargar PDF</button>`,
        onMount(m) { m.querySelector("[data-dl]").onclick = () => r.pdf.save(r.nombre + ".pdf"); } });
    });
  }

  /* ---------- Word (MHTML con secciones verticales y horizontales) ---------- */
  const WORD_CSS = `
    body{font-family:Calibri,'Segoe UI',Arial,sans-serif;font-size:10.5pt;color:#1e2b3a}
    p{margin:0 0 5pt;text-align:justify}
    li{text-align:justify}
    td p{text-align:left}
    h1{font-family:Georgia,serif;font-size:17pt;color:#17324d;margin:0 0 8pt;border-bottom:2.25pt solid #0b6e6e;padding-bottom:4pt;mso-outline-level:1}
    h2{font-family:Georgia,serif;font-size:12.5pt;color:#17324d;margin:12pt 0 5pt;border-left:3pt solid #0b6e6e;padding-left:6pt;background:#f4f6f9;mso-outline-level:2}
    h3{font-size:10.5pt;color:#0b6e6e;margin:9pt 0 4pt;text-transform:uppercase}
    table{border-collapse:collapse;width:100%}
    .ia-tbl th{background:#17324d;color:#fff;font-size:8.5pt;padding:4pt 5pt;border:1px solid #17324d;text-align:left}
    .ia-tbl td{font-size:8.8pt;padding:3pt 5pt;border:1px solid #d9e0e8;vertical-align:top}
    .pt-g th{background:#17324d;color:#fff;font-size:7.5pt;padding:3pt;border:1px solid #17324d}
    .pt-g td{font-size:8pt;padding:2pt 3pt;border:1px solid #d9e0e8}
    .pt-ph{color:#8a97a6;font-style:italic}
    .ia-idx td{font-size:10.5pt;padding:2pt}
    .ia-cover-w{text-align:center}
    p.MsoHeader,p.MsoFooter{font-size:8pt;color:#5b6b7c;margin:0}
    table#hdrftr{margin:0 0 0 900in;width:1px;height:1px;overflow:hidden}`;
  const pageCSS = (i, land) => `@page Section${i}{size:${land ? "29.7cm 21cm" : "21cm 29.7cm"};${land ? "mso-page-orientation:landscape;" : ""}margin:2.7cm 1.8cm 2cm 1.8cm;mso-header-margin:1.2cm;mso-footer-margin:.9cm;mso-header:h1;mso-footer:f1;${i === 1 ? "mso-title-page:yes;" : ""}} div.Section${i}{page:Section${i}}`;
  function inlineWord(root) {
    // Word no aplica bien clases en celdas: se fijan estilos en línea en la Gantt y tablas.
    root.querySelectorAll(".pt-g tr.g-pil td").forEach(td => td.setAttribute("style", "background:#0b6e6e;color:#fff;font-weight:bold;font-size:8.5pt;padding:3pt 4pt"));
    root.querySelectorAll(".pt-g tr.g-sub td").forEach(td => td.setAttribute("style", "background:#d9efed;color:#17324d;font-weight:bold;padding:3pt 4pt"));
    root.querySelectorAll(".pt-g td.g-c").forEach(td => td.setAttribute("style", td.classList.contains("on") ? "background:#0b6e6e;color:#0b6e6e;text-align:center;border:1px solid #d9e0e8" : "border:1px solid #d9e0e8"));
    root.querySelectorAll(".pt-g td.g-v").forEach(td => td.setAttribute("style", "color:#8a97a6;font-style:italic;text-align:center;border:1px solid #d9e0e8"));
    root.querySelectorAll(".pt-g th").forEach(th => th.setAttribute("style", "background:#17324d;color:#fff;font-size:7.5pt;padding:3pt;border:1px solid #17324d"));
    root.querySelectorAll(".ia-tbl th").forEach(th => th.setAttribute("style", "background:#17324d;color:#fff;font-size:8.5pt;padding:4pt 5pt;border:1px solid #17324d;text-align:left"));
    root.querySelectorAll(".ia-tbl td").forEach(td => td.setAttribute("style", "font-size:8.8pt;padding:3pt 5pt;border:1px solid #d9e0e8;vertical-align:top"));
    root.querySelectorAll("table").forEach(t => { if (t.id !== "hdrftr") { t.setAttribute("width", "100%"); t.setAttribute("cellspacing", "0"); t.setAttribute("cellpadding", "0"); } });
    root.querySelectorAll(".pt-g th.g-m, .pt-g td.g-c").forEach(c => c.setAttribute("width", "4%"));
    root.querySelectorAll(".pt-g .g-a").forEach(c => c.setAttribute("width", "30%"));
    root.querySelectorAll(".ia-cap__h").forEach(h => { const n = h.querySelector(".ia-cap__n"), t = h.querySelector("h1"); const x = root.ownerDocument.createElement("h1"); x.textContent = ((n && n.textContent.trim()) ? n.textContent.trim() + ". " : "") + (t ? t.textContent : ""); h.replaceWith(x); });
  }
  /* Copia los estilos REALES del editor (lo que el usuario ve en pantalla) como estilos en línea,
     para que Word conserve fuentes, colores, tablas y alineación. */
  const PX2PT = v => Math.round(parseFloat(v) * 0.75 * 10) / 10;
  // Letra de Word: Calibri (se ve limpia y está en todos los equipos con Office).
  function familia() { return "Calibri,'Segoe UI',Arial,sans-serif"; }
  const transp = c => !c || c === "transparent" || /rgba\(.*,\s*0\)$/.test(c);
  function estiloDe(cs, el) {
    const t = el.tagName, o = [];
    o.push("font-family:" + familia(cs.fontFamily), "font-size:" + PX2PT(cs.fontSize) + "pt", "color:" + cs.color);
    if (parseInt(cs.fontWeight, 10) >= 600) o.push("font-weight:bold"); else if (/^(B|STRONG|TH|H\d)$/.test(t)) o.push("font-weight:normal");
    if (cs.fontStyle === "italic") o.push("font-style:italic");
    if (cs.textTransform && cs.textTransform !== "none") o.push("text-transform:" + cs.textTransform);
    if (cs.textDecorationLine && cs.textDecorationLine !== "none") o.push("text-decoration:" + cs.textDecorationLine);
    const inline = cs.display === "inline";
    if (!inline) {
      const ta = cs.textAlign === "start" ? "left" : cs.textAlign === "end" ? "right" : cs.textAlign;
      o.push("text-align:" + (ta === "justify" && el.closest("td,th") ? "left" : ta));
      if (!transp(cs.backgroundColor)) o.push("background:" + cs.backgroundColor);
      ["Top", "Right", "Bottom", "Left"].forEach(sd => { const w = parseFloat(cs["border" + sd + "Width"]); if (w > 0 && cs["border" + sd + "Style"] !== "none") o.push(`border-${sd.toLowerCase()}:${Math.max(0.5, PX2PT(w))}pt ${cs["border" + sd + "Style"]} ${cs["border" + sd + "Color"]}`); });
      const enT = !!el.closest("td,th"), cap = v => Math.min(PX2PT(v), 4);
      if (/^(TD|TH)$/.test(t)) o.push(`padding:${cap(cs.paddingTop)}pt ${cap(cs.paddingRight)}pt ${cap(cs.paddingBottom)}pt ${cap(cs.paddingLeft)}pt`);
      else if (/^H\d$/.test(t)) o.push(`padding:0 0 ${Math.min(PX2PT(cs.paddingBottom), 3)}pt ${Math.min(PX2PT(cs.paddingLeft), 6)}pt`);
      else o.push("padding:0");
      if (/^H2$/.test(t)) o.push("margin:14pt 0 5pt 0");
      else if (/^H\d$/.test(t)) o.push("margin:9pt 0 4pt 0");
      else if (enT && /^(P|UL|OL|LI|DIV)$/.test(t)) o.push(t === "UL" || t === "OL" ? "margin:0 0 0 12pt" : "margin:0 0 1pt 0");
      else if (/^(P|DIV|BLOCKQUOTE)$/.test(t)) o.push("margin:0 0 5pt 0");
      else if (/^(UL|OL)$/.test(t)) o.push("margin:0 0 5pt 18pt");
      else if (t === "LI") o.push("margin:0 0 2pt 0");
      if (/^(TD|TH)$/.test(t)) o.push("vertical-align:" + (cs.verticalAlign === "bottom" ? "bottom" : cs.verticalAlign === "top" ? "top" : "middle"));
      if (/^(P|LI|H\d|TD|TH|DIV)$/.test(t)) o.push("line-height:" + (enT ? "112%" : /^H/.test(t) ? "110%" : "120%"));

    } else if (!transp(cs.backgroundColor)) o.push("background:" + cs.backgroundColor);
    if (/^H[1-4]$/.test(t)) o.push("mso-outline-level:" + t[1], "page-break-after:avoid");
    return o.join(";");
  }
  function copiarEstilos(live) {
    const clone = live.cloneNode(true);
    const L = [live, ...live.querySelectorAll("*")], C = [clone, ...clone.querySelectorAll("*")];
    L.forEach((el, i) => {
      const c = C[i]; if (!c || el.closest(".doc-cover")) return;
      const cs = getComputedStyle(el);
      if (cs.display === "none") { c.setAttribute("data-quitar", ""); return; }
      if (el.tagName === "IMG") { const r = el.getBoundingClientRect(); c.setAttribute("width", Math.round(r.width)); c.setAttribute("height", Math.round(r.height)); return; }
      if (el.tagName === "TABLE") { c.setAttribute("width", "100%"); c.setAttribute("cellspacing", "0"); c.setAttribute("cellpadding", "0"); c.setAttribute("style", "border-collapse:collapse;width:100%;" + estiloDe(cs, el).replace(/(^|;)padding:[^;]*/g, "")); return; }
      if (/^(TBODY|THEAD|TR|BR|COL|COLGROUP)$/.test(el.tagName)) return;
      c.setAttribute("style", estiloDe(cs, el));
      if ((el.tagName === "TD" || el.tagName === "TH") && el.style.width) c.style.width = el.style.width;
    });
    clone.querySelectorAll("[data-quitar]").forEach(n => n.remove());
    // Párrafos vacíos: quedan como máximo uno seguido y ninguno al final de una celda o antes de un título.
    const vacio = n => n && n.nodeType === 1 && /^(P|DIV)$/.test(n.tagName) && !n.textContent.replace(/\u00a0/g, " ").trim() && !n.querySelector("img,table,hr");
    [...clone.querySelectorAll("p,div")].forEach(n => { if (!vacio(n)) return; const nx = n.nextElementSibling;
      if (!nx || vacio(nx) || /^H\d$/.test(nx.tagName) || n.parentElement.closest("td,th")) n.remove(); });
    clone.querySelectorAll("[contenteditable]").forEach(n => n.removeAttribute("contenteditable"));
    clone.querySelectorAll(".pt-g td.g-c.on").forEach(td => { td.innerHTML = "&nbsp;"; });
    return clone;
  }
  // Portada en el mismo diseño del editor (tablas en vez de flex, que Word no entiende).
  function portadaWord(live, M, logoLoc) {
    const cv = live && live.querySelector(".doc-cover");
    const g = (sel, def) => { const el = cv && cv.querySelector(sel); return el ? el.textContent.trim() : def; };
    const st = sel => { const el = cv && cv.querySelector(sel); if (!el) return ""; const cs = getComputedStyle(el); return `font-family:${familia(cs.fontFamily)};font-size:${PX2PT(cs.fontSize)}pt;color:${cs.color};${parseInt(cs.fontWeight, 10) >= 600 ? "font-weight:bold;" : ""}${cs.textTransform !== "none" ? "text-transform:" + cs.textTransform + ";" : ""}${parseFloat(cs.letterSpacing) ? "letter-spacing:" + PX2PT(cs.letterSpacing) + "pt;" : ""}`; };
    const unit = g(".doc-cover__unit", "Unidad de Buenas Prácticas Clínicas · UBPC"), hosp = g(".doc-cover__hosp", "Hospital de Urgencia Asistencia Pública");
    const prog = g(".doc-cover__prog", ""), kind = g(".doc-cover__kind", ""), tit = g(".doc-cover__title", M.titulo);
    const campos = cv ? [...cv.querySelectorAll(".doc-cover__f")].map(f => { const b = f.querySelector("b"); const l = b ? b.textContent.trim() : ""; return [l, f.textContent.replace(l, "").trim()]; })
      : [["Código", M.codigo || "—"], ["Versión", "v" + M.version], ["Fecha", fechaCL(M.fecha)], ["Elaborado por", M.responsable || "—"]];
    const fb = st(".doc-cover__f b") || "font-size:7pt;color:#7a8aa0;font-weight:bold;text-transform:uppercase;", fv = "font-family:Calibri,Arial,sans-serif;font-size:9pt;font-weight:bold;color:#17263d";
    // Logo en su propio párrafo centrado y EN LÍNEA con el texto (sin estilos de posición:
    // Word lo convertía en imagen flotante y la portada se desordenaba al editarla).
    return `${logoLoc ? `<p align="center" style="margin:18pt 0 4pt;text-align:center"><img src="${logoLoc}" width="56" height="56" alt="HUAP"></p>` : ""}<p align="center" style="margin:0;text-align:center;line-height:115%"><span style="${st(".doc-cover__unit").replace(/font-family:[^;]*;/, "") || "font-size:12pt;font-weight:bold;color:#0d5044;"}font-family:Calibri,Arial,sans-serif">${esc(unit)}</span></p>
      ${prog ? `<p align="center" style="margin:0;text-align:center;font-family:Calibri,Arial,sans-serif;${st(".doc-cover__prog").replace(/font-family:[^;]*;/, "")}">${esc(prog)}</p>` : ""}<p align="center" style="margin:0;text-align:center;font-family:Calibri,Arial,sans-serif;${st(".doc-cover__hosp").replace(/font-family:[^;]*;/, "") || "font-size:9pt;color:#5a6b84;"}">${esc(hosp)}</p>
      <p style="margin:0 0 140pt;font-size:2pt">&nbsp;</p><p style="margin:0 0 8pt;text-align:center;${st(".doc-cover__kind") || "font-size:8.5pt;font-weight:bold;color:#5b34b0;letter-spacing:1.5pt;text-transform:uppercase;"}">${esc(kind)}</p>
      <p style="margin:0;text-align:center;line-height:120%;${st(".doc-cover__title") || "font-family:Georgia,serif;font-size:24pt;color:#17263d;"}">${esc(tit)}</p>
<p align="center" style="margin:10pt 0 0;text-align:center;font-size:11pt;line-height:100%"><span style="color:#12b5a5">━━━</span><span style="color:#7a5cd0">━━━</span></p>
      <p style="margin:0 0 150pt;font-size:2pt">&nbsp;</p><table cellspacing="0" cellpadding="0" align="center" width="${campos.length * 118}" style="border-collapse:collapse;margin:0 auto;border:1px solid #dfe7f0;width:${campos.length * 88}pt">
        <tr>${campos.map((c, i) => `<td width="118" style="width:88pt;border-top:1px solid #dfe7f0;border-bottom:1px solid #dfe7f0;border-left:${i ? "1px solid #eaf0f6" : "1px solid #dfe7f0"};border-right:${i < campos.length - 1 ? "none" : "1px solid #dfe7f0"};padding:6pt 10pt;text-align:center;vertical-align:top"><p style="margin:0 0 2pt;font-family:Calibri,Arial,sans-serif;${fb}">${esc(c[0])}</p><p style="margin:0;${fv}">${esc(c[1] || "—")}</p></td>`).join("")}</tr></table>`;
  }
  function exportWord(tituloDoc, bodyHTML, rec, me) {
    return conEspera("doc-word", "Generando Word…", async () => {
      const eng = E(); await eng.cargarLogo();
      const M = meta(tituloDoc, rec, me);
      // Origen: el editor en pantalla (si no está abierto, se arma uno oculto con los mismos estilos).
      let live = document.getElementById("doc-body"), tmp = null;
      if (!live || live.innerHTML !== bodyHTML) {
        estiloEditor();
        tmp = document.createElement("div"); tmp.className = "doc-page"; tmp.style.cssText = "position:fixed;left:-14000px;top:0;width:794px";
        tmp.innerHTML = `<div class="doc-page__body">${bodyHTML}</div>`; document.body.appendChild(tmp); live = tmp.firstElementChild;
      }
      try {
        refreshGantt(live);
        const imgs = []; const addImg = (data, mime) => { const n = imgs.length + 1; const loc = `file:///C:/ubpc/plan_files/image${String(n).padStart(3, "0")}.${/png/.test(mime) ? "png" : "jpg"}`; imgs.push({ loc, mime, b64: data.split(",")[1] }); return loc; };
        const logo = eng.logo && eng.logo(); const logoLoc = logo ? addImg(logo, "image/png") : "";
        const hasCover = !!live.querySelector(".doc-cover");
        const cover = hasCover ? portadaWord(live, M, logoLoc) : "";
        const body = copiarEstilos(live);
        body.querySelectorAll(".doc-cover").forEach(n => n.remove());
        // Imágenes incrustadas en el texto
        body.querySelectorAll("img").forEach(im => { const s = im.getAttribute("src") || ""; if (/^data:image\//.test(s)) im.setAttribute("src", addImg(s, s.slice(5, s.indexOf(";")))); else if (/huap-logo/.test(s) && logo) im.setAttribute("src", logoLoc); });
        const BR = `<br clear=all style="page-break-before:always">`, SEC = `<br clear=all style="mso-special-character:line-break;page-break-before:always;mso-break-type:section-break">`;
        body.querySelectorAll(".doc-pagebreak").forEach(n => { const x = document.createElement("span"); x.innerHTML = BR; n.replaceWith(x); });
        const idxItems = []; capitulos(bodyHTML).forEach(c => { const d = document.createElement("div"); d.innerHTML = c.html; d.querySelectorAll("[data-toc]").forEach(el => idxItems.push({ id: el.dataset.tocId, t: el.dataset.tocT, lvl: el.dataset.toc })); });
        // Marcadores en cada título para que el índice apunte a su página real.
        const heads = [...body.querySelectorAll("h2,h3")];
        if (heads.length === idxItems.length) heads.forEach((h, i) => { h.insertAdjacentHTML("afterbegin", `<a name="_Toc_${idxItems[i].id.replace(/[^\w]/g, "_")}"><span style='mso-bookmark:_Toc_${idxItems[i].id.replace(/[^\w]/g, "_")}'></span></a>`); idxItems[i].bm = "_Toc_" + idxItems[i].id.replace(/[^\w]/g, "_"); });
        // Capítulos (por título de nivel 2) agrupados por orientación de página
        const caps = []; let cur = null;
        [...body.childNodes].forEach(n => {
          if (n.nodeType === 1 && n.tagName === "H2") { cur = { land: n.dataset.orient === "land" || /plan de trabajo por pilares|plan anual de capacitaci|cronograma/i.test(n.textContent), html: "" }; caps.push(cur); }
          else if (!cur) { if (!(n.nodeType === 1 ? n.textContent.trim() || n.querySelector("img,table") : (n.textContent || "").trim())) return; cur = { land: false, html: "" }; caps.push(cur); }
          cur.html += n.nodeType === 1 ? n.outerHTML : esc(n.textContent);
        });
        // Índice (mismo estilo del documento; páginas desde la última vista previa)
        const h2cs = live.querySelector("h2") ? getComputedStyle(live.querySelector("h2")) : null;
        const idxH = `font-family:Calibri,Arial,sans-serif;font-size:${h2cs ? PX2PT(h2cs.fontSize) + 2 : 15}pt;color:${h2cs ? h2cs.color : "#0f8f83"};font-weight:bold;margin:0 0 8pt;border-bottom:1px solid #cfe7e3;padding-bottom:3pt`;
        const FLD = (code, val) => `<!--[if supportFields]><span style='mso-element:field-begin'></span>${code}<span style='mso-element:field-separator'></span><![endif]-->${val}<!--[if supportFields]><span style='mso-element:field-end'></span><![endif]-->`;
        if (idxItems.length && !Object.keys(_pag || {}).length) { try { _pag = (await generarPDF(tituloDoc, bodyHTML, rec, me)).pag || {}; } catch (e) {} }
        const W0 = "border-top:.5pt solid #ffffff;border-left:.5pt solid #ffffff;border-right:.5pt solid #ffffff;border-bottom:.75pt dotted #b9c7d4";
        const idx = idxItems.length ? `<p style="${idxH}">Índice</p><table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%">${idxItems.map(t => { const pg = (_pag && _pag[t.id]) || ""; const l2 = t.lvl === "2";
          return `<tr><td style="${W0};padding:${l2 ? "2pt 2pt 2pt 14pt" : "6pt 2pt 2pt 2pt"};text-align:left;font-family:Calibri,Arial,sans-serif;font-size:${l2 ? 10 : 11}pt;color:${l2 ? "#40536f" : "#17263d"};${l2 ? "" : "font-weight:bold"}">${esc(t.t)}</td><td width="60" style="${W0};width:45pt;white-space:nowrap;padding:${l2 ? "2pt" : "6pt 2pt 2pt"};text-align:right;vertical-align:bottom;font-family:Calibri,Arial,sans-serif;font-size:${l2 ? 10 : 11}pt;color:#0f8f83;font-weight:bold">${t.bm ? FLD(" PAGEREF " + t.bm + " \\h ", pg) : pg}</td></tr>`; }).join("")}</table>` : "";
        const TR = []; caps.forEach(c => { const l = TR[TR.length - 1]; if (l && l.land === c.land) l.caps.push(c); else TR.push({ land: c.land, caps: [c] }); });
        let secs = [], css = "";
        const pre = [cover, idx].filter(Boolean).join(BR);
        if (!TR.length || TR[0].land) TR.unshift({ land: false, caps: [] });
        TR.forEach((t, i) => {
          const inner = t.caps.map((c, j) => (j && t.land ? BR : "") + c.html).join("");
          css += pageCSS(i + 1, t.land);
          secs.push(`<div class="Section${i + 1}">${i === 0 ? HF(M) + pre + (pre && inner ? BR : "") : ""}${inner}</div>`);
        });
        const html = `<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<title>${esc(M.titulo)}</title>
          <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>${WORD_CSS_ED}${css}</style></head><body>${secs.join(SEC)}</body></html>`;
        const B = "----=_NextPart_UBPC_PAT";
        const b64 = s => { const bytes = new TextEncoder().encode(s); let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin).replace(/.{76}/g, "$&\r\n"); };
        let mht = `MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="${B}"; type="text/html"\r\n\r\n--${B}\r\nContent-Location: file:///C:/ubpc/plan.htm\r\nContent-Transfer-Encoding: base64\r\nContent-Type: text/html; charset="utf-8"\r\n\r\n${b64(html)}\r\n`;
        imgs.forEach(im => { mht += `\r\n--${B}\r\nContent-Location: ${im.loc}\r\nContent-Transfer-Encoding: base64\r\nContent-Type: ${im.mime}\r\n\r\n${im.b64.replace(/.{76}/g, "$&\r\n")}\r\n`; });
        mht += `\r\n--${B}--\r\n`;
        const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([mht], { type: "application/msword" }));
        a.download = M.titulo.replace(/[^\wÁÉÍÓÚáéíóúÑñ .-]+/g, " ").replace(/\s+/g, " ").trim() + " v" + M.version + ".doc";
        document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        ui().toast("Word descargado (mismo formato del editor)", "ok");
      } finally { if (tmp) tmp.remove(); }
    });
  }
  const WORD_CSS_ED = `body{font-family:Calibri,'Segoe UI',Arial,sans-serif;font-size:10.5pt;color:#22303a}
    table{border-collapse:collapse}p.MsoHeader,p.MsoFooter{font-family:Calibri,Arial,sans-serif;font-size:9pt;color:#5a6b84;margin:0}
    table#hdrftr{margin:0 0 0 900in;width:1px;height:1px;overflow:hidden}`;
  const PGF = c => `<!--[if supportFields]><span style='mso-element:field-begin'></span> ${c} <span style='mso-element:field-separator'></span><![endif]-->1<!--[if supportFields]><span style='mso-element:field-end'></span><![endif]-->`;
  function HF(M) {
    return `<table id="hdrftr" border="0" cellspacing="0" cellpadding="0"><tr><td>
      <div style="mso-element:header" id="h1"><p class="MsoHeader" style="border-bottom:1px solid #0f8f83;padding-bottom:2pt"><b style="color:#0d5044">Plan Anual de Trabajo UBPC ${esc(M.y)}</b> — Unidad de Buenas Prácticas Clínicas · Subdirección de Gestión del Cuidado · HUAP</p></div>
      <div style="mso-element:footer" id="f1"><p class="MsoFooter" style="border-top:1px solid #cfe7e3;padding-top:2pt;tab-stops:right 495pt">${esc([M.codigo, "v" + M.version, M.estado].filter(Boolean).join(" · "))}<span style="mso-tab-count:1"></span> Página ${PGF("PAGE")} de ${PGF("NUMPAGES")}</p></div>
      </td></tr></table>`;
  }

  U.planTrabajo = { build, titulo, planYear, mesesDe, ganttHTML, refreshGantt, estiloEditor, capitulos, generarPDF, exportPDF, exportWord };
})();
