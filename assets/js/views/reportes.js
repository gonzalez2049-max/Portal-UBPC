/* ============================================================
   REPORTES INSTITUCIONALES — imprimibles y exportables (PDF/Word/Excel)
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui, CS = () => U.coordStats;
  const esc = s => ui().esc(s);
  const r1 = n => Math.round(n * 10) / 10;
  const LOGO = "data:image/png;base64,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";

  /* ---------- Bloques comunes de marca ---------- */
  // Maquetación con TABLAS (no flex): se ve igual en pantalla, PDF e impresión,
  // y también en la exportación a Word (Word no soporta flexbox).
  // Encabezado institucional ordenado: identidad · título · ficha de datos (período, emisión, responsable)
  function hdrHTML(titulo, periodo, filtros) {
    const me = U.auth.current();
    const cel = (l, v) => `<td style="border:1px solid #d7e3ec;padding:5pt 8pt;vertical-align:top;background:#fff;text-align:left"><div style="font-size:8pt;letter-spacing:.06em;text-transform:uppercase;color:#6b7a90;font-weight:700">${l}</div><div style="font-size:10.5pt;color:#17263d;font-weight:600;margin-top:1pt">${v}</div></td>`;
    // Separa el período (fechas) del alcance (unidad, institucional…) para que cada dato vaya en su casilla
    const parts = String(periodo || "").split("·").map(x => x.trim()).filter(x => x && x !== "—");
    const perP = parts.filter(x => /\d{4}|según sección/i.test(x)), alc = parts.filter(x => !/\d{4}|según sección/i.test(x));
    filtros = [alc.join(" · "), filtros || ""].filter(Boolean).join(" · ");
    periodo = perP.join(" · ") || "Sin registros en el período";
    const datos = [["Período", esc(periodo)], ["Fecha de emisión", ui().fechaCL(new Date())], ["Responsable", esc(me ? me.nombre : "—")]].concat(filtros ? [["Alcance", esc(filtros)]] : []);
    return `<div class="rep-hd2" style="margin:.2rem 0 1rem">
      <table style="width:100%;border-collapse:collapse;border:0"><tbody><tr>
        <td style="width:62px;border:0;padding:0 10pt 0 0;vertical-align:middle"><img src="${LOGO}" alt="HUAP" width="54" height="54" style="display:block"></td>
        <td style="border:0;padding:0;vertical-align:middle;text-align:left"><div style="font-size:11.5pt;font-weight:700;color:#0d5044">Unidad de Buenas Prácticas Clínicas · UBPC</div>
          <div style="font-size:9.5pt;color:#5b6b7c">Hospital de Urgencia Asistencia Pública · Subdirección de Gestión del Cuidado</div></td>
      </tr></tbody></table>
      <div style="height:2px;background:#0f8f83;margin:8pt 0 9pt"></div>
      <div class="rep-hd2__t" style="text-align:left;font-family:Georgia,'Times New Roman',serif;font-size:16pt;font-weight:700;color:#0d5044;line-height:1.25;margin:0 0 8pt">${esc(titulo)}</div>
      <table style="width:100%;border-collapse:collapse;table-layout:fixed"><tbody><tr>${datos.map(([l, v]) => cel(l, v)).join("")}</tr></tbody></table>
    </div>`;
  }
  function firmaHTML() {
    const me = U.auth.current();
    return `<table class="rep-firma"><tbody><tr>
      <td class="rep-firma__spacer"></td>
      <td class="rep-firma__box">
        <div class="rep-firma__line">${esc(me ? me.nombre : "")}</div>
        <div class="muted">${esc(me ? me.cargo : "Coordinador/a UBPC")} · UBPC</div>
      </td></tr></tbody></table>`;
  }
  function kpiRow(items) {
    const w = items.length ? Math.floor(100 / items.length) : 100;
    return `<table class="rep-kpis"><tbody><tr>${items.map(i => `<td class="rep-kpi" style="width:${w}%">
      <div class="rep-kpi__v">${i.v}</div><div class="rep-kpi__l">${esc(i.l)}</div></td>`).join("")}</tr></tbody></table>`;
  }
  // Alineación por columna: por defecto todo CENTRADO (números y datos cortos
  // quedan alineados bajo el título). Para columnas de texto largo se pasa "j"
  // (justificado) o "l" (izquierda) en el arreglo `aligns`.
  function table(headers, rows, aligns) {
    if (!rows.length) return `<p class="muted">Sin datos para el período.</p>`;
    const al = i => { const a = aligns && aligns[i]; return a === "l" ? "left" : a === "j" ? "justify" : "center"; };
    return `<table class="rep-tbl"><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td style="text-align:${al(i)}">${c == null ? "" : c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  function pctFmt(v) { return v == null ? "—" : v + "%"; }

  // CSS embebido para la exportación a Word: replica el aspecto del PDF usando
  // sólo propiedades que Word entiende (nada de flex ni variables CSS).
  const REP_WORD_CSS = `<style>
    .reporte{font-family:'Segoe UI',Arial,sans-serif;color:#17263d;font-size:11pt}
    .reporte p,.reporte li{text-align:justify}
    .reporte td p,.reporte th p{text-align:left}
    .rep-franja{height:6px;background:#0f8f83;margin-bottom:10pt}
    .reporte h3{font-family:'Georgia',serif;color:#0d5044;font-size:13pt;text-align:center;margin:12pt 0 3pt}
    .rep-hd{width:100%;border-collapse:collapse;border-bottom:2px solid #dbe6f2;margin:0 0 10pt}
    .rep-hd td{border:none;vertical-align:middle;padding:0 0 8pt}
    .rep-brand-t{border-collapse:collapse} .rep-brand-t td{border:none;padding:0;vertical-align:middle}
    .rep-logo-cell{width:60px} .rep-brand-txt{padding-left:8pt}
    .rep-logo{width:48px;height:48px;border-radius:10px;background:#12b5a5}
    .rep-logo img{width:48px;height:48px}
    .rep-hd__title{font-family:'Georgia',serif;font-size:14pt;font-weight:700;color:#0d5044}
    .rep-hd__meta{text-align:right;font-size:10pt;color:#40536f}
    .muted{color:#5a6b84}
    .rep-kpis{width:100%;border-collapse:collapse;margin:8pt 0}
    .rep-kpi{border:1px solid #cdd9e5;border-left:3px solid #12b5a5;padding:5pt 7pt;vertical-align:top}
    .rep-kpi__v{font-family:'Georgia',serif;font-size:15pt;font-weight:700;color:#153833}
    .rep-kpi__l{font-size:8.5pt;color:#5a6b84}
    .rep-tbl{border-collapse:collapse;width:100%;font-size:10pt;margin:4pt 0 8pt}
    .rep-tbl th{background:#0f8f83;color:#fff;text-align:center;padding:5pt 6pt;border:1px solid #0f8f83}
    .rep-tbl td{padding:4pt 6pt;border:1px solid #d7e0ea;text-align:center;vertical-align:middle}
    .rep-firma{width:100%;border-collapse:collapse;margin-top:20pt}
    .rep-firma td{border:none} .rep-firma__box{width:260px;text-align:center}
    .rep-firma__line{border-top:1px solid #17263d;padding-top:3pt;font-weight:600}
    .rep-concl{border:1px solid #cdd9e5;padding:7pt 9pt;font-size:10.5pt;min-height:50pt}
    .rcg-h{text-align:left;border-bottom:2px solid #dbe6f2;padding-bottom:2pt}
    .rcg-kpis{width:100%;border-collapse:separate;border-spacing:6pt 0;margin:4pt 0 8pt}
    .rcg-kpi{border:1px solid #cdd9e5;border-top:4px solid #0f8f83;padding:6pt;text-align:center;vertical-align:top;width:25%}
    .rcg-kpi__v{font-family:'Georgia',serif;font-size:18pt;font-weight:700}
    .rcg-kpi__l{font-size:9.5pt;font-weight:700} .rcg-kpi__d{font-size:8.5pt}
    .rcg-blk{width:100%;border-collapse:collapse;margin:0 0 8pt;font-size:10pt}
    .rcg-blk th{color:#fff;text-align:left;padding:4pt 7pt;font-size:11pt}
    .rcg-blk td{border-bottom:1px solid #e3e9ef;padding:3pt 6pt;vertical-align:middle}
    .rcg-sub td{font-size:8pt;color:#5a6b84;text-transform:uppercase;background:#f4f7fa}
    .rcg-ind{width:46%} .rcg-val{width:16%;text-align:center;font-size:12pt;font-weight:700} .rcg-cmp{width:20%;text-align:center} .rcg-spk{width:18%;text-align:center}
    .rcg-src{font-size:8pt;color:#6b7a90;font-weight:400}
    .rcg-sin{font-size:9pt;font-style:italic;color:#8a97a8;font-weight:600}
    .rcg-d{font-size:8.5pt;font-weight:700} .rcg-d--up{color:#2f8a3e} .rcg-d--down{color:#c62f3b} .rcg-d--eq{color:#5a6b84}
    .rcg-anc{border:1px solid #dbe6f2;border-top:3px solid #0f8f83;margin:0 0 6pt;padding:0}
    .rcg-anc__h{font-weight:700;color:#0d5044;font-size:10.5pt;background:#f4f8fb;padding:3pt 7pt} .rcg-anc__n{display:none}
    .rcg-anc--avances{border-top-color:#2f8a3e} .rcg-anc--brechas{border-top-color:#c9762b} .rcg-anc--acciones{border-top-color:#176ac0} .rcg-anc--prioridades{border-top-color:#7a5cd0}
    .rcg-anc .rep-concl{border:none;min-height:0}
    .rcg-nota{font-size:8pt;color:#6b7a90;margin-top:6pt}
    .rcg-two{width:100%;border-collapse:separate;border-spacing:6pt 0} .rcg-two>tbody>tr>td{width:50%;vertical-align:top}
    .sdg-h2{background:#0f8f83;color:#fff;padding:4pt 8pt;font-size:13pt;text-align:left;margin:14pt 0 4pt} .sdg-h2 span{margin-right:6pt}
    .sdg-h2--c{background:#176ac0} .sdg-h3{color:#0d5044;font-size:11.5pt} .sdg-h4{color:#40536f;font-size:10.5pt;text-align:left;margin:8pt 0 3pt}
    .sdg-idx{background:#f4f8fb;border:1px solid #dbe6f2;padding:4pt 8pt 4pt 22pt;font-size:10pt}
    .rico-grid{width:100%;border-collapse:separate;border-spacing:0} .rico-box{border:1px solid #dbe6f2;padding:6pt 8pt;vertical-align:top}
    .rico-dec{width:32%;border:1px solid #dbe6f2;border-top:4px solid #c62f3b;padding:6pt;text-align:center;vertical-align:top}
    .rico-bars{width:100%;border-collapse:collapse} .rico-l{width:55pt;font-weight:700;font-size:9.5pt;color:#40536f;padding:3pt 0}
    .rico-bar{width:100%;border-collapse:collapse} .rico-bar td{height:18pt;padding:0}
    .rico-b{color:#fff;font-weight:700;font-size:9.5pt;padding:0 5pt} .rico-b--ov{background:#c62f3b;text-align:center}
    .rico-res{font-size:12pt;font-weight:700;margin-top:5pt} .rico-res span{font-size:9pt;color:#5a6b84}
    .rico-jor{font-size:9pt;color:#5a6b84;margin-top:4pt}
    .rico-q{font-size:9pt;font-weight:700;color:#40536f} .rico-a{font-family:'Georgia',serif;font-size:22pt;font-weight:700}
    .rico-s{font-size:8.5pt;color:#5a6b84} .rico-it{font-size:9pt;text-align:left;border-top:1px solid #eef2f5;padding:2pt 0}
    .rev-bar{width:100%;height:8pt;background:#eef2f5} .rev-bar span{display:block;height:8pt}
    .rico-ul{margin:2pt 0 4pt 14pt;padding:0;font-size:10pt} .rico-ul li{margin:2pt 0}
    .rcg-ana__b{min-height:0;height:auto;line-height:1.35} .rcg-ana__b ul,.rcg-ana__b ol{margin:2pt 0 2pt 14pt;padding:0} .rcg-ana__b li{margin:1pt 0}
  </style>`;
  // Convierte las variables CSS (chips y colores de estado) a colores concretos,
  // porque Word no soporta var() ni custom properties.
  function wordify(html) {
    return html
      .replace(/<span class="tag tag--guia" style="--chip-c:([^";]+)"([^>]*)>/g,
        '<span style="background:$1;color:#fff;padding:1pt 5pt;border-radius:6pt;font-weight:600;font-size:9pt"$2>')
      .replace(/<span class="tag tag--unidad" style="--chip-c:([^";]+)"([^>]*)>/g,
        '<span style="background:#f3f6fa;color:#2d3f57;border:1px dashed $1;padding:1pt 5pt;border-radius:6pt;font-size:9pt"$2>')
      .replace(/var\(--verde\)/g, "#37a04a").replace(/var\(--naranjo\)/g, "#e0912f")
      .replace(/var\(--danger\)/g, "#e0526f").replace(/var\(--neutral\)/g, "#5f7d76")
      .replace(/var\(--text-2\)/g, "#40536f").replace(/var\(--text-muted\)/g, "#5a6b84");
  }

  /* ---------- Generadores de reporte ---------- */
  function repInformeSDGC() {
    const u = ui();
    // Resumen ejecutivo
    const evals = S().all("evaluacionesRNAO");
    const rnao = U.calc.rnao.resultado({}).pct; // motor único: última evaluación de cada guía·unidad
    const NT = U.ntUtil || {};
    const inst = NT.institNT ? NT.institNT() : { pct: null };
    const IC = U.indicadoresCalc || {};
    const inds = S().all("indicadores");
    const enMeta = inds.filter(i => (IC.semaforo ? IC.semaforo(i) : "sd") === "verde").length;
    const cap = S().all("actividades").reduce((n, a) => n + (parseInt(a.personasCapacitadas) || 0), 0);
    const evid = S().all("edicionesEVI").reduce((n, e) => n + ((e.evidencias || []).length), 0) + S().all("edicionesEVIClinico").length;
    const docsVig = S().all("documentos").filter(d => /vigente/i.test(d.estado || "")).length;
    // Intervenciones
    const planesInt = S().all("planesIntervencion");
    const planesNT = S().all("planesNT234");
    const accRNAO = S().all("accionesRNAO").filter(a => a.estado !== "Completado");
    const apoyo = S().all("apoyoMejora");
    const apoyoActivo = apoyo.filter(a => !/finaliz|cerr/i.test(a.estado || "")).length;
    const sols = S().all("solicitudes");
    const totalInterv = planesInt.length + planesNT.length + accRNAO.length + apoyoActivo;
    const avPlanInt = p => {
      if (p.estadoCierre === "Cerrado") return 100;
      const ac = (p.acciones || []).filter(x => (x.accion || "").trim());
      if (!ac.length) return null;
      const done = ac.filter(x => /complet/i.test(x.estado || "")).length;
      const curso = ac.filter(x => /curso/i.test(x.estado || "")).length;
      return Math.round((done + curso * 0.5) / ac.length * 100);
    };
    const planIntRows = planesInt.map(p => {
      const av = avPlanInt(p);
      const rec = (p.recomendacion && String(p.recomendacion).trim()) || p.indicador || p.brecha || p.objetivo || "—";
      return [
        (U.data.unidadChip ? U.data.unidadChip(p.unidad) : esc(p.unidad || "")),
        (U.data.guiaChip ? U.data.guiaChip(p.guia) : esc(p.guia || "")),
        esc(rec),
        (av == null ? "—" : av + "%"),
        esc(p.estadoCierre || "Abierto"), esc(p.coordinador || "—")];
    });

    // Estructura ordenada por pilar: 1 · 1.1 · subtítulos. Los reportes de cada programa se reutilizan,
    // pero sin textos de ayuda, notas metodológicas ni la sección de códigos internos.
    const limpiar = (html, num) => {
      const d = document.createElement("div"); d.innerHTML = html;
      d.querySelectorAll(".no-print, .rcg-nota, [data-concl]").forEach(n => n.remove());
      [...d.querySelectorAll("h3")].forEach(h => {
        if (!/c[óo]digos internos/i.test(h.textContent)) return;
        let n = h.nextElementSibling; while (n && !/^H[23]$/.test(n.tagName)) { const x = n.nextElementSibling; n.remove(); n = x; } h.remove();
      });
      // Textos explicativos (no los estados como «Sin datos…» o «Todos los…»)
      d.querySelectorAll("p.muted").forEach(n => { if (!/^\s*(sin |todos |todas |no hay)/i.test(n.textContent)) n.remove(); });
      // Subsecciones sin datos: se agrupan en una sola línea en vez de repetir «Sin datos» en cada una.
      let vacias = 0;
      [...d.querySelectorAll("h3")].forEach(h => {
        const sig = []; let n = h.nextElementSibling; while (n && !/^H[23]$/.test(n.tagName)) { sig.push(n); n = n.nextElementSibling; }
        if (sig.length && sig.every(x => x.matches("p.muted") && /^\s*sin (datos|informaci)/i.test(x.textContent))) { sig.forEach(x => x.remove()); h.remove(); vacias++; }
      });
      if (vacias && !d.textContent.trim()) d.innerHTML = '<p class="muted">Sin datos para el período.</p>';
      let k = 0;
      d.querySelectorAll("h3").forEach(h => {
        const t = h.textContent.replace(/^\s*\d+(\.\d+)*\.?\s*/, "").trim();
        const nh = document.createElement(num ? "h3" : "h4");
        nh.className = num ? "rcg-h sdg-h3" : "sdg-h4"; nh.textContent = num ? `${num}.${++k} ${t}` : t; h.replaceWith(nh);
      });
      return d.innerHTML;
    };
    const prest = (n, title) => `<h2 class="sdg-h2 sdg-h2--${n}"><span>${n}</span>${esc(title)}</h2>`;
    let sub = 0, pil = 0;
    const pilar = title => { sub = 0; return prest(++pil, title); };
    const progR = (name, html) => `<h3 class="rcg-h sdg-h3">${pil}.${++sub} ${esc(name)}</h3>` + (html || '<p class="muted">Sin datos para el período.</p>');
    const prog = (name, html) => `<h3 class="rcg-h sdg-h3">${pil}.${++sub} ${esc(name)}</h3>` + limpiar(html, null);
    // Resumen de un programa: sus indicadores principales y solo las secciones que se indican
    // (las que muestran resultados clave o lo que requiere acción). El detalle queda en el reporte del módulo.
    const resumen = (html, secciones, maxFilas) => {
      const d = document.createElement("div"); d.innerHTML = html; const out = [];
      const kp = [...d.children].find(e => e.matches("table.rep-kpis, table.rcg-kpis")); if (kp) out.push(kp.outerHTML);
      [...d.querySelectorAll("h3")].forEach(h => {
        const t = h.textContent.replace(/^\s*\d+(\.\d+)*\.?\s*/, "").trim();
        if (!secciones.some(rx => rx.test(t))) return;
        const sig = []; let n = h.nextElementSibling; while (n && !/^H[23]$/.test(n.tagName)) { sig.push(n); n = n.nextElementSibling; }
        const cont = sig.filter(x => !x.matches(".no-print, .rcg-nota, [data-concl]") && !(x.matches("p.muted") && !/^\s*(todos |todas |no hay)/i.test(x.textContent)));
        if (!cont.length) return;
        cont.forEach(x => x.querySelectorAll && x.querySelectorAll("table").forEach(tb => {
          const filas = [...tb.querySelectorAll("tbody > tr")]; const max = maxFilas || 8;
          if (filas.length > max) { filas.slice(max).forEach(r => r.remove()); const tr = document.createElement("tr"); const ncol = (filas[0].children || []).length || 1;
            tr.innerHTML = `<td colspan="${ncol}" class="sdg-mas">y ${filas.length - max} más · detalle en el reporte del módulo</td>`; tb.querySelector("tbody").appendChild(tr); }
        }));
        out.push(`<h4 class="sdg-h4">${esc(t)}</h4>` + cont.map(x => x.outerHTML).join(""));
      });
      return out.join("");
    };
    // Análisis del pilar (opcional): se imprime solo si tiene texto.
    const comentario = k => { const key = "informe.sdgc.pilar." + k; const t = S().getConfig(key, "");
      return `<div class="sdg-com"><div class="sdg-com__t">Análisis del pilar</div>${RICH_BAR}<div class="rep-concl sdg-com__b" contenteditable="true" data-rich data-concl="${key}" data-ph="Opcional: logros, brechas y próximos pasos de este pilar…">${richRender(t)}</div></div>`; };
    // Indicadores por programa: los de RNAO/BPSO van en su pilar; el resto, en mejora continua.
    const esRNAOind = i => /rnao|bpso/i.test((i.programa || "") + " " + (i.nombre || ""));
    const indRNAO = inds.filter(esRNAOind), indOtros = inds.filter(i => !esRNAOind(i));
    const PILARES = ["Apoyo y mejora continua en gestión del cuidado", "Gestión Documental", "Programa RNAO / BPSO", "Programa de fortalecimiento de Buenas Prácticas"];
    const concl = S().getConfig("informe.sdgc.conclusion", "");

    const body = `<p style="font-size:10.5pt;color:#334;margin:.2rem 0 .5rem">Informe de gestión de la <b>Unidad de Buenas Prácticas Clínicas (UBPC)</b> para la <b>Subdirección de Gestión del Cuidado (SDGC)</b>, organizado por pilar de la cartera de servicios.</p>`
      + kpiRow([
        { v: pctFmt(rnao), l: "Cumplimiento RNAO" },
        { v: pctFmt(inst.pct), l: "Cumplimiento NT 234" },
        { v: enMeta + "/" + inds.length, l: "Indicadores en meta" },
        { v: cap, l: "Personas capacitadas" }
      ]) + kpiRow([
        { v: evid, l: "Evidencias entregadas" },
        { v: docsVig, l: "Documentos vigentes" },
        { v: S().all("reuniones").length, l: "Reuniones" },
        { v: totalInterv, l: "Intervenciones" }
      ])

      + pilar(PILARES[0])
      + progR("Norma Técnica 234 · Prevención de LPP", resumen(repNT234().body, [/resumen por unidad/i, /planes de mejora/i]))
      + (S().all("rondasClinicas").length && U.rondas && U.rondas.api ? progR("Rondas Clínicas UBPC", (() => { const g = rondasAgregado(U.rondas.api.all());
          return kpiRow([{ v: g.n, l: "Rondas realizadas" }, { v: g.unidades.length, l: "Unidades intervenidas" }, { v: g.pAdec == null ? "—" : g.pAdec + "%", l: "Comprensión adecuada" }, { v: g.cs.length ? g.cerr + "/" + g.cs.length : "—", l: "Compromisos cumplidos" }])
            + table(["Buena práctica", "Rondas"], g.practicas.map(x => [esc(x.l), x.v]), ["l", "c"]); })()) : "")
      + (indOtros.length ? progR("Indicadores de cuidado (UBPC)", resumen(repIndicadores(i => !esRNAOind(i)).body, [/requieren acci/i])) : "")
      + progR("Intervenciones y gestión de apoyo", kpiRow([
        { v: accRNAO.length, l: "Acciones de mejora pendientes" },
        { v: apoyoActivo, l: "Procesos de apoyo activos" },
        { v: sols.length, l: "Solicitudes gestionadas" },
        { v: planesNT.length, l: "Planes de mejora NT 234" }
      ]))
      + progR("Reuniones institucionales", kpiRow([
        { v: S().all("reuniones").length, l: "Reuniones registradas" },
        { v: S().all("reuniones").reduce((a, r) => a + (Number(r.nParticipantes) || 0), 0), l: "Participaciones" },
        { v: S().all("reuniones").filter(r => r.respaldo || r.respaldoPapel === "Sí").length, l: "Con acta" }
      ]))
      + comentario("cuidado")

      + pilar(PILARES[1])
      + progR("Producción y estado documental", resumen(repDocumental().body, [/pendientes de v/i]))
      + comentario("documental")

      + pilar(PILARES[2])
      + progR("Implementación de Guías de Buenas Prácticas", resumen(repRNAO().body, [/cumplimiento por gu/i, /cumplimiento por unidad/i, /acciones de mejora/i]))
      + (S().all("redChampion").length ? progR("Red Champion HUAP", resumen(repChampion().body, [/estado de la red por unidad/i])) : "")
      + (indRNAO.length ? progR("Indicadores del programa RNAO / BPSO", resumen(repIndicadores(esRNAOind).body, [/requieren acci/i])) : "")
      + comentario("rnao")

      + pilar(PILARES[3])
      + progR("Capacitación y cobertura", resumen(repCapacitacion().body, [/por programa/i]))
      + progR("Evidencia entregada", resumen(repEvidencia().body, []))
      + comentario("fortalecimiento")

      + `<h2 class="sdg-h2 sdg-h2--c"><span>${pil + 1}</span>Conclusiones y solicitudes a la SDGC</h2>`
      + `<p class="muted no-print" style="margin:.1rem 0 .4rem;font-size:12px">Escribe aquí tus conclusiones y solicitudes. Se guarda sola y aparece en el PDF / Word.</p>`
      + `<div class="rep-concl" contenteditable="true" data-concl="informe.sdgc.conclusion">${concl ? esc(concl).replace(/\r?\n/g, "<br>") : ""}</div>`;

    return {
      titulo: "Informe de Gestión UBPC · SDGC", periodo: periodoActual(),
      filtros: "Dirigido a: Subdirección de Gestión del Cuidado",
      body: body,
      excel: {
        headers: ["Área", "Indicador", "Valor"],
        rows: [
          { "Área": "Programa RNAO", Indicador: "Cumplimiento institucional", Valor: pctFmt(rnao) },
          { "Área": "Norma Técnica 234", Indicador: "Cumplimiento institucional", Valor: pctFmt(inst.pct) },
          { "Área": "Indicadores UBPC", Indicador: "En meta", Valor: enMeta + "/" + inds.length },
          { "Área": "Fortalecimiento", Indicador: "Personas capacitadas", Valor: cap },
          { "Área": "Evidencia", Indicador: "Evidencias entregadas", Valor: evid },
          { "Área": "Gestión documental", Indicador: "Documentos vigentes", Valor: docsVig },
          { "Área": "Gestión institucional", Indicador: "Reuniones", Valor: S().all("reuniones").length },
          { "Área": "Intervenciones", Indicador: "Total gestionadas", Valor: totalInterv }
        ]
      }
    };
  }

  /* ---------- Reporte Consolidado de Gestión UBPC ----------
     Período seleccionable (mensual, trimestral, semestral, anual). Todo se
     calcula desde los módulos existentes, sin crear ni modificar registros.
     null = "Sin información" (no hay fuente o no hubo medición); 0 = cero real. */
  const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const PER_TIPOS = { mes: { n: 1, l: "Mensual" }, trim: { n: 3, l: "Trimestral" }, sem: { n: 6, l: "Semestral" }, anio: { n: 12, l: "Anual" } };
  const ymIdx = v => { const m = /^(\d{4})-(\d{2})/.exec(String(v || "")); return m ? Number(m[1]) * 12 + Number(m[2]) - 1 : null; };
  function perDe(tipo, start) { const n = PER_TIPOS[tipo].n; return { tipo, n, start, end: start + n }; }
  function perActual(tipo) { const d = new Date(); const n = PER_TIPOS[tipo].n; const i = d.getFullYear() * 12 + d.getMonth(); return perDe(tipo, i - (d.getMonth() % n)); }
  const perPrev = (p, k) => perDe(p.tipo, p.start - p.n * (k == null ? 1 : k));
  function perLabel(p) {
    const y = Math.floor(p.start / 12), m = p.start % 12;
    if (p.tipo === "mes") return MESES[m] + " " + y;
    if (p.tipo === "trim") return (m / 3 + 1) + "° trimestre " + y;
    if (p.tipo === "sem") return (m < 6 ? "1er" : "2°") + " semestre " + y;
    return "Año " + y;
  }
  const perCorto = p => { const y = Math.floor(p.start / 12), m = p.start % 12;
    return p.tipo === "mes" ? MESES[m].slice(0, 3) + " " + String(y).slice(2) : p.tipo === "trim" ? "T" + (m / 3 + 1) + " " + String(y).slice(2) : p.tipo === "sem" ? "S" + (m < 6 ? 1 : 2) + " " + String(y).slice(2) : String(y); };
  const perKey = p => p.tipo + "-" + p.start;
  const enPer = (v, p) => { const i = ymIdx(v); return i != null && i >= p.start && i < p.end; };
  const hastaFin = (v, p) => { const i = ymIdx(v); return i != null && i < p.end; };
  const fechaDe = r => r.fecha || r.periodo || r.fechaCreacion;

  // ---- Texto enriquecido (viñetas, negrita, saltos de línea) en el análisis ----
  // Solo se conservan etiquetas de formato básicas; todo lo demás queda como texto.
  const RICH_OK = { B: "b", STRONG: "b", I: "i", EM: "i", U: "u", UL: "ul", OL: "ol", LI: "li", BR: "br", DIV: "div", P: "div" };
  function richSanitize(html) {
    const t = document.createElement("template"); t.innerHTML = String(html || "");
    const walk = (node) => [...node.childNodes].map(n => {
      if (n.nodeType === 3) return esc(n.nodeValue);
      if (n.nodeType !== 1) return "";
      const tag = RICH_OK[n.tagName]; const inner = walk(n);
      // Negrita aplicada por estilo (p. ej. al pegar desde Word)
      const neg = n.style && /bold|[6-9]00/.test(n.style.fontWeight || "");
      if (!tag) return neg && inner ? `<b>${inner}</b>` : inner;
      if (tag === "br") return "<br>";
      return `<${tag}>${neg && tag !== "b" ? `<b>${inner}</b>` : inner}</${tag}>`;
    }).join("");
    let out = walk(t.content).replace(/<(b|i|u|div|li)><\/\1>/g, "");
    if (!out.replace(/<[^>]+>|&nbsp;|\s/g, "")) return "";
    return out;
  }
  const esRich = v => /<(b|i|u|ul|ol|li|br|div)>/i.test(String(v || ""));
  const richRender = v => !v ? "" : (esRich(v) ? richSanitize(v) : esc(v).replace(/\r?\n/g, "<br>"));
  const conclVal = ce => ce.hasAttribute("data-rich") ? richSanitize(ce.innerHTML) : ce.innerText.trim();
  const RICH_BAR = '<div class="rich-bar no-print"><button type="button" data-rc="bold" title="Negrita (Ctrl+B)"><b>B</b></button><button type="button" data-rc="insertUnorderedList" title="Viñetas">• Viñetas</button><button type="button" data-rc="insertOrderedList" title="Lista numerada">1. Numerada</button><span>Enter: nueva línea</span></div>';
  function bindRich(box) {
    box.querySelectorAll("[data-rich]").forEach(ce => {
      const bar = ce.previousElementSibling;
      if (bar && bar.classList.contains("rich-bar")) bar.querySelectorAll("[data-rc]").forEach(b => {
        b.addEventListener("mousedown", e => e.preventDefault());
        b.addEventListener("click", () => { ce.focus(); try { document.execCommand(b.dataset.rc, false, null); } catch (e) {} });
      });
      // Pegar desde Word/correo: se limpia el formato y se conservan viñetas y negritas
      ce.addEventListener("paste", e => {
        const cd = e.clipboardData; if (!cd) return;
        const h = cd.getData("text/html"), tx = cd.getData("text/plain");
        e.preventDefault();
        const clean = h ? richSanitize(h) : esc(tx).replace(/\r?\n/g, "<br>");
        try { document.execCommand("insertHTML", false, clean); } catch (er) {}
      });
    });
  }

  function consolidadoMetricas() {
    const all = c => S().all(c);
    // Conteo de registros con fecha en el período; null si el módulo no tiene ningún registro.
    const contar = (col, fecha, filtro) => p => { const l = all(col); if (!l.length) return null; return l.filter(r => (!filtro || filtro(r)) && enPer((fecha || fechaDe)(r), p)).length; };
    const realizada = r => /realiz|complet|ejecut|hecho|finaliz/i.test(r.estado || "");
    // Motor único (U.calc): meses del período → mismo cálculo que el reporte NT 234 y el Informe Anual
    const mesesDe = p => { const out = []; for (let i = p.start; i < p.end; i++) out.push(Math.floor(i / 12) + "-" + String(i % 12 + 1).padStart(2, "0")); return out; };
    const rnao = p => U.calc.rnao.resultado({ meses: mesesDe(p) }).pct;
    const nt = p => U.calc.nt.resultado({ meses: mesesDe(p) }).acumulado.pct;
    const capacitados = p => { const l = all("actividades"); if (!l.length) return null; return l.filter(a => enPer(a.fecha || a.fechaCreacion, p)).reduce((n, a) => n + (parseInt(a.personasCapacitadas) || 0), 0); };
    const reus = contar("reuniones");
    const planCerradoPIN = x => x.estadoCierre === "Cerrado";
    const planCerradoNT = x => /entreg|complet|cerr/i.test(x.estado || "");
    const planes = () => all("planesIntervencion").map(x => ({ x, cerr: planCerradoPIN(x), ini: x.fechaCreacion, fin: x.fechaCierre || x.fechaModificacion }))
      .concat(all("planesNT234").map(x => ({ x, cerr: planCerradoNT(x), ini: x.fechaSolicitud || x.fechaCreacion, fin: x.fechaEntrega || x.fechaModificacion })));
    const docs = () => all("documentos");
    const ver = d => parseFloat(String(d.version || "1").replace(",", ".")) || 1;
    const codigos = fam => p => { const l = all("codigosInternos").filter(c => c.familia === fam); if (!l.length) return null; return l.filter(c => enPer(c.fecha, p)).length; };
    const CH = U.rnaoChamp || {};
    const transf = () => CH.transferEventos ? CH.transferEventos() : [];
    const champs = all("redChampion");
    // Inicio de los registros del portal: un período que termina antes de esa
    // fecha no tiene información (no es 0), así no se compara contra "vacío".
    const COLS = ["evaluacionesRNAO","nt234","rondasClinicas","actividades","colaboraciones","apoyoMejora","planesIntervencion","planesNT234","documentos","entrenamientoBPSO","codigosInternos","redChampion"];
    let inicio = null;
    COLS.forEach(c => all(c).forEach(r => { [r.fechaCreacion, fechaDe(r), r.fechaSolicitud].forEach(v => { const i = ymIdx(v); if (i != null && (inicio == null || i < inicio)) inicio = i; }); }));
    transf().forEach(e => { const i = ymIdx(e.fecha); if (i != null && (inicio == null || i < inicio)) inicio = i; });
    const conInicio = f => p => (inicio == null || p.end <= inicio) ? null : f(p);
    const M = {
      destacados: [
        { k: "rnao", l: "Cumplimiento RNAO/BPSO", f: rnao, pct: true, c: "#0f8f83", src: "Última evaluación de cada guía·unidad del período" },
        { k: "nt", l: "Cumplimiento NT 234", f: nt, pct: true, c: "#176ac0", src: "Indicador Global (dos medidas ejecutadas), acumulado del período" },
        { k: "cap", l: "Funcionarios capacitados", f: capacitados, c: "#7a5cd0", src: "Capacitaciones del período" },
        { k: "col", l: "Reuniones realizadas", f: reus, c: "#e0912f", src: "Reuniones del período" }
      ],
      bloques: [
        { t: "Apoyo y mejora continua", ic: "🛠️", c: "#0f8f83", items: [
          { l: "Procesos intervenidos", f: contar("apoyoMejora"), src: "Apoyo y mejora · procesos" },
          { l: "Rondas clínicas realizadas", f: contar("rondasClinicas"), src: "Rondas Clínicas UBPC (NT 234 y BPSO)" },
          { l: "Unidades intervenidas en rondas", f: p => { const l = all("rondasClinicas"); if (!l.length) return null; return new Set(l.filter(r => enPer(r.fecha, p)).map(r => r.unidad).filter(Boolean)).size; }, src: "Rondas Clínicas UBPC" },
          { l: "Compromisos de rondas cumplidos", f: p => { const l = all("rondasClinicas"); if (!l.length) return null; return l.reduce((n, r) => n + (r.compromisos || []).filter(c => c.estado === "Cerrado" && enPer(c.cerradoEl || c.fechaSeg, p)).length, 0); }, src: "Compromisos cerrados en el período" },
          { l: "Planes de mejora activos", f: p => { const l = planes(); if (!l.length) return null; return l.filter(o => !o.cerr && hastaFin(o.ini, p)).length; }, snap: true, src: "Planes RNAO + NT 234 abiertos" },
          { l: "Planes de mejora finalizados", f: p => { const l = planes(); if (!l.length) return null; return l.filter(o => o.cerr && enPer(o.fin, p)).length; }, src: "Planes cerrados / entregados en el período" }
        ] },
        { t: "Gestión documental", ic: "🗂️", c: "#176ac0", items: [
          { l: "Documentos elaborados", f: p => { const l = docs(); if (!l.length) return null; return l.filter(d => ver(d) <= 1 && enPer(d.fecha || d.fechaCreacion, p)).length; }, src: "Documentos nuevos (versión 1)" },
          { l: "Documentos actualizados", f: p => { const l = docs(); if (!l.length) return null; return l.filter(d => ver(d) > 1 && enPer(d.fecha || d.fechaCreacion, p)).length; }, src: "Documentos con nueva versión" },
          { l: "Documentos en revisión", f: p => { const l = docs(); if (!l.length) return null; return l.filter(d => /revisi|enviado|borrador/i.test(d.estado || "") && hastaFin(d.fecha || d.fechaCreacion, p)).length; }, snap: true, src: "Estado actual: en revisión / enviado / borrador" },
          { l: "Documentos aprobados", f: p => { const l = docs(); if (!l.length) return null; return l.filter(d => /vigente|aprob/i.test(d.estado || "") && enPer(d.fecha || d.fechaCreacion, p)).length; }, src: "Vigentes / aprobados del período" }
        ] },
        { t: "Programa RNAO/BPSO", ic: "🧭", c: "#5b34b0", items: [
          { l: "Cumplimiento de buenas prácticas", f: rnao, pct: true, src: "Promedio de la última evaluación de cada guía·unidad del período" },
          { l: "Guías en implementación", f: p => { const g = all("guiasBPSO"); if (g.length) return g.filter(x => x.estado === "Activa").length;
              const e = all("evaluacionesRNAO"); if (!e.length) return null; return new Set(e.filter(x => hastaFin(fechaDe(x), p)).map(x => x.guia).filter(Boolean)).size; }, snap: true, src: "Guías BPSO activas" },
          { l: "Unidades implementadoras", f: p => { const e = all("evaluacionesRNAO").concat(all("planesIntervencion")); if (!e.length) return null; return new Set(e.filter(x => hastaFin(fechaDe(x), p)).map(x => x.unidad).filter(u => u && u !== "—")).size; }, snap: true, src: "Unidades con evaluación o plan RNAO" },
          { l: "Champions activos", f: () => champs.length ? champs.filter(c => c.estado === "Activo").length : null, snap: true, src: "Red de Champions (estado actual)" }
        ] },
        { t: "Fortalecimiento de buenas prácticas clínicas", ic: "🎓", c: "#7a5cd0", items: [
          { l: "Capacitaciones clínicas realizadas", f: contar("actividades", r => r.fecha || r.fechaCreacion, realizada), src: "Capacitaciones realizadas" },
          { l: "Funcionarios capacitados", f: capacitados, src: "Suma de personas capacitadas" },
          { l: "Entrenamientos clínicos en puesto de trabajo", f: contar("entrenamientoBPSO"), src: "Entrenamiento BPSO del referente" },
          { l: "Material educativo desarrollado", f: codigos("recursosEdu"), src: "Recursos educativos (UBPC-EDU)" },
          { l: "Actividades de transferencia del conocimiento", f: p => { const t = transf(); if (!t.length) return null; return t.filter(e => enPer(e.fecha, p)).length; },
            sub: p => { const m = transf().filter(e => enPer(e.fecha, p)).reduce((a, e) => a + e.minutos, 0); return m ? m.toLocaleString("es-CL") + " min" : ""; }, src: "Participaciones de Champions (entrega de turno, microcapacitación…)" }
        ] },
        { t: "Gestión transversal", ic: "🌐", c: "#e0912f", items: [
          { l: "Cumplimiento NT 234", f: nt, pct: true, src: "Indicador Global, acumulado del período" },
          { l: "Auditorías realizadas", f: p => { const a = all("nt234"), b = all("codigosInternos").filter(c => c.familia === "auditorias"); if (!a.length && !b.length) return null;
              return a.filter(m => enPer(m.periodo || m.fecha || m.fechaCreacion, p)).length + b.filter(c => enPer(c.fecha, p)).length; }, src: "Mediciones NT 234 + informes UBPC-AUD" },
          { l: "Reuniones realizadas", f: reus, src: "Reuniones del período" }
        ] }
      ]
    };
    M.destacados.forEach(d => { d.f = conInicio(d.f); });
    M.bloques.forEach(b => b.items.forEach(it => { it.f = conInicio(it.f); }));
    return M;
  }

  // Mini gráfico de evolución (barras SVG) de los últimos 6 períodos con dato.
  function sparkSVG(vals, color, pct) {
    const ok = vals.filter(v => v.v != null);
    if (ok.length < 2) return '<span class="muted" style="font-size:9pt">—</span>';
    const W = 92, H = 26, bw = W / vals.length;
    const max = pct ? 100 : Math.max(1, ...ok.map(v => v.v));
    return `<svg width="${W}" height="${H + 9}" viewBox="0 0 ${W} ${H + 9}" role="img" aria-label="Evolución">${vals.map((v, i) => {
      if (v.v == null) return `<rect x="${i * bw + 2}" y="${H - 1}" width="${bw - 4}" height="1" fill="#c9d1da"/>`;
      const h = Math.max(2, v.v / max * (H - 2)), last = i === vals.length - 1;
      return `<rect x="${i * bw + 2}" y="${H - h}" width="${bw - 4}" height="${h}" rx="1.5" fill="${color}" opacity="${last ? 1 : 0.45}"><title>${esc(v.l)}: ${v.v}${pct ? "%" : ""}</title></rect>`;
    }).join("")}<text x="0" y="${H + 8}" font-size="7" fill="#6b7a90">${esc(vals[0].l)}</text><text x="${W}" y="${H + 8}" font-size="7" fill="#6b7a90" text-anchor="end">${esc(vals[vals.length - 1].l)}</text></svg>`;
  }
  const SIN_INFO = '<span class="rcg-sin">Sin información</span>';
  function valFmt(v, pct) { return v == null ? SIN_INFO : (pct ? v + "%" : Number(v).toLocaleString("es-CL")); }
  function deltaFmt(v, pv, pct) {
    if (v == null || pv == null) return '<span class="muted">—</span>';
    const d = v - pv; if (d === 0) return '<span class="rcg-d rcg-d--eq">= sin cambio</span>';
    return `<span class="rcg-d ${d > 0 ? "rcg-d--up" : "rcg-d--down"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d).toLocaleString("es-CL")}${pct ? " pts" : ""}</span>`;
  }

  function repConsolidado() {
    const cfg = S().getConfig("reporte.consolidado.periodo", null) || {};
    const tipo = PER_TIPOS[cfg.tipo] ? cfg.tipo : "trim";
    const actual = perActual(tipo);
    let per = cfg.tipo === tipo && cfg.start != null && cfg.start <= actual.start ? perDe(tipo, cfg.start) : actual;
    const prev = perPrev(per);
    const M = consolidadoMetricas();
    const serie = (f) => [5, 4, 3, 2, 1, 0].map(k => { const p = perPrev(per, k); return { l: perCorto(p), v: f(p) }; });
    const excelRows = [];
    // Selector de período (no se imprime)
    const opts = [];
    for (let k = 0; k < (tipo === "mes" ? 24 : tipo === "trim" ? 12 : tipo === "sem" ? 8 : 5); k++) { const p = perPrev(actual, k); opts.push(`<option value="${p.start}" ${p.start === per.start ? "selected" : ""}>${esc(perLabel(p))}</option>`); }
    const selector = `<div class="rcg-sel no-print">
      <label>Tipo de período <select class="select" data-rcg-tipo>${Object.keys(PER_TIPOS).map(t => `<option value="${t}" ${t === tipo ? "selected" : ""}>${PER_TIPOS[t].l}</option>`).join("")}</select></label>
      <label>Período <select class="select" data-rcg-per>${opts.join("")}</select></label>
      <span class="muted">Se compara con: <b>${esc(perLabel(prev))}</b></span></div>`;
    // Indicadores destacados
    const dest = M.destacados.map(d => { const v = d.f(per), pv = d.f(prev);
      excelRows.push({ "Sección": "Indicadores destacados", Indicador: d.l, Resultado: v == null ? "Sin información" : (d.pct ? v + "%" : v), "Período anterior": pv == null ? "Sin información" : (d.pct ? pv + "%" : pv) });
      return `<td class="rcg-kpi" style="border-top-color:${d.c}"><div class="rcg-kpi__v" style="color:${v == null ? "#8a97a8" : d.c}">${valFmt(v, d.pct)}</div>
        <div class="rcg-kpi__l">${esc(d.l)}</div><div class="rcg-kpi__d">${deltaFmt(v, pv, d.pct)} <span class="muted">vs ${esc(perCorto(prev))}</span></div></td>`; }).join("");
    // Bloques por cartera de servicios
    const bloques = M.bloques.map((b, bi) => {
      const rows = b.items.map(it => {
        const v = it.f(per), pv = it.snap ? null : it.f(prev);
        const sub = it.sub && v ? it.sub(per) : "";
        excelRows.push({ "Sección": b.t, Indicador: it.l, Resultado: v == null ? "Sin información" : (it.pct ? v + "%" : v), "Período anterior": it.snap ? "Estado actual" : (pv == null ? "Sin información" : (it.pct ? pv + "%" : pv)) });
        return `<tr><td class="rcg-ind"><b>${esc(it.l)}</b><div class="rcg-src">${esc(it.src)}${it.snap ? " · estado al cierre" : ""}</div></td>
          <td class="rcg-val">${valFmt(v, it.pct)}${sub ? `<div class="rcg-src">${esc(sub)}</div>` : ""}</td>
          <td class="rcg-cmp">${it.snap ? '<span class="muted" style="font-size:9pt">Estado actual</span>' : (pv == null ? '<span class="muted">—</span>' : `${valFmt(pv, it.pct)}<div>${deltaFmt(v, pv, it.pct)}</div>`)}</td>
          <td class="rcg-spk">${it.snap ? '<span class="muted" style="font-size:9pt">—</span>' : sparkSVG(serie(it.f), b.c, it.pct)}</td></tr>`;
      }).join("");
      return `<table class="rcg-blk"><thead><tr><th colspan="4" style="background:${b.c};border-color:${b.c}">${bi + 1}. ${b.ic} ${esc(b.t)}</th></tr>
        <tr class="rcg-sub"><td>Indicador</td><td>${esc(perCorto(per))}</td><td>${esc(perCorto(prev))} · variación</td><td>Evolución</td></tr></thead><tbody>${rows}</tbody></table>`;
    }).join("");
    // Análisis ejecutivo: 4 campos editables, guardados por período
    const CAMPOS = [["avances", "Principales avances y resultados"], ["brechas", "Brechas y barreras identificadas"], ["acciones", "Acciones realizadas y seguimiento"], ["prioridades", "Prioridades y requerimientos a la SDGC"]];
    const analisis = `<h3 class="rcg-h">Análisis ejecutivo</h3>
      <p class="muted no-print" style="margin:.1rem 0 .4rem;font-size:12px;text-align:center">Escribe en cada recuadro. Se guarda solo para <b>${esc(perLabel(per))}</b> y aparece en el PDF / Word.</p>
      <div class="rcg-ana">${CAMPOS.map(([k, tit], j) => { const key = "reporte.consolidado." + k + "." + perKey(per); const t = S().getConfig(key, "");
        return `<section class="rcg-anc rcg-anc--${k}"><div class="rcg-anc__h"><span class="rcg-anc__n">${j + 1}</span>${esc(tit)}</div>${RICH_BAR}<div class="rep-concl rcg-ana__b" contenteditable="true" data-rich data-concl="${key}" data-ph="Escribe aquí…">${richRender(t)}</div></section>`; }).join("")}</div>`;
    const nota = `<p class="rcg-nota">Datos obtenidos automáticamente desde los módulos del portal. <b>«Sin información»</b>: el indicador no tiene registros o mediciones de origen; <b>0</b>: hubo registro y el resultado fue cero. Los indicadores de estado muestran la situación actual.</p>`;
    return {
      titulo: "Reporte Consolidado de Gestión UBPC", periodo: perLabel(per),
      body: selector + `<h3 class="rcg-h">Indicadores destacados</h3><table class="rcg-kpis"><tbody><tr>${dest}</tr></tbody></table>`
        + `<h3 class="rcg-h">Resultados por cartera de servicios</h3>` + bloques + analisis + nota,
      bind: (box) => {
        const t = box.querySelector("[data-rcg-tipo]"), pe = box.querySelector("[data-rcg-per]");
        if (t) t.onchange = () => { S().setConfig("reporte.consolidado.periodo", { tipo: t.value, start: null }); renderReport("consolidado", { keepScroll: true }); };
        if (pe) pe.onchange = () => { S().setConfig("reporte.consolidado.periodo", { tipo, start: Number(pe.value) }); renderReport("consolidado", { keepScroll: true }); };
      },
      excel: { headers: ["Sección", "Indicador", "Resultado", "Período anterior"], rows: excelRows }
    };
  }

  function repRNAO() {
    const evals = S().all("evaluacionesRNAO");
    const g = e => CS().globalCumplimiento(e);
    // Motor único: cada guía·unidad cuenta una vez (su última evaluación)
    const RN = U.calc.rnao.resultado({});
    const inst = RN.pct;
    const metaI = CS().metaInstitucional ? CS().metaInstitucional() : 80;
    const est = v => { const e = U.calc.rnao.estado(v, metaI); return { l: e.label, c: e.color }; };
    const groupBy = key => (key === "guia" ? RN.porGuia : RN.porUnidad).map(x => ({ k: x.k, avg: x.pct, n: x.n }));
    const guiaRows = groupBy("guia").map(x => { const s = est(x.avg); return [(U.data.guiaChip ? U.data.guiaChip(x.k) : esc(x.k)), `<strong style="color:${s.c}">${x.avg}%</strong>`, metaI + "%", `<strong style="color:${s.c}">${s.l}</strong>`, x.n]; });
    const uniRows = groupBy("unidad").map(x => { const s = est(x.avg); return [(U.data.unidadChip ? U.data.unidadChip(x.k) : esc(x.k)), `<strong style="color:${s.c}">${x.avg}%</strong>`, metaI + "%", `<strong style="color:${s.c}">${s.l}</strong>`, x.n]; });
    // "Dónde intervenir": la recomendación que se está trabajando por unidad
    // (planes de intervención RNAO/BPSO abiertos). El avance se calcula según
    // el estado de las acciones del plan (Completado = 100%, En curso = 50%).
    const avPlan = p => {
      if (p.estadoCierre === "Cerrado") return 100;
      const ac = (p.acciones || []).filter(x => (x.accion || "").trim());
      if (!ac.length) return null;
      const done = ac.filter(x => /complet/i.test(x.estado || "")).length;
      const curso = ac.filter(x => /curso/i.test(x.estado || "")).length;
      return Math.round((done + curso * 0.5) / ac.length * 100);
    };
    const acc = S().all("planesIntervencion").filter(p => p.estadoCierre !== "Cerrado");
    const accRows = acc.slice()
      .sort((a, b) => (a.unidad || "~").localeCompare(b.unidad || "~") || (a.guia || "").localeCompare(b.guia || ""))
      .map(p => {
        const av = avPlan(p);
        const rec = (p.recomendacion && String(p.recomendacion).trim()) || p.indicador || p.brecha || p.objetivo || "—";
        return [(U.data.unidadChip ? U.data.unidadChip(p.unidad) : esc(p.unidad || "")),
          (U.data.guiaChip ? U.data.guiaChip(p.guia) : esc(p.guia || "")),
          esc(rec),
          av == null ? '<span class="muted">—</span>' : `<strong>${av}%</strong>`,
          esc(p.coordinador || "—")];
      });
    const guias = new Set(evals.map(e => e.guia).filter(Boolean)).size;
    const unidades = new Set(evals.map(e => e.unidad).filter(Boolean)).size;
    return {
      titulo: "Reporte del Programa RNAO", periodo: periodoActual(),
      body: kpiRow([
        { v: pctFmt(inst), l: "Cumplimiento institucional" },
        { v: guias, l: "Guías evaluadas" }, { v: unidades, l: "Unidades" },
        { v: acc.length, l: "Recomendaciones en intervención" }
      ]) + `<h3>Cumplimiento por guía</h3>`
        + `<p class="muted" style="margin:.1rem 0 .4rem;font-size:12.5px">Ordenado del más débil al más fuerte (meta ${metaI}%). El detalle por evaluación está en la exportación a Excel.</p>`
        + table(["Guía", "Cumplimiento", "Meta", "Estado", "N° eval."], guiaRows)
        + `<h3>Cumplimiento por unidad</h3>` + table(["Unidad", "Cumplimiento", "Meta", "Estado", "N° eval."], uniRows)
        + `<h3>Acciones de mejora · recomendación trabajada por unidad</h3>`
        + `<p class="muted" style="margin:.1rem 0 .4rem;font-size:12.5px">Planes de intervención RNAO/BPSO abiertos: la recomendación que se está trabajando en cada unidad y su avance.</p>`
        + table(["Unidad", "Guía", "Recomendación trabajada", "Avance", "Responsable"], accRows, ["c", "c", "j", "c", "c"]),
      excel: {
        headers: ["Guía", "Unidad", "Tipo", "Periodo", "Cumplimiento", "Meta"],
        rows: evals.slice().sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).map(e => ({ "Guía": e.guia, Unidad: e.unidad, Tipo: e.tipo, Periodo: e.periodo,
          Cumplimiento: pctFmt(g(e)), Meta: (Number(e.meta) || metaI) + "%" }))
      }
    };
  }

  function repCapacitacion() {
    const u = ui();
    const acts = S().all("actividades").slice().sort((a, b) => new Date(b.fecha || 0) - new Date(a.fecha || 0));
    const num = v => parseInt(v) || 0;
    const C = { t: "#0f8f83", c: "#176ac0", e: "#7a5cd0", k: "#e0912f", r: "#c62f3b" };
    const bar = (n, max, c) => `<div class="rev-bar"><span style="width:${max && n ? Math.max(3, Math.round(n / max * 100)) : 0}%;background:${c}"></span></div>`;
    const kpi = (v, l, c, sub) => `<td class="rcg-kpi" style="border-top-color:${c}"><div class="rcg-kpi__v" style="color:${c}">${v}</div><div class="rcg-kpi__l">${esc(l)}</div>${sub ? `<div class="rcg-kpi__d muted">${sub}</div>` : ""}</td>`;
    const realizada = a => /realiz|complet|ejecut|hecho|finaliz/i.test(a.estado || "");
    const total = acts.reduce((n, a) => n + num(a.personasCapacitadas), 0);
    const real = acts.filter(realizada).length;
    const conPob = acts.filter(a => num(a.poblacionObjetivo) > 0);
    const cobProm = conPob.length ? Math.round(conPob.reduce((n, a) => n + num(a.personasCapacitadas), 0) / conPob.reduce((n, a) => n + num(a.poblacionObjetivo), 0) * 100) : null;
    // Unidades alcanzadas = solo «Unidades participantes» (no la unidad organizadora). Se separan las listas escritas
    // en un mismo texto, se unifican variantes con el catálogo y se descartan valores que no son unidades (p. ej. números).
    const nUni = x => String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[°º.]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
    const ALIAS_U = { sdgc: "Subdirección de Gestión del Cuidado", ubpc: "Buenas Prácticas Clínicas", "unidad de buenas practicas clinicas": "Buenas Prácticas Clínicas" };
    const catU = {}; ((U.data && U.data.CAT && U.data.CAT.unidades) || []).forEach(c => { catU[nUni(c)] = c; });
    const canonU = x => ALIAS_U[nUni(x)] || catU[nUni(x)] || String(x).trim();
    const unidadesDe = a => { const v = a.unidadesParticipantes; if (v == null || v === "") return [];
      return [...new Set([].concat(v).flatMap(t => String(t).split(/\s*[,;\/]\s*|\s+-\s+/))
        .map(x => x.trim()).filter(x => x && x !== "—" && !/^\d+$/.test(x) && !/todas/i.test(x)).map(canonU))]; };
    const sinUni = acts.filter(a => !unidadesDe(a).length).length;
    const uniSet = new Set(); acts.forEach(a => unidadesDe(a).forEach(x => uniSet.add(x)));
    const kpis = `<table class="rcg-kpis"><tbody><tr>
      ${kpi(acts.length, "Actividades", C.t, `${real} realizadas · ${acts.length - real} pendientes/en curso`)}
      ${kpi(total.toLocaleString("es-CL"), "Personas capacitadas", C.c, acts.length ? `Promedio ${Math.round(total / acts.length)} por actividad` : "")}
      ${kpi(cobProm == null ? "—" : cobProm + "%", "Cobertura", C.e, cobProm == null ? "Sin población objetivo registrada" : "Capacitados ÷ población objetivo")}
      ${kpi(uniSet.size, "Unidades alcanzadas", C.k, sinUni ? `${sinUni} actividad(es) sin unidades registradas` : "Unidades participantes")}
    </tr></tbody></table>`;
    // 1. Mes a mes (últimos 12 meses con actividad)
    const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    const now = new Date(), meses = [];
    for (let k = 11; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); meses.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0")); }
    const mrow = meses.map(m => { const l = acts.filter(a => String(a.fecha || "").slice(0, 7) === m); return { m, n: l.length, p: l.reduce((x, a) => x + num(a.personasCapacitadas), 0) }; })
      .filter((r, i, arr) => r.n > 0 || arr.slice(0, i).some(x => x.n > 0));
    const maxP = Math.max(1, ...mrow.map(r => r.p));
    const mesRows = mrow.map(r => [`<strong>${MES[Number(r.m.slice(5)) - 1]} ${r.m.slice(0, 4)}</strong>`, r.n || "—", `<strong>${r.p || "—"}</strong>`, bar(r.p, maxP, C.c)]);
    // 2. Por programa
    const esNT = a => a.programa === "NT 234";
    const prog = [["RNAO / BPSO", acts.filter(a => !esNT(a))], ["Norma Técnica 234", acts.filter(esNT)]];
    const progRows = prog.map(([l, arr]) => { const cap = arr.reduce((n, a) => n + num(a.personasCapacitadas), 0), cp = arr.filter(a => num(a.poblacionObjetivo) > 0);
      const cob = cp.length ? Math.round(cp.reduce((n, a) => n + num(a.personasCapacitadas), 0) / cp.reduce((n, a) => n + num(a.poblacionObjetivo), 0) * 100) + "%" : "—";
      return [`<strong>${l}</strong>`, arr.length, arr.filter(realizada).length, cap, arr.length ? Math.round(cap / arr.length) : "—", cob]; });
    // 3. Por estamento
    const byEst = {}; acts.forEach(a => { const e = a.estamento || "Sin estamento"; byEst[e] = (byEst[e] || 0) + num(a.personasCapacitadas); });
    const eK = Object.keys(byEst).sort((a, b) => byEst[b] - byEst[a]);
    const estRows = eK.map(e => [`<div style="text-align:left">${esc(e)}</div>`, byEst[e], total ? Math.round(byEst[e] / total * 100) + "%" : "—", bar(byEst[e], byEst[eK[0]], C.e)]);
    // 4. Por unidad (actividades en que participó)
    const byU = {}; acts.forEach(a => unidadesDe(a).forEach(x => { byU[x] = (byU[x] || 0) + 1; }));
    const uK = Object.keys(byU).sort((a, b) => byU[b] - byU[a]);
    const uniRows = uK.slice(0, 10).map(x => [`<div style="text-align:left">${esc(x)}</div>`, byU[x], bar(byU[x], byU[uK[0]], C.k)]);
    // 5. Por tipo
    const byT = {}; acts.forEach(a => { const t = a.tipo || "Sin tipo"; (byT[t] = byT[t] || { n: 0, cap: 0 }).n++; byT[t].cap += num(a.personasCapacitadas); });
    const tK = Object.keys(byT).sort((a, b) => byT[b].cap - byT[a].cap);
    const tipoRows = tK.map(t => [`<div style="text-align:left">${esc(t)}</div>`, byT[t].n, byT[t].cap, bar(byT[t].cap, byT[tK[0]].cap, C.t)]);
    // 6. Pendientes / en curso
    const pend = acts.filter(a => !realizada(a));
    const pendRows = pend.slice(0, 10).map(a => [u.fechaCL(a.fecha), `<div style="text-align:left">${esc(a.actividad || "—")}</div>`, esc(a.programa || "BPSO"), `<strong style="color:${/curso/i.test(a.estado || "") ? C.c : C.k}">${esc(a.estado || "Pendiente")}</strong>`]);
    let n = 0; const h = t => `<h3 class="rcg-h">${++n}. ${t}</h3>`;
    const body = kpis
      + (mesRows.length ? h("Capacitación mes a mes") + table(["Mes", "Actividades", "Personas capacitadas", "Volumen"], mesRows, ["l"]) : "")
      + h("Por programa") + table(["Programa", "Actividades", "Realizadas", "Personas", "Promedio por actividad", "Cobertura"], progRows, ["l"])
      + h("Por estamento") + table(["Estamento", "Personas capacitadas", "%", "Distribución"], estRows)
      + (uniRows.length ? h(`Unidades alcanzadas${uK.length > 10 ? " (10 principales)" : ""}`) + table(["Unidad", "Actividades", "Participación"], uniRows) : "")
      + h("Por tipo de actividad") + table(["Tipo", "Actividades", "Personas", "Distribución"], tipoRows)
      + (pendRows.length ? h("Actividades pendientes o en curso") + table(["Fecha", "Actividad", "Programa", "Estado"], pendRows) : "")
      + `<p class="rcg-nota">Cobertura = personas capacitadas ÷ población objetivo (solo actividades con población objetivo registrada). Unidades alcanzadas = unidades participantes registradas en cada actividad (no incluye la unidad organizadora). El detalle de cada actividad está en la exportación a Excel.</p>`;
    return {
      titulo: "Reporte de Capacitación y Cobertura", periodo: periodoActual(), body, obsTitulo: (n + 1) + ". Observaciones y recomendaciones",
      excel: { headers: ["Fecha", "Actividad", "Programa", "Tipo", "Estamento", "Capacitados", "Población objetivo", "Cobertura", "Estado"],
        rows: acts.map(a => ({ Fecha: u.fechaCL(a.fecha), Actividad: a.actividad, Programa: a.programa || "BPSO", Tipo: a.tipo,
          Estamento: a.estamento, Capacitados: num(a.personasCapacitadas), "Población objetivo": num(a.poblacionObjetivo) || "", Cobertura: a.cobertura, Estado: a.estado })) }
    };
  }

  function repReuniones() {
    const reus = S().all("reuniones").slice().sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
    const part = reus.reduce((n, r) => n + (Number(r.nParticipantes) || 0), 0);
    const conActa = reus.filter(r => r.respaldo || r.respaldoPapel === "Sí").length;
    const udsSet = {}; reus.forEach(r => String(r.unidadesParticipantes || "").split(/\s*,\s*/).filter(x => x && x !== "—").forEach(x => { udsSet[x] = (udsSet[x] || 0) + 1; }));
    const udRows = Object.keys(udsSet).sort((a, b) => udsSet[b] - udsSet[a]).map(x => [esc(x), udsSet[x]]);
    const filas = reus.slice(0, 25).map(r => [ui().fechaCL(r.fecha), `<b>${esc(r.tema || "—")}</b>${r.codigo ? `<div class="muted mono" style="font-size:10px">${esc(r.codigo)}</div>` : ""}`, r.nParticipantes || "—", esc(String(r.objetivo || "").slice(0, 140)) || "—"]);
    return {
      titulo: "Reporte de Reuniones UBPC", periodo: periodoActual(),
      body: kpiRow([
        { v: reus.length, l: "Reuniones" }, { v: part, l: "Participaciones" },
        { v: Object.keys(udsSet).length, l: "Unidades participantes" }, { v: conActa, l: "Con acta" }
      ]) + `<h3>Reuniones realizadas</h3>`
        + (filas.length ? table(["Fecha", "Reunión", "Participantes", "Temas y acuerdos"], filas, ["", "l", "", "l"]) : `<p class="muted">Sin reuniones registradas.</p>`)
        + (reus.length > 25 ? `<p class="muted" style="font-size:11px">y ${reus.length - 25} más · detalle completo en Excel.</p>` : "")
        + (udRows.length ? `<h3>Participación por unidad</h3>` + table(["Unidad", "Reuniones"], udRows) : ""),
      excel: { headers: ["Código", "Fecha", "Reunión", "N° participantes", "Participantes", "Unidades", "Temas y acuerdos", "Acta"],
        rows: reus.map(r => ({ "Código": r.codigo || "", Fecha: ui().fechaCL(r.fecha), "Reunión": r.tema || "", "N° participantes": r.nParticipantes || "",
          Participantes: /^\d+$/.test(String(r.participantes || "").trim()) ? "" : (r.participantes || ""), Unidades: r.unidadesParticipantes || "",
          "Temas y acuerdos": r.objetivo || "", Acta: r.respaldo || (r.respaldoPapel === "Sí" ? "Papel" : "") })) }
    };
  }

  function repColaboracion() {
    const cols = S().all("colaboraciones");
    const num = v => parseInt(v) || 0;
    const forms = cols.reduce((n, c) => n + num(c.nParticipantes), 0);
    const pctT = n => cols.length ? Math.round(n / cols.length * 100) + "%" : "—";
    const instituciones = new Set(cols.map(c => (c.institucion || "").trim()).filter(Boolean)).size;
    // Por pilar del programa (dónde aporta la UBPC)
    const byPilar = {}; cols.forEach(c => { const p = c.pilar || "Sin pilar"; byPilar[p] = (byPilar[p] || 0) + 1; });
    const pilarRows = Object.keys(byPilar).sort((a, b) => byPilar[b] - byPilar[a]).map(p => [esc(p), byPilar[p], pctT(byPilar[p])]);
    // Por tipo de colaboración
    const byTipo = {}; cols.forEach(c => { const t = c.tipo || "Sin tipo"; byTipo[t] = (byTipo[t] || 0) + 1; });
    const tipoRows = Object.keys(byTipo).sort((a, b) => byTipo[b] - byTipo[a]).map(t => [esc(t), byTipo[t], pctT(byTipo[t])]);
    const pilares = Object.keys(byPilar).filter(p => p !== "Sin pilar").length;
    return {
      titulo: "Reporte de la Red de Colaboración", periodo: periodoActual(),
      body: kpiRow([
        { v: cols.length, l: "Colaboraciones" }, { v: forms, l: "Participantes formativos" },
        { v: instituciones, l: "Instituciones" }, { v: pilares, l: "Pilares cubiertos" }
      ]) + `<h3>Aporte por pilar del programa</h3>`
        + `<p class="muted" style="margin:.1rem 0 .4rem;font-size:12.5px">Dónde está aportando la UBPC. El detalle de cada colaboración está en la exportación a Excel.</p>`
        + table(["Pilar", "Colaboraciones", "% del total"], pilarRows)
        + `<h3>Por tipo de colaboración</h3>` + table(["Tipo", "Colaboraciones", "% del total"], tipoRows),
      excel: { headers: ["Fecha", "Institución", "Tipo", "Rol UBPC", "Pilar", "Participantes", "Estado"],
        rows: cols.slice().sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).map(c => ({ Fecha: ui().fechaCL(c.fecha), "Institución": c.institucion, Tipo: c.tipo,
          "Rol UBPC": c.rolUBPC, Pilar: c.pilar, Participantes: c.nParticipantes || "", Estado: c.estado })) }
    };
  }

  function repIndicadores(filtro) {
    const IC = U.indicadoresCalc || {};
    const ORD = { Estructura: 0, Proceso: 1, Resultado: 2, Impacto: 3 };
    const list = S().all("indicadores").filter(filtro || (() => true)).sort((x, y) => ((ORD[x.tipo] ?? 9) - (ORD[y.tipo] ?? 9)) || String(x.nombre || "").localeCompare(String(y.nombre || "")));
    const C = { verde: "#1f9d55", amarillo: "#e0912f", rojo: "#c62f3b", sd: "#8a97a8", t: "#0f8f83" };
    const semLabel = { verde: "En meta", amarillo: "En seguimiento", rojo: "Intervención", sd: "Sin datos" };
    const TC = IC.TIPO_COLOR || {};
    const nf = v => v == null || v === "" || isNaN(v) ? "—" : String(Math.round(Number(v) * 10) / 10).replace(".", ",") + "%";
    const metaTxt = i => { if (i.meta === "" || i.meta == null) return "—";
      if (i.sentido === "Dentro de un rango") return `${nf(i.meta).replace("%", "")}–${nf(i.metaMax)}`;
      return (i.sentido === "Menor es mejor" ? "≤\u00a0" : "≥\u00a0") + nf(i.meta); };
    const nw = x => `<span style="white-space:nowrap">${x}</span>`;
    const D = list.map(i => {
      const sem = IC.semaforo ? IC.semaforo(i) : "sd";
      const ser = IC.serie ? IC.serie(i) : [];
      const reales = ser.filter(p => p.periodo !== "Línea base");
      return { i, sem, cur: IC.currentValue ? IC.currentValue(i) : null, cum: IC.cumplimiento ? IC.cumplimiento(i) : null,
        tnd: IC.tendencia ? IC.tendencia(i) : { arrow: "→", txt: "", fav: null }, ser,
        lb: i.lineaBase === "" || i.lineaBase == null ? null : Number(i.lineaBase),
        ult: reales[reales.length - 1], ant: reales[reales.length - 2] };
    });
    const by = k => D.filter(d => d.sem === k).length;
    const kpi = (v, l, c, sub) => `<td class="rcg-kpi" style="border-top-color:${c}"><div class="rcg-kpi__v" style="color:${c}">${v}</div><div class="rcg-kpi__l">${esc(l)}</div>${sub ? `<div class="rcg-kpi__d muted">${sub}</div>` : ""}</td>`;
    const tipos = Object.keys(ORD).map(t => [t, list.filter(i => i.tipo === t).length]).filter(x => x[1]).map(x => `${x[1]} ${x[0].toLowerCase()}`).join(" · ");
    const conDato = D.filter(d => d.sem !== "sd").length;
    const pctOf = n => conDato ? Math.round(n / conDato * 100) + "% de los medidos" : "";
    const kpis = `<table class="rcg-kpis"><tbody><tr>
      ${kpi(list.length, "Indicadores", C.t, tipos)}
      ${kpi(by("verde"), "En meta", C.verde, pctOf(by("verde")))}
      ${kpi(by("amarillo"), "En seguimiento", C.amarillo, pctOf(by("amarillo")))}
      ${kpi(by("rojo"), "En intervención", C.rojo, by("sd") ? `${by("sd")} sin datos` : pctOf(by("rojo")))}
    </tr></tbody></table>`;
    const nombre = d => `<div style="text-align:left"><strong>${esc(d.i.nombre || "")}</strong><div class="muted" style="font-size:.85em"><span style="color:${TC[d.i.tipo] || "#667"};font-weight:700">●</span> ${esc(d.i.tipo || "—")}${d.i.periodicidad ? " · " + esc(d.i.periodicidad) : ""}</div></div>`;
    const bar = (n, c) => `<div class="rev-bar"><span style="width:${n ? Math.max(3, Math.min(100, n)) : 0}%;background:${c}"></span></div>`;
    const estado = d => `<strong style="color:${C[d.sem]};white-space:nowrap">${semLabel[d.sem]}</strong>`;
    // 1. Semáforo
    const semRows = D.map(d => [nombre(d), `<strong style="color:${C[d.sem]}">${nf(d.cur)}</strong>`, nw(metaTxt(d.i)),
      `<div style="display:flex;align-items:center;gap:6px"><span style="min-width:34px;font-weight:700">${d.cum == null ? "—" : d.cum + "%"}</span>${bar(d.cum, C[d.sem])}</div>`, estado(d)]);
    // 2. Evolución
    const tCol = t => t.fav == null ? "#667" : (t.fav ? C.verde : C.rojo);
    const evoRows = D.map(d => [nombre(d), nf(d.lb),
      d.ant ? `${nf(d.ant.valor)}<div class="muted" style="font-size:.8em">${esc(d.ant.periodo)}</div>` : "—",
      d.ult ? `<strong>${nf(d.ult.valor)}</strong><div class="muted" style="font-size:.8em">${esc(d.ult.periodo)}</div>` : "—",
      d.tnd.d == null ? `<span class="muted">—</span>` : nw(`<strong style="color:${tCol(d.tnd)}">${esc(d.tnd.arrow)} ${esc(String(d.tnd.txt || "").replace(".", ","))}</strong>`)]);
    const resp = [...new Set(list.map(i => (i.responsable || "").trim()).filter(Boolean))];
    // 3. Prioridades (intervención y seguimiento)
    const brecha = d => { if (d.cur == null || d.i.meta === "" || d.i.meta == null) return "—";
      const m = Number(d.i.meta), mx = Number(d.i.metaMax);
      const g = d.i.sentido === "Menor es mejor" ? d.cur - m : d.i.sentido === "Dentro de un rango" ? (d.cur < m ? m - d.cur : d.cur - mx) : m - d.cur;
      return g > 0 ? String(Math.round(g * 10) / 10).replace(".", ",") + " pts" : "—"; };
    const prio = D.filter(d => d.sem === "rojo" || d.sem === "amarillo").sort((x, y) => (x.sem === "rojo" ? 0 : 1) - (y.sem === "rojo" ? 0 : 1) || (x.cum ?? 0) - (y.cum ?? 0));
    const prioRows = prio.map(d => [nombre(d), estado(d), `<strong style="color:${C[d.sem]}">${nf(d.cur)}</strong>`, nw(metaTxt(d.i)), nw(`<strong>${brecha(d)}</strong>`)].concat(resp.length > 1 ? [esc(d.i.responsable || "—")] : []));
    const sinD = D.filter(d => d.sem === "sd");
    let n = 0; const h = t => `<h3 class="rcg-h">${++n}. ${t}</h3>`;
    const body = kpis
      + h("Semáforo de indicadores") + table(["Indicador", "Resultado actual", "Meta", "Cumplimiento", "Estado"], semRows, ["l"])
      + h("Evolución de los resultados") + table(["Indicador", "Línea base", "Medición anterior", "Última medición", "Variación"], evoRows, ["l"])
      + h("Indicadores que requieren acción")
      + (prioRows.length ? table(["Indicador", "Estado", "Resultado", "Meta", "Brecha a la meta"].concat(resp.length > 1 ? ["Responsable"] : []), prioRows, ["l"])
        : `<p style="color:${C.verde};font-weight:700;margin:.3rem 0">Todos los indicadores medidos están en meta.</p>`)
      + (sinD.length ? `<p class="rcg-nota"><b>Sin datos:</b> ${sinD.map(d => esc(d.i.nombre || "")).join("; ")}.</p>` : "")
      + `<p class="rcg-nota">Cumplimiento = resultado respecto de la meta (tope 100%). Brecha = puntos que faltan para alcanzar la meta. Variación = diferencia con la medición anterior (verde: mejora; rojo: empeora; — : aún no hay dos mediciones).${resp.length === 1 ? " Responsable de los indicadores: " + esc(resp[0]) + "." : ""}</p>`;
    return {
      titulo: "Reporte de Indicadores UBPC", periodo: periodoActual(), body, obsTitulo: (n + 1) + ". Observaciones y recomendaciones",
      excel: {
        headers: ["Indicador", "Tipo", "Línea base", "Resultado", "Meta", "Cumplimiento", "Semáforo", "Tendencia", "Responsable", "Periodicidad"],
        rows: D.map(d => ({
          Indicador: d.i.nombre, Tipo: d.i.tipo, "Línea base": d.lb == null ? "" : d.lb, Resultado: d.cur == null ? "" : d.cur,
          Meta: metaTxt(d.i), Cumplimiento: d.cum == null ? "" : d.cum + "%", "Semáforo": semLabel[d.sem],
          Tendencia: (d.tnd.arrow + " " + (d.tnd.txt || "")).trim(), Responsable: d.i.responsable || "", Periodicidad: d.i.periodicidad || ""
        }))
      }
    };
  }

  // Reporte NT 234 · todo desde el motor único (U.calc.nt). Período seleccionable;
  // cada cifra declara su tipo: última medición, acumulado o promedio mensual.
  function repNT234() {
    const C = U.calc, NTc = C.nt, K = NTc.K;
    const meta = NTc.meta();
    const est = v => NTc.estado(v, meta);
    const mesesDatos = NTc.meses();
    const opts = C.opcionesPeriodo(mesesDatos);
    const cfg = S().getConfig("reporte.nt234.sel", {}) || {};
    const def = mesesDatos.length ? mesesDatos[mesesDatos.length - 1].slice(0, 4) : "todo";
    const clave = opts.some(o => o.v === cfg.periodo) ? cfg.periodo : def;
    const P = C.periodo(clave, mesesDatos);
    const unidad = cfg.unidad || "Todas";
    const q = { meses: P.meses, unidad: unidad === "Todas" ? null : unidad };
    const G = NTc.resultado(Object.assign({ k: K.glo }, q));
    const IND = [K.val, K.loc, K.glo].map(k => ({ k, R: NTc.resultado(Object.assign({ k }, q)) }));
    const unisAll = [...new Set(S().all("nt234").map(m => m.unidad).filter(Boolean))].sort();
    const fp = v => v == null ? "—" : String(v).replace(".", ",") + "%";
    const col = v => `<strong style="color:${est(v).color}">${fp(v)}</strong>`;
    const ult = G.ultima;
    const selector = `<div class="rcg-sel no-print" style="display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;margin-bottom:.5rem">
      <label>Período <select class="select" data-ntr="periodo">${opts.map(o => `<option value="${esc(o.v)}"${o.v === clave ? " selected" : ""}>${esc(o.l)}</option>`).join("")}</select></label>
      <label>Unidad <select class="select" data-ntr="unidad"><option value="Todas">Todas</option>${unisAll.map(x => `<option${x === unidad ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label></div>`;
    const kpis = kpiRow([
      { v: fp(G.acumulado.pct), l: `Indicador Global NT 234 · Acumulado ${P.label}` },
      { v: fp(ult ? ult.pct : null), l: `Última medición · ${ult ? ult.label.replace(/^./, c => c.toUpperCase()) : "—"}` },
      { v: fp(G.promedio), l: `Promedio mensual · ${G.meses.filter(m => G.mensual[m].pct != null).length} ${G.meses.filter(m => G.mensual[m].pct != null).length === 1 ? "mes" : "meses"}` },
      { v: G.porUnidad.filter(x => x.acumulado.pct != null).length, l: "Unidades medidas en el período" }
    ]);
    // Redacción formal (informe para jefaturas): párrafos justificados, sin símbolos técnicos.
    const nf = n => Number(n).toLocaleString("es-CL");
    const fpp = v => v == null ? "sin registro" : String(v).replace(".", ",") + " %";
    const parr = t => `<p style="text-align:justify;margin:.35rem 0 .7rem;font-size:10.5pt;line-height:1.55;color:#26364d">${t}</p>`;
    const nEst = k => G.porUnidad.filter(x => x.acumulado.pct != null && est(x.acumulado.pct).k === k).length;
    const nU = G.porUnidad.filter(x => x.acumulado.pct != null).length;
    const acc = G.acumulado;
    const sintesis = acc.pct == null ? parr(`No se registran mediciones del Indicador Global de la Norma Técnica N.º 234 para el período ${esc(P.label)}${unidad !== "Todas" ? " en " + esc(unidad) : ""}.`)
      : parr(`Durante el período ${esc(P.label)}${unidad !== "Todas" ? ", en " + esc(unidad) : ""}, el Indicador Global de la Norma Técnica N.º 234, correspondiente a la ejecución de las dos medidas de prevención de lesiones por presión, alcanzó un cumplimiento acumulado de <strong>${fpp(acc.pct)}</strong>${acc.metodo === "ponderado" ? ` (${nf(acc.num)} de ${nf(acc.den)} casos aplicables)` : ""}, ${acc.pct >= meta ? "cumpliendo" : "bajo"} la meta institucional de ${meta} %.`
        + (ult ? ` La última medición del período, correspondiente a ${esc(ult.label)}, registró ${fpp(ult.pct)}.` : "")
        + (nU > 1 ? ` De las ${nU} unidades evaluadas, ${nEst("verde")} se encuentran en cumplimiento, ${nEst("amarillo")} en seguimiento y ${nEst("rojo")} requieren intervención.` : ""));
    // Control de calidad de datos: solo en pantalla (no se imprime ni se exporta)
    const avisos = [];
    if (G.duplicados.length) avisos.push(`Registros duplicados (misma unidad y mes): ${G.duplicados.map(d => esc(d.unidad + ", " + C.ymLabel(d.periodo))).join("; ")}. Se considera el registro guardado más recientemente.`);
    if (acc.sinDato) avisos.push(`Registros sin el dato de las 2 medidas ejecutadas: ${acc.sinDatoUnidades.map(esc).join("; ")}.`);
    if (acc.noAplica) avisos.push(`${acc.noAplica} registro(s) sin casos aplicables, excluidos del cálculo.`);
    if (acc.metodo === "simple") avisos.push(`Existen registros sin N° de casos aplicables; el acumulado se calcula como promedio de los porcentajes.`);
    const aviso = avisos.length ? `<div class="no-print" style="margin:.4rem 0 .8rem;padding:.5rem .8rem;border-left:3px solid #e0912f;background:#fbf6ec;border-radius:6px;font-size:12px;color:#5b4210"><strong>Control de calidad de datos</strong> <span style="color:#8a94a6">(visible solo en pantalla; no se imprime)</span><ul style="margin:.25rem 0 0 1rem;padding:0">${avisos.map(x => `<li>${x}</li>`).join("")}</ul></div>` : "";
    const plur = (n, a, b) => n + " " + (n === 1 ? a : b);
    const excl = [acc.noAplica ? plur(acc.noAplica, "registro sin casos aplicables", "registros sin casos aplicables") : "", acc.sinDato ? plur(acc.sinDato, "registro sin información de medidas ejecutadas", "registros sin información de medidas ejecutadas") : "", G.duplicados.length ? plur(G.duplicados.length, "registro duplicado, conservando el más reciente", "registros duplicados, conservando el más reciente") : ""].filter(Boolean);
    const metodologia = parr(`El Indicador Global de la Norma Técnica N.º 234 corresponde exclusivamente al porcentaje de casos con las dos medidas de prevención ejecutadas; se informa en forma independiente de la valoración de riesgo y de las medidas indicadas, sin promediarse con ellos. El resultado acumulado del período se obtiene dividiendo el total de casos que cumplen por el total de casos aplicables registrados en todas las unidades y meses del período${acc.metodo === "simple" ? "; cuando un registro no informa el número de casos aplicables, se utiliza el promedio de los porcentajes" : ""}. La última medición corresponde al mes más reciente con registro y el promedio mensual, al promedio de los resultados institucionales de cada mes.`)
      + parr(`Meta institucional: ${meta} %. Clasificación: <strong>en cumplimiento</strong>, igual o superior a ${meta} %; <strong>en seguimiento</strong>, entre ${meta - 10} % y ${String(meta - 0.1).replace(".", ",")} %; <strong>intervención</strong>, inferior a ${meta - 10} %.${excl.length ? " Se excluyeron del cálculo: " + excl.join("; ") + "." : ""}`);
    const indRows = IND.map(({ k, R }) => [esc({ valoracionRiesgo: "Valoración de riesgo de LPP", indicacionMedidas: "Dos medidas de prevención indicadas (indicador local)", ejecucionMedidas: "Dos medidas de prevención ejecutadas (Indicador Global)" }[k]),
      R.acumulado.den != null ? nf(R.acumulado.num) + " / " + nf(R.acumulado.den) : "—", col(R.acumulado.pct), col(R.ultima ? R.ultima.pct : null) + (R.ultima ? `<br><small class="muted">${esc(R.ultima.label).replace(/^./, c => c.toUpperCase())}</small>` : ""),
      meta + "%", `<strong style="color:${est(R.acumulado.pct).color}">${esc(est(R.acumulado.pct).label)}</strong>`, R.acumulado.n]);
    const mesesCon = G.meses.filter(m => G.mensual[m].n || G.mensual[m].sinDato);
    const mesRows = mesesCon.map(m => { const a = G.mensual[m]; return [esc(C.ymLabel(m)).replace(/^./, c => c.toUpperCase()), a.den != null ? nf(a.num) + " / " + nf(a.den) : "—", col(a.pct), a.n, `<strong style="color:${est(a.pct).color}">${esc(est(a.pct).label)}</strong>`]; });
    const rows = G.porUnidad.map(x => {
      const t = x.ultima && x.anterior ? r1(x.ultima.pct - x.anterior.pct) : null;
      const tf = v => String(v).replace(".", ","); const tend = t == null ? "—" : t > 0 ? "▲ +" + tf(t) + " pts" : t < 0 ? "▼ " + tf(t) + " pts" : "Sin variación";
      return [esc(x.unidad), esc(x.jefatura), x.ultima ? esc(C.ymLabel(x.ultima.ym)).replace(/^./, c => c.toUpperCase()) : "—", col(x.ultima ? x.ultima.pct : null),
        x.acumulado.den != null ? nf(x.acumulado.num) + " / " + nf(x.acumulado.den) : "—", col(x.acumulado.pct),
        `<span style="font-weight:700;color:${t == null || t === 0 ? "var(--text-muted)" : t > 0 ? "var(--verde)" : "var(--danger)"}">${tend}</span>`,
        `<strong style="color:${est(x.acumulado.pct).color}">${esc(est(x.acumulado.pct).label)}</strong>`, x.mesesConDato];
    });
    const planes = S().all("planesNT234").filter(p => unidad === "Todas" || p.unidad === unidad);
    const planRows = planes.map(p => [esc(p.unidad || ""), esc((p.estado || "") + (p.subestado ? " · " + p.subestado : "")),
      ui().fechaCL(p.plazo), esc(p.responsable || ""), esc(p.indicadores || "")]);
    const responsable = S().getConfig("nt234.responsable", "");
    const resolucion = S().getConfig("nt234.resolucion", "");
    return {
      titulo: "Reporte Norma Técnica 234 · Prevención de LPP", periodo: P.label,
      filtros: [unidad !== "Todas" ? unidad : "", resolucion ? "Resolución: " + resolucion : ""].filter(Boolean).join(" · "),
      body: selector + aviso
        + `<h3>1. Resumen de resultados</h3>` + kpis + sintesis
        + (responsable ? parr(`Responsable NT 234: <strong>${esc(responsable)}</strong>.`) : "")
        + `<h3>2. Cumplimiento por indicador</h3>`
        + parr(`Los tres indicadores de la Norma Técnica N.º 234 se presentan en forma independiente, cada uno con sus propios casos que cumplen y casos aplicables, para el período ${esc(P.label)}.`)
        + table(["Indicador", "Casos que cumplen / aplicables", "Acumulado del período", "Última medición", "Meta", "Estado", "Registros"], indRows)
        + (mesRows.length > 1 ? `<h3>3. Evolución mensual del Indicador Global</h3>` + parr(`Resultado institucional de cada mes del período, considerando todas las unidades con registro.`)
          + table(["Mes", "Casos que cumplen / aplicables", "Cumplimiento", "Unidades", "Estado"], mesRows) : "")
        + `<h3>${mesRows.length > 1 ? 4 : 3}. Resultados por unidad</h3>`
        + parr(`Indicador Global de cada unidad: resultado de la última medición del período, resultado acumulado y variación respecto de la medición anterior.`)
        + table(["Unidad", "Jefatura", "Último mes", "Última medición", "Casos que cumplen / aplicables", "Acumulado", "Variación", "Estado", "Meses con registro"], rows)
        + `<h3>${mesRows.length > 1 ? 5 : 4}. Planes de mejora</h3>` + table(["Unidad", "Estado", "Plazo", "Responsable", "Indicadores"], planRows)
        + `<h3>${mesRows.length > 1 ? 6 : 5}. Nota metodológica</h3>` + metodologia,
      bind: box => box.querySelectorAll("[data-ntr]").forEach(el => el.onchange = () => {
        const c = Object.assign({}, S().getConfig("reporte.nt234.sel", {}) || {}, { [el.dataset.ntr]: el.value }); S().setConfig("reporte.nt234.sel", c); renderReport("nt234", { keepScroll: true }); }),
      excel: { headers: ["Unidad", "Jefatura", "Período", "Valoración de riesgo", "2 medidas indicadas", "2 medidas ejecutadas (Global)", "N° aplicables (Global)", "Meta", "Estado"],
        rows: NTc.registros(q).list.sort((a, b) => a._ym.localeCompare(b._ym) || a.unidad.localeCompare(b.unidad)).map(m => { const g = NTc.valor(m, K.glo);
          return { Unidad: m.unidad, Jefatura: m.jefatura || "", "Período": m._ym, "Valoración de riesgo": pctFmt(NTc.valor(m, K.val).pct), "2 medidas indicadas": pctFmt(NTc.valor(m, K.loc).pct),
            "2 medidas ejecutadas (Global)": g.estado === "na" ? "No aplica" : pctFmt(g.pct), "N° aplicables (Global)": g.den == null ? "" : g.den, Meta: meta + "%", Estado: est(g.pct).label }; }) }
    };
  }

  function repDocumental() {
    const u = ui();
    const docs = S().all("documentos").slice().sort((a, b) => (a.codigo || "").localeCompare(b.codigo || ""));
    const prots = S().all("protocolosEnf");
    const cods = S().all("codigosInternos");
    const anio = new Date().getFullYear(), anioS = String(anio);
    const total = docs.length;
    const vig = d => /vigente/i.test(d.estado || "");
    const proc = d => /borrador|revisi|enviado/i.test(d.estado || "");
    const vb = d => /s[íi]/i.test(d.revisadoUBP || "");
    const ver = d => parseFloat(String(d.version || "1").replace(",", ".")) || 1;
    const fAnio = d => String(d.fecha || d.fechaCreacion || "").slice(0, 4) === anioS;
    const vigentes = docs.filter(vig).length, enProceso = docs.filter(proc).length, conVB = docs.filter(vb).length;
    const pct = (n, t) => t ? Math.round(n / t * 100) : 0;
    // Protocolos de enfermería: próxima revisión según vigencia
    const VM = { "6 meses": 6, "1 año": 12, "2 años": 24, "3 años": 36, "4 años": 48, "5 años": 60 };
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const protInfo = prots.map(r => { const m = VM[r.vigencia]; let d = null, dias = null;
      if (m && r.fecha) { d = new Date(r.fecha); if (!isNaN(d)) { d.setMonth(d.getMonth() + m); dias = Math.round((d - hoy) / 86400000); } else d = null; }
      return { r, d, dias, est: dias == null ? "Sin fecha" : dias < 0 ? "Vencido" : dias <= 90 ? "Por vencer" : "Vigente" }; });
    const pv = k => protInfo.filter(x => x.est === k).length;
    const uni = r => Array.isArray(r.unidad) ? r.unidad.join(", ") : (r.unidad || "—");
    const C = { v: "#2f8a3e", p: "#e0912f", r: "#c62f3b", a: "#176ac0", m: "#7a5cd0" };
    const kpi = (v, l, c, sub) => `<td class="rcg-kpi" style="border-top-color:${c}"><div class="rcg-kpi__v" style="color:${c}">${v}</div><div class="rcg-kpi__l">${esc(l)}</div>${sub ? `<div class="rcg-kpi__d muted">${sub}</div>` : ""}</td>`;
    const kpis = `<table class="rcg-kpis"><tbody><tr>
      ${kpi(total, "Documentos institucionales", C.a, `${docs.filter(fAnio).length} registrados en ${anio}`)}
      ${kpi(vigentes, "Vigentes", C.v, pct(vigentes, total) + "% del total")}
      ${kpi(enProceso, "En proceso", C.p, "Borrador · revisión · enviado")}
      ${kpi(pct(conVB, total) + "%", "Con V°B° UBPC", C.m, `${conVB} de ${total}`)}
    </tr></tbody></table>`;
    // 1. Por tipo
    const tipos = {}; docs.forEach(d => { const t = d.tipo || "Sin tipo"; const o = tipos[t] = tipos[t] || { n: 0, vig: 0, proc: 0, vb: 0, nuevos: 0, act: 0 };
      o.n++; if (vig(d)) o.vig++; if (proc(d)) o.proc++; if (vb(d)) o.vb++; if (fAnio(d)) { if (ver(d) > 1) o.act++; else o.nuevos++; } });
    const tipoRows = Object.keys(tipos).sort((a, b) => tipos[b].n - tipos[a].n).map(t => { const o = tipos[t];
      return [`<strong>${esc(t)}</strong>`, o.n, o.vig, o.proc, o.nuevos, o.act, `${pct(o.vb, o.n)}%`]; });
    if (tipoRows.length) { const T = k => Object.values(tipos).reduce((a, o) => a + o[k], 0);
      tipoRows.push(["<strong>Total</strong>", `<strong>${total}</strong>`, `<strong>${T("vig")}</strong>`, `<strong>${T("proc")}</strong>`, `<strong>${T("nuevos")}</strong>`, `<strong>${T("act")}</strong>`, `<strong>${pct(conVB, total)}%</strong>`]); }
    // 2. Protocolos de enfermería
    const protRows = protInfo.filter(x => x.est !== "Vigente").sort((a, b) => (a.dias == null ? 1e9 : a.dias) - (b.dias == null ? 1e9 : b.dias)).slice(0, 12)
      .map(x => [esc(x.r.codigo || "—"), `<div style="text-align:left">${esc(x.r.nombre || "—")}</div>`, esc(uni(x.r)), x.d ? u.fechaCL(x.d) : "—",
        `<strong style="color:${x.est === "Vencido" ? C.r : x.est === "Por vencer" ? C.p : "#5a6b84"}">${x.est}</strong>`]);
    const protKpis = `<table class="rcg-kpis"><tbody><tr>${kpi(prots.length, "Protocolos de enfermería", C.a)}${kpi(pv("Vigente"), "Vigentes", C.v)}${kpi(pv("Por vencer"), "Por vencer (≤ 90 días)", C.p)}${kpi(pv("Vencido"), "Vencidos", C.r)}</tr></tbody></table>`;
    // 3. Pendientes de V°B°
    const pendVB = docs.filter(d => !vb(d) && !/obsolet/i.test(d.estado || ""));
    const vbRows = pendVB.slice(0, 12).map(d => [esc(d.codigo || "—"), `<div style="text-align:left">${esc(d.nombre || "—")}</div>`, esc(d.tipo || "—"), "v" + esc(d.version || "1"), esc(d.estado || "—")]);
    // 4. Códigos internos del año (trabajo hecho fuera del portal)
    const fam = {}; cods.filter(c => String(c.fecha || "").slice(0, 4) === anioS).forEach(c => { const l = String(c.familiaLabel || c.familia || "Otro").replace(/\s*\(UBPC-\w+\)/, ""); fam[l] = (fam[l] || 0) + 1; });
    const famRows = Object.keys(fam).sort((a, b) => fam[b] - fam[a]).map(k => [`<div style="text-align:left">${esc(k)}</div>`, fam[k]]);
    const body = kpis
      + `<h3 class="rcg-h">1. Producción por tipo de documento</h3>`
      + table(["Tipo", "Total", "Vigentes", "En proceso", `Nuevos ${anio}`, `Actualizados ${anio}`, "Con V°B°"], tipoRows, ["l"])
      + `<h3 class="rcg-h">2. Control de protocolos de enfermería</h3>` + protKpis
      + (protRows.length ? table(["Código", "Protocolo", "Unidad(es)", "Próxima revisión", "Estado"], protRows) : `<p class="muted">Todos los protocolos están vigentes.</p>`)
      + `<h3 class="rcg-h">3. Documentos pendientes de V°B° UBPC</h3>`
      + (vbRows.length ? table(["Código", "Documento", "Tipo", "Versión", "Estado"], vbRows) + (pendVB.length > 12 ? `<p class="rcg-nota">Y ${pendVB.length - 12} más (ver Excel).</p>` : "") : `<p class="muted">Todos los documentos tienen V°B° UBPC.</p>`)
      + `<h3 class="rcg-h">4. Códigos internos emitidos en ${anio}</h3>`
      + (famRows.length ? table(["Tipo de registro", "Códigos"], famRows) : `<p class="muted">Sin códigos internos emitidos este año.</p>`)
      + `<p class="rcg-nota">Nuevos = versión 1; actualizados = versión 2 o superior. Protocolos «por vencer»: revisión dentro de los próximos 90 días según su vigencia.</p>`;
    return {
      titulo: "Reporte de Gestión Documental", periodo: periodoActual(), body, obsTitulo: "5. Observaciones y recomendaciones",
      excel: { headers: ["Código", "Documento", "Tipo", "Versión", "Estado", "V°B° UBPC", "Fecha"],
        rows: docs.map(d => ({ "Código": d.codigo, Documento: d.nombre, Tipo: d.tipo, "Versión": "v" + (d.version || "1"),
          Estado: d.estado, "V°B° UBPC": vb(d) ? "Sí" : "No", Fecha: u.fechaCL(d.fecha) })) }
    };
  }

  function repEvidencia() {
    const edsCient = S().all("edicionesEVI");
    const edsClin = S().all("edicionesEVIClinico");

    // Piezas de evidencia científica (cada edición contiene varias evidencias)
    const piezas = [];
    edsCient.forEach(ed => (ed.evidencias || []).forEach(ev => piezas.push({
      fecha: ed.fechaEnvio, canal: "EVI Científica",
      tipo: (ev.tipo && ev.tipo !== "—") ? ev.tipo : "Sin clasificar",
      titulo: ev.trabajo || "", area: ev.area || "", fuente: ev.autores || "", anio: ev.anio || ""
    })));
    // Evidencia entregada: solo los dos canales de la UBPC (EVI Científica y EVI Clínico)
    const items = piezas
      .concat(edsClin.map(e => ({ fecha: e.fechaEnvio, canal: "EVI Clínico", tipo: "Boletín clínico",
        titulo: "Boletín N.º " + (e.numeroEdicion || "—"), area: e.tema || "", fuente: "", anio: "" })))
      .sort((a, b) => new Date(b.fecha || 0) - new Date(a.fecha || 0));

    const u = ui();
    const total = items.length;
    const pctN = (n, t) => t ? Math.round(n / t * 100) : 0;
    const C = { t: "#0f8f83", c: "#176ac0", e: "#7a5cd0", k: "#e0912f" };
    const bar = (n, max, c) => `<div class="rev-bar"><span style="width:${max && n ? Math.max(3, Math.round(n / max * 100)) : 0}%;background:${c}"></span></div>`;
    const kpi = (v, l, c, sub) => `<td class="rcg-kpi" style="border-top-color:${c}"><div class="rcg-kpi__v" style="color:${c}">${v}</div><div class="rcg-kpi__l">${esc(l)}</div>${sub ? `<div class="rcg-kpi__d muted">${sub}</div>` : ""}</td>`;
    const maxEd = edsCient.reduce((mx, e) => Math.max(mx, Number(e.numeroEdicion) || 0), 0);
    const ym = d => String(d || "").slice(0, 7);
    const now = new Date(), curYM = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
    const anioS = String(now.getFullYear());
    const enAnio = items.filter(i => String(i.fecha || "").slice(0, 4) === anioS).length;
    const kpis = `<table class="rcg-kpis"><tbody><tr>
      ${kpi(total, "Evidencias entregadas", C.t, `${enAnio} en ${anioS}`)}
      ${kpi(piezas.length, "Piezas EVI Científica", C.c, `${edsCient.length} edición(es)${maxEd ? " · última N.º " + maxEd : ""}`)}
      ${kpi(edsClin.length, "Boletines EVI Clínico", C.e, "Boletines clínicos")}
      ${kpi(items.filter(i => ym(i.fecha) === curYM).length, "Entregadas este mes", C.k, "")}
    </tr></tbody></table>`;
    // 1. Mes a mes (últimos 12 meses)
    const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    const meses = []; for (let k = 11; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); meses.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0")); }
    const mrow = meses.map(m => ({ m, ci: piezas.filter(p => ym(p.fecha) === m).length, ed: edsCient.filter(e => ym(e.fechaEnvio) === m).length, cl: edsClin.filter(e => ym(e.fechaEnvio) === m).length }))
      .filter((r, i, arr) => r.ci + r.cl > 0 || arr.slice(0, i).some(x => x.ci + x.cl > 0));
    const maxM = Math.max(1, ...mrow.map(r => r.ci + r.cl));
    const mesRows = mrow.map(r => [`<strong>${MES[Number(r.m.slice(5)) - 1]} ${r.m.slice(0, 4)}</strong>`, r.ci || "—", r.ed || "—", r.cl || "—", `<strong>${r.ci + r.cl}</strong>`, bar(r.ci + r.cl, maxM, C.t)]);
    // 2. Tipo de evidencia científica
    const porTipo = {}; piezas.forEach(p => porTipo[p.tipo] = (porTipo[p.tipo] || 0) + 1);
    const tKeys = Object.keys(porTipo).sort((a, b) => porTipo[b] - porTipo[a]);
    const tipoRows = tKeys.map(t => [`<div style="text-align:left">${esc(t)}</div>`, porTipo[t], pctN(porTipo[t], piezas.length) + "%", bar(porTipo[t], porTipo[tKeys[0]], C.c)]);
    // 3. Áreas / temas (top 10)
    const porArea = {}; items.forEach(i => { const a = (i.area && String(i.area).trim()) ? i.area.trim() : "General / sin área"; porArea[a] = (porArea[a] || 0) + 1; });
    const aKeys = Object.keys(porArea).sort((a, b) => porArea[b] - porArea[a]);
    const areaRows = aKeys.slice(0, 10).map(a => [`<div style="text-align:left">${esc(a)}</div>`, porArea[a], pctN(porArea[a], total) + "%", bar(porArea[a], porArea[aKeys[0]], C.e)]);
    // 4. Últimas evidencias
    const ultRows = items.slice(0, 10).map(i => [u.fechaCL(i.fecha), `<span style="color:${i.canal === "EVI Clínico" ? C.e : C.c};font-weight:700">${esc(i.canal)}</span>`,
      `<div style="text-align:left">${esc(i.titulo || "—")}</div>`, esc(i.area || "—")]);
    const body = kpis
      + `<h3 class="rcg-h">1. Evidencia entregada mes a mes</h3>`
      + table(["Mes", "Piezas EVI Científica", "Ediciones", "Boletines EVI Clínico", "Total", "Volumen"], mesRows, ["l"])
      + `<h3 class="rcg-h">2. Tipo de evidencia científica</h3>`
      + table(["Tipo de evidencia", "Cantidad", "%", "Distribución"], tipoRows)
      + `<h3 class="rcg-h">3. Áreas y temas abordados${aKeys.length > 10 ? " (10 principales)" : ""}</h3>`
      + table(["Área / tema", "Evidencias", "%", "Distribución"], areaRows)
      + `<h3 class="rcg-h">4. Últimas evidencias entregadas</h3>`
      + table(["Fecha", "Canal", "Título", "Área / tema"], ultRows)
      + `<p class="rcg-nota">Incluye los dos canales de la UBPC: EVI Científica (cada edición contiene varias piezas) y EVI Clínico (boletines).</p>`;

    return {
      titulo: "Reporte de Evidencia Entregada", periodo: periodoActual(), body, obsTitulo: "5. Observaciones y recomendaciones",
      excel: {
        headers: ["Fecha", "Canal", "Tipo", "Título", "Área/Tema", "Autores/Fuente", "Año"],
        rows: items.map(i => ({ Fecha: ui().fechaCL(i.fecha), Canal: i.canal, Tipo: i.tipo,
          "Título": i.titulo, "Área/Tema": i.area || "", "Autores/Fuente": i.fuente || "", "Año": i.anio || "" }))
      }
    };
  }

  /* ---------- Reporte: Estado Red Champion HUAP ----------
     Datos del submódulo Red Champion (registro de Champions, bitácora de participación
     y convocatorias). La participación se cuenta sin duplicar bitácora y convocatorias. */
  function repChampion() {
    const u = ui(); const RC = U.rnaoChamp || {};
    const fmtDur = RC.fmtDur || (h => Math.round((h || 0) * 60) + " min");
    const evDe = id => (RC.eventos ? RC.eventos(id) : []);
    const stDe = id => (RC.stats ? RC.stats(id) : { total: 0, horas: 0, ultima: null, dias: null, nivel: "sindatos" });
    const TRANSF = RC.tiposTransferencia || [];
    const C = { t: "#0f8f83", v: "#1f9d55", a: "#e0912f", r: "#c62f3b", s: "#8a97a8", c: "#176ac0", e: "#7a5cd0" };
    const NIV = { activo: ["Activo", C.v], riesgo: ["En riesgo", C.a], inactivo: ["Sin participación (> 120 días)", C.r], sindatos: ["Sin actividad aún", C.s] };
    const champs = S().all("redChampion");
    const red = champs.filter(c => c.estado !== "Inactivo");
    const info = red.map(c => ({ c, s: stDe(c.id), ev: evDe(c.id), as: RC.asistencia ? RC.asistencia(c.id) : null }));
    const nNiv = k => info.filter(x => x.s.nivel === k).length;
    const pct = (n, d) => d ? Math.round(n / d * 100) : null;
    const bar = (n, max, c) => `<div class="rev-bar"><span style="width:${max && n ? Math.max(3, Math.round(n / max * 100)) : 0}%;background:${c}"></span></div>`;
    const kpi = (v, l, c, sub) => `<td class="rcg-kpi" style="border-top-color:${c}"><div class="rcg-kpi__v" style="color:${c}">${v}</div><div class="rcg-kpi__l">${esc(l)}</div>${sub ? `<div class="rcg-kpi__d muted">${sub}</div>` : ""}</td>`;
    const ym = d => String(d || "").slice(0, 7);
    const now = new Date();
    const meses = []; for (let k = 11; k >= 0; k--) { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); meses.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0")); }
    const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    const todos = []; info.forEach(x => x.ev.forEach(e => todos.push(Object.assign({ ch: x.c.id }, e))));
    const ev12 = todos.filter(e => meses.includes(ym(e.fecha)));
    const tr = todos.filter(e => TRANSF.includes(e.tipo)); const tr12 = tr.filter(e => meses.includes(ym(e.fecha)));
    const minTr = tr.reduce((a, e) => a + Math.round((e.horas || 0) * 60), 0);
    const transfieren = new Set(tr.map(e => e.ch)).size;
    const activosRec = nNiv("activo");

    const kpis = `<table class="rcg-kpis"><tbody><tr>
      ${kpi(red.length, "Champions en la red", C.t, `${champs.length - red.length} dado(s) de baja`)}
      ${kpi(activosRec, "Con participación reciente", activosRec ? C.v : C.a, red.length ? `${pct(activosRec, red.length)}% · últimos 60 días` : "")}
      ${kpi(ev12.length, "Participaciones", C.c, `últimos 12 meses · ${fmtDur(ev12.reduce((a, e) => a + (e.horas || 0), 0))}`)}
      ${kpi(fmtDur(minTr / 60), "Transferencia a los equipos", C.e, `${transfieren} de ${red.length} Champion(s) transfieren`)}
    </tr></tbody></table>`;

    // 1. Estado por unidad
    const unidades = [...new Set(red.map(c => (c.unidad || "").trim() || "Sin unidad"))].sort((a, b) => a.localeCompare(b));
    const uniRows = unidades.map(un => { const l = info.filter(x => ((x.c.unidad || "").trim() || "Sin unidad") === un);
      const n = k => l.filter(x => x.s.nivel === k).length; const p = l.reduce((a, x) => a + x.s.total, 0); const pa = pct(n("activo"), l.length);
      return [`<div style="text-align:left"><b>${esc(un)}</b></div>`, l.length, `<b style="color:${C.v}">${n("activo") || "—"}</b>`, n("riesgo") ? `<b style="color:${C.a}">${n("riesgo")}</b>` : "—",
        n("inactivo") ? `<b style="color:${C.r}">${n("inactivo")}</b>` : "—", n("sindatos") || "—", p || "—",
        `<b style="color:${pa >= 70 ? C.v : pa >= 40 ? C.a : C.r}">${pa == null ? "—" : pa + "%"}</b>`]; });
    // 2. Composición
    const cuenta = key => { const m = {}; red.forEach(c => { const k = (c[key] || "").trim() || "Sin especificar"; m[k] = (m[k] || 0) + 1; }); return Object.keys(m).sort((a, b) => m[b] - m[a]).map(k => [k, m[k]]); };
    const compTabla = (tit, arr, c) => { const mx = arr.length ? arr[0][1] : 1; return table([tit, "Champions", "%", "Distribución"], arr.map(([k, n]) => [`<div style="text-align:left">${esc(k)}</div>`, n, pct(n, red.length) + "%", bar(n, mx, c)])); };
    // 3. Mes a mes
    const mrow = meses.map(m => { const l = todos.filter(e => ym(e.fecha) === m);
      return { m, b: l.filter(e => e.origen === "bitacora").length, cv: l.filter(e => e.origen === "convocatoria").length, ch: new Set(l.map(e => e.ch)).size, h: l.reduce((a, e) => a + (e.horas || 0), 0),
        t: l.filter(e => TRANSF.includes(e.tipo)).reduce((a, e) => a + (e.horas || 0), 0) }; })
      .filter((r, i, arr) => r.b + r.cv > 0 || arr.slice(0, i).some(x => x.b + x.cv > 0));
    const maxM = Math.max(1, ...mrow.map(r => r.b + r.cv));
    const mesRows = mrow.map(r => [`<strong>${MES[Number(r.m.slice(5)) - 1]} ${r.m.slice(0, 4)}</strong>`, r.b || "—", r.cv || "—", `<strong>${r.b + r.cv || "—"}</strong>`, r.ch || "—", r.h ? fmtDur(r.h) : "—", r.t ? fmtDur(r.t) : "—", bar(r.b + r.cv, maxM, C.c)]);
    // 4. Transferencia por tipo
    const porTipo = {}; tr.forEach(e => { porTipo[e.tipo] = (porTipo[e.tipo] || 0) + (e.horas || 0); });
    const tKeys = Object.keys(porTipo).sort((a, b) => porTipo[b] - porTipo[a]); const totT = tKeys.reduce((a, k) => a + porTipo[k], 0);
    const tipoRows = tKeys.map(k => [`<div style="text-align:left">${esc(k)}</div>`, tr.filter(e => e.tipo === k).length, fmtDur(porTipo[k]), (pct(porTipo[k], totT) || 0) + "%", bar(porTipo[k], porTipo[tKeys[0]], C.e)]);
    // 5. Seguimiento
    const seg = info.filter(x => x.s.nivel !== "activo").sort((a, b) => (b.s.dias == null ? 1e9 : b.s.dias) - (a.s.dias == null ? 1e9 : a.s.dias));
    const segRows = seg.slice(0, 20).map(x => { const n = NIV[x.s.nivel] || NIV.sindatos;
      return [`<div style="text-align:left"><b>${esc(x.c.nombre || "—")}</b></div>`, esc(x.c.unidad || "—"), esc(x.c.estamento || "—"), x.s.ultima ? u.fechaCL(x.s.ultima.toISOString()) + ` <span class="muted">(${x.s.dias} d)</span>` : "—",
        `<b style="color:${n[1]}">${n[0]}</b>`]; });

    const body = kpis
      + `<h3 class="rcg-h">1. Estado de la red por unidad</h3>`
      + (uniRows.length ? table(["Unidad", "Champions", "Activos", "En riesgo", "Sin participación", "Sin actividad aún", "Participaciones", "% activos"], uniRows, ["l"]) : `<p class="muted">Sin Champions registrados.</p>`)
      + `<h3 class="rcg-h">2. Composición de la red</h3>`
      + (red.length ? `<table class="rcg-two"><tbody><tr><td>${compTabla("Estamento", cuenta("estamento"), C.c)}</td><td>${compTabla("Jornada", cuenta("turno"), C.t)}</td></tr></tbody></table>` : `<p class="muted">Sin datos para el período.</p>`)
      + `<h3 class="rcg-h">3. Participación mes a mes</h3>`
      + (mesRows.length ? table(["Mes", "Bitácora", "Convocatorias", "Total", "Champions", "Tiempo", "Transferencia", "Volumen"], mesRows, ["l"]) : `<p class="muted">Sin datos para el período.</p>`)
      + `<h3 class="rcg-h">4. Transferencia a los equipos</h3>`
      + (tipoRows.length ? table(["Tipo de actividad", "Actividades", "Tiempo", "%", "Distribución"], tipoRows) : `<p class="muted">Sin actividades de transferencia registradas.</p>`)
      + `<h3 class="rcg-h">5. Champions que requieren seguimiento</h3>`
      + (segRows.length ? table(["Champion", "Unidad", "Estamento", "Última participación", "Estado"], segRows, ["l"]) + (seg.length > 20 ? `<p class="muted">y ${seg.length - 20} más.</p>` : "") : `<p class="muted">Todos los Champions tienen participación reciente.</p>`);

    return {
      titulo: "Estado Red Champion HUAP", periodo: periodoActual(), body, obsTitulo: "6. Observaciones y recomendaciones",
      excel: {
        headers: ["Champion", "Unidad", "Estamento", "Jornada", "Guía", "Estado en la red", "Participaciones", "Tiempo", "Transferencia", "Última participación", "Asistencia a convocatorias"],
        rows: champs.map(c => { const s = stDe(c.id); const ev = evDe(c.id); const as = RC.asistencia ? RC.asistencia(c.id) : null;
          return { Champion: c.nombre || "", Unidad: c.unidad || "", Estamento: c.estamento || "", Jornada: c.turno || "", "Guía": c.guia || "",
            "Estado en la red": c.estado === "Inactivo" ? "Dado de baja" : (NIV[s.nivel] || NIV.sindatos)[0], Participaciones: s.total, Tiempo: fmtDur(s.horas),
            Transferencia: fmtDur(ev.filter(e => TRANSF.includes(e.tipo)).reduce((a, e) => a + (e.horas || 0), 0)),
            "Última participación": s.ultima ? u.fechaCL(s.ultima.toISOString()) : "", "Asistencia a convocatorias": as && as.tasa != null ? `${as.asistio}/${as.convocado} (${as.tasa}%)` : "" }; })
      }
    };
  }

  /* ---------- Reporte: Vigilancia epidemiológica de LPP ----------
     Mismo contenido que el registro de LPP (módulo NT 234 · Epidemiología), con el
     formato común de los reportes. Solo registros validados. */
  // Informe institucional NT 234 (A4): documento propio con su encabezado,
  // observaciones y firmas; antes vivía como pestaña del módulo NT 234.
  function repNT234A4() {
    const N = U.ntInforme;
    if (!N || !N.opciones) return { titulo: "Informe institucional NT 234", periodo: "", body: ui().empty("Módulo NT 234 no disponible.", "", "🛡️"), raw: true };
    if (!document.getElementById("nt-inf-style")) { const st = document.createElement("style"); st.id = "nt-inf-style"; st.textContent = N.css; document.head.appendChild(st); }
    const op = N.opciones();
    const cfg = S().getConfig("reporte.nt234a4.sel", {}) || {};
    const tipo = cfg.tipo === "anual" ? "anual" : cfg.tipo === "mes" ? "mes" : "trim";
    const lista = tipo === "mes" ? N.periodos().filter(p => /^\d{4}-\d{2}/.test(p)) : op[tipo];
    const clave = lista.indexOf(cfg[tipo]) >= 0 ? cfg[tipo] : (lista[lista.length - 1] || "");
    const lab = k => tipo === "anual" ? "Año " + k : tipo === "mes" ? N.periodoLabel(k).replace(/^./, c => c.toUpperCase()) : N.trimLabel(k);
    const inner = clave ? (tipo === "anual" ? N.anual(clave) : tipo === "mes" ? N.inner(clave) : N.trimestral(clave)) : null;
    const barra = `<div class="rcg-sel no-print" style="display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;margin-bottom:.6rem">
        <label>Informe: <select class="input input--sm" data-nta-tipo style="max-width:230px"><option value="mes"${tipo === "mes" ? " selected" : ""}>Mensual</option><option value="trim"${tipo === "trim" ? " selected" : ""}>Comparativo trimestral</option><option value="anual"${tipo === "anual" ? " selected" : ""}>Anual de cumplimiento</option></select></label>
        ${lista.length ? `<label>${tipo === "anual" ? "Año" : tipo === "mes" ? "Mes" : "Trimestre"}: <select class="input input--sm" data-nta-per style="max-width:260px">${lista.slice().reverse().map(k => `<option value="${esc(k)}"${k === clave ? " selected" : ""}>${esc(lab(k))}</option>`).join("")}</select></label>` : ""}
        <button class="btn btn--ghost btn--sm" data-nta-datos>✏️ Responsable, resolución y meta</button></div>`;
    return {
      titulo: tipo === "anual" ? "Informe anual de cumplimiento NT 234" : tipo === "mes" ? "Informe mensual NT 234" : "Informe comparativo trimestral NT 234", periodo: clave ? lab(clave) : "", raw: true,
      body: barra + (inner ? `<div class="informe-a4">${inner}</div>` : ui().empty("Sin datos para el informe.", "Registra el cumplimiento por unidad o la epidemiología de LPP primero.", "🖨️")),
      bind: box => {
        const guardar = ch => { const c = Object.assign({}, S().getConfig("reporte.nt234a4.sel", {}) || {}, ch); S().setConfig("reporte.nt234a4.sel", c); renderReport("nt234a4", { keepScroll: true }); };
        const t = box.querySelector("[data-nta-tipo]"); if (t) t.onchange = () => guardar({ tipo: t.value });
        const s2 = box.querySelector("[data-nta-per]"); if (s2) s2.onchange = () => guardar({ [tipo]: s2.value });
        const d = box.querySelector("[data-nta-datos]");
        if (d) d.onclick = () => N.editDatos(() => renderReport("nt234a4", { keepScroll: true }), { sinObs: true });
        const ob = box.querySelector("#nt-obs");
        if (ob) ob.addEventListener("blur", () => { S().setConfig(ob.dataset.obsKey || "nt234.observaciones", ob.innerText.trim()); ui().toast("Guardado", "ok"); });
      }
    };
  }

  function repLPP() {
    const E = U.lppEpi;
    if (!E || !E.informeCuerpo) return { titulo: "Vigilancia epidemiológica de LPP", periodo: "", body: `<p class="muted">El módulo de LPP no está disponible.</p>` };
    const G = E.G || { mes: "Mes", trim: "Trimestre", sem: "Semestre", anio: "Año" };
    const sel = Object.assign({ g: "mes", key: null, unidad: "Todas" }, S().getConfig("reporte.lpp.sel", {}) || {});
    if (!G[sel.g]) sel.g = "mes";
    const op = E.opcionesInforme(sel.g);
    if (!op.keys.some(x => x.k === sel.key)) sel.key = op.keys.length ? op.keys[0].k : null;
    if (sel.unidad !== "Todas" && !op.unidades.includes(sel.unidad)) sel.unidad = "Todas";
    const selector = `<div class="rcg-sel no-print">
      <label>Agrupar por<select class="select" data-lpp-g>${Object.keys(G).map(k => `<option value="${k}"${k === sel.g ? " selected" : ""}>${esc(G[k])}</option>`).join("")}</select></label>
      <label>Período<select class="select" data-lpp-k>${op.keys.map(x => `<option value="${esc(x.k)}"${x.k === sel.key ? " selected" : ""}>${esc(x.l)}</option>`).join("") || "<option>Sin registros validados</option>"}</select></label>
      <label>Unidad<select class="select" data-lpp-u><option value="Todas">Institucional (todas)</option>${op.unidades.map(x => `<option${x === sel.unidad ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label></div>`;
    const cuerpo = sel.key ? E.informeCuerpo(sel) : "";
    const lbl = sel.key ? (op.keys.find(x => x.k === sel.key) || {}).l : "";
    const ckey = `epi.informe.conclusiones.${sel.g}.${sel.key}.${sel.unidad}`;
    const concl = S().getConfig(ckey, "");
    const body = selector + (cuerpo ? `<div class="lpp-rep">${cuerpo}</div>` : `<p class="muted">Sin registros validados de LPP.</p>`)
      + `<h3 class="rcg-h">8. Conclusiones</h3><p class="muted no-print" style="margin:.1rem 0 .4rem;font-size:12px">Escribe aquí las conclusiones de ${esc(lbl || "este período")}. Se guardan solas por período y unidad, y aparecen en el PDF / Word.</p>${RICH_BAR}<div class="rep-concl rcg-ana__b" contenteditable="true" data-rich data-concl="${esc(ckey)}" data-ph="Escribe aquí…">${richRender(concl)}</div>`;
    return {
      titulo: "Informe de vigilancia de LPP", periodo: (lbl || "—") + " · " + (sel.unidad === "Todas" ? "Institucional" : sel.unidad), body,
      excelFn: () => E.exportarSel(sel),
      bind: box => {
        const set = o => { S().setConfig("reporte.lpp.sel", Object.assign({}, sel, o)); renderReport("lpp", { keepScroll: true }); };
        const g = box.querySelector("[data-lpp-g]"), k = box.querySelector("[data-lpp-k]"), un = box.querySelector("[data-lpp-u]");
        if (g) g.onchange = () => set({ g: g.value, key: null });
        if (k) k.onchange = () => set({ key: k.value });
        if (un) un.onchange = () => set({ unidad: un.value });
      }
    };
  }

  function periodoActual() {
    const y = new Date().getFullYear();
    return y + (new Date().getMonth() < 6 ? "-S1" : "-S2");
  }

  /* ---------- Reporte: Capacidad Operativa y Producción de la UBPC ---------- */
  // Índice de Capacidad Operativa: mismo resultado que la vista del indicador,
  // con el formato común de los reportes (encabezado, secciones, observaciones y firma).
  function repICO() {
    const api = U.icoApi || {};
    const recs = api.ordenados ? api.ordenados() : [];
    const last = recs.length ? recs[recs.length - 1] : null;
    const D = last && api.decision ? api.decision(last) : null;
    const J = api.justificacion ? api.justificacion() : null;
    const HEX = { ok: "#2f8a3e", warn: "#d98514", danger: "#c62f3b" };
    const perL = last ? api.periodoLabel(last.periodo) : "—";
    if (!D) return { titulo: "Índice de Capacidad Operativa UBPC", periodo: "—", body: `<p class="muted">Aún no hay registros mensuales. Regístralos en Indicadores → Capacidad Operativa.</p>` };
    const col = HEX[D.nivel], jcol = J ? HEX[J.nivel] : "#5a6b84";
    const max = Math.max(D.demanda, D.base) || 1;
    const pc = v => Math.max(1, Math.round(v / max * 100));
    const barra = (lab, cells) => `<tr><td class="rico-l">${lab}</td><td class="rico-tc"><table class="rico-bar"><tr>${cells}</tr></table></td></tr>`;
    const resto = w => w < 100 ? `<td style="width:${100 - w}%"></td>` : "";
    const wOk = pc(Math.min(D.demanda, D.base)), wOv = D.falta ? pc(D.falta) : 0;
    const barras = `<table class="rico-bars"><tbody>
        ${barra("Tienes", `<td class="rico-b" style="width:${pc(D.base)}%;background:#12b5a5">${D.base} h</td>${resto(pc(D.base))}`)}
        ${barra("Trabajo", `<td class="rico-b" style="width:${wOk}%;background:#5d7fa8">${D.demanda} h</td>${wOv ? `<td class="rico-b rico-b--ov" style="width:${wOv}%">+${D.falta} h</td>` : ""}${resto(wOk + wOv)}`)}
      </tbody></table>
      <div class="rico-res" style="color:${col}">${D.falta ? `Faltan <b>${D.falta} h</b> en el mes` : `Sobran <b>${D.sobra} h</b> en el mes`} <span>· ${D.pct}% del tiempo técnico</span></div>
      <div class="rico-jor">Jornada ${D.jornada} h = <b>${D.base} h técnicas (${D.pctTec}%)</b> + ${D.coord} h coordinación (${100 - D.pctTec}%)</div>`;
    const it = (ok, t) => `<div class="rico-it"><b style="color:${ok ? jcol : "#a3afbe"}">${ok ? "✔" : "—"}</b> ${t}</div>`;
    const dec = J ? `<div class="rico-q">¿Se justifica un/a Referente Técnico?</div>
        <div class="rico-a" style="color:${jcol}">${J.cumple >= 2 ? "SÍ" : J.cumple === 1 ? "AÚN NO" : "NO"}</div>
        <div class="rico-s">${J.cumple} de 3 criterios</div>
        ${it(J.c1, `Sobrecarga en ${J.sobre} de ${J.n6} meses`)}${it(J.c2, `Faltan ${J.gapProm} h al mes (prom.)`)}${it(J.c3, `${J.audPend12 + J.pendientes} tarea(s) sin hacer`)}
` : "";
    const ult = recs.slice(-6);
    const rows = ult.map(r => { const d = api.decision(r); return [esc(api.periodoLabel(r.periodo)), d.demanda + " h", d.base + " h",
      `<strong style="color:${d.falta ? "#c62f3b" : "#2f8a3e"}">${d.falta ? "Faltan " + d.falta + " h" : "Sobran " + d.sobra + " h"}</strong>`, `<strong style="color:${HEX[d.nivel]}">${d.pct}%</strong>`]; });
    const body = `<h3 class="rcg-h">1. Resultado del mes · ${esc(perL)}</h3>
      <table class="rico-grid"><tbody><tr><td class="rico-box">${barras}</td><td class="rico-dec" style="border-top-color:${jcol}">${dec}</td></tr></tbody></table>
      <h3 class="rcg-h">2. Evolución de los últimos meses</h3>
      ${table(["Mes", "Trabajo técnico", "Horas técnicas", "Diferencia", "% del tiempo técnico"], rows, ["l", "c", "c", "c", "c"])}
      ${J ? `<h3 class="rcg-h">3. Fundamento</h3><ul class="rico-ul">${api.justTexto(J).split("\n").map(l => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
      <p class="rcg-nota">Cálculo: trabajo técnico del mes ÷ horas técnicas (${D.pctTec}% de la jornada; el resto es coordinación) × 100.</p>`;
    return {
      titulo: "Índice de Capacidad Operativa UBPC", periodo: perL, body, obsTitulo: (J ? "4" : "3") + ". Observaciones y recomendaciones",
      excel: { headers: ["Mes", "Trabajo técnico (h)", "Horas técnicas (h)", "Diferencia (h)", "% del tiempo técnico"],
        rows: ult.map(r => { const d = api.decision(r); return { "Mes": api.periodoLabel(r.periodo), "Trabajo técnico (h)": d.demanda, "Horas técnicas (h)": d.base, "Diferencia (h)": d.base - d.demanda, "% del tiempo técnico": d.pct }; }) }
    };
  }

  function repCapacidadProduccion() {
    const api = U.icoApi || {};
    const recs = api.ordenados ? api.ordenados() : [];
    const last = recs.length ? recs[recs.length - 1] : null;
    const nowYM = (() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); })();
    const per = last ? last.periodo : nowYM;
    const perLabel = api.periodoLabel ? api.periodoLabel(per) : per;
    const pct = (last && api.index) ? api.index(last) : null;
    const est = api.estado ? api.estado(pct) : { l: "—", c: "#5a6b66" };
    const D = (last && api.decision) ? api.decision(last) : null;
    const ev = api.evidencia ? api.evidencia() : { pend: 0, venc: 0, cob: 0, totalUn: 0, actNow: 0, avgResp: null };
    const fte = api.fteFmt || (n => (Math.round(n * 10) / 10).toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
    const estim = api.estimar ? api.estimar(per) : { items: [], total: 0 };

    const kpis = kpiRow([
      { v: pct == null ? "—" : pct + "%", l: "Índice de capacidad (% de una enfermera)" },
      { v: D ? fte(D.reqR) : "—", l: "Trabajo del mes (en enfermeras)" },
      { v: D ? (D.requiere ? "Sí" : "No") : "—", l: "¿Se requiere otra EU?" },
      { v: ev.actNow || 0, l: "Actividades registradas en el mes" }
    ]);

    const capTexto = D
      ? `<p class="narrativo">${D.detalle} <strong>Veredicto: ${esc(D.verdict)}.</strong></p>`
      : `<p class="muted">Aún no hay registro mensual del Índice de Capacidad Operativa. Regístralo en el módulo de Indicadores → Índice de Capacidad Operativa.</p>`;
    const evidTxt = `<p class="muted" style="font-size:12.5px">Respaldo operativo del mes: <strong>${ev.pend}</strong> solicitud(es) pendiente(s)${ev.avgResp != null ? ` (respuesta prom. ${ev.avgResp} días)` : ""}, <strong>${ev.venc}</strong> compromiso(s) vencido(s), cobertura de <strong>${ev.cob}/${ev.totalUn}</strong> unidades.</p>`;

    const evoRows = recs.map(r => {
      const p = api.index(r); const e = api.estado(p);
      const base = Number(r.horas) || 0; const reqR = base > 0 ? Math.round(Number(r.demanda) / base * 10) / 10 : null;
      return [esc(api.periodoLabel(r.periodo)), Number(r.demanda) + " h", Number(r.horas) + " h", p == null ? "—" : p + "%", reqR == null ? "—" : fte(reqR), esc(e.l)];
    });

    const estTotal = estim.total;
    const icoDem = last ? Number(last.demanda) : null;
    const prodRows = estim.items.map(i => [esc(i.lab), i.n, i.w + " h", (Math.round(i.n * i.w * 10) / 10) + " h"]);
    prodRows.push(["<strong>Total estimado desde la actividad</strong>", "<strong>" + estim.items.reduce((a, i) => a + i.n, 0) + "</strong>", "", "<strong>" + estTotal + " h</strong>"]);
    const fuenteProd = `<p class="muted" style="font-size:12.5px">Cuenta la actividad registrada en los módulos de <strong>Solicitudes técnicas, Reuniones, Capacitaciones y Monitoreo/auditorías</strong> con fecha dentro de ${esc(perLabel)}, por el tiempo promedio de cada una (ajustable en Indicadores → Índice de Capacidad Operativa → Parámetros).</p>`;
    let reconc = "";
    if (icoDem != null && Math.abs(icoDem - estTotal) > 0.5) {
      reconc = `<p class="muted" style="font-size:12.5px;border-left:3px solid #e0912f;padding-left:.6rem;margin-top:.3rem">⚠️ La <strong>demanda usada en el índice</strong> de ${esc(perLabel)} es <strong>${icoDem} h</strong>, distinta del total estimado (${estTotal} h). ${estTotal === 0 ? "No hay actividad con fecha en ese mes en esos módulos, por eso el desglose sale en 0: la demanda se ingresó directamente en el índice." : "La demanda del índice se ingresó o estimó por separado."} Para que coincidan, registra la actividad del mes en sus módulos, o en el Índice de Capacidad Operativa usa <strong>“Recalcular … con la actividad del portal”</strong>.</p>`;
    }

    // Programa de Fortalecimiento · difusión de evidencia (EVI Científica + Clínico).
    const eviCient = S().all("edicionesEVI");
    const eviClin = S().all("edicionesEVIClinico");
    const maxEd = eviCient.reduce((mx, e) => Math.max(mx, Number(e.numeroEdicion) || 0), 0);
    const eviMes = eviCient.filter(e => String(e.periodo || e.fecha || "").slice(0, 7) === per).length
      + eviClin.filter(e => String(e.periodo || e.fecha || "").slice(0, 7) === per).length;
    const docsVig = S().all("documentos").filter(d => /vigente/i.test(d.estado || "")).length;

    const body = kpis
      + `<h3>Capacidad operativa · ${esc(perLabel)}</h3>` + capTexto + evidTxt
      + `<h3>Evolución de la capacidad (demanda vs. una enfermera)</h3>`
      + `<p class="muted" style="font-size:12.5px">"1 enfermera" = las horas que una EU trabaja al mes. Bajo 100% una persona basta; sobre 100% el trabajo la supera.</p>`
      + table(["Mes", "Trabajo (h)", "1 enfermera (h)", "% de una", "En enfermeras", "Estado"], evoRows, ["l", "c", "c", "c", "c", "l"])
      + `<h3>Producción de la UBPC · ${esc(perLabel)}</h3>`
      + fuenteProd
      + table(["Actividad", "Cantidad", "Tiempo c/u", "Tiempo total"], prodRows, ["l", "c", "c", "c"])
      + reconc
      + `<h3>Difusión de evidencia y cobertura · Programa de Fortalecimiento</h3>`
      + `<p class="muted" style="font-size:12.5px">Resultado del Programa de Fortalecimiento: <strong>EVI Evidencia Científica</strong> (ediciones difundidas), <strong>EVI Clínico</strong> (boletines), unidades con actividad en el mes y documentos vigentes.</p>`
      + kpiRow([
        { v: maxEd ? "N.º " + maxEd : eviCient.length, l: "EVI Científica · última edición" },
        { v: eviCient.length, l: "Ediciones EVI Científica (total)" },
        { v: eviClin.length, l: "Boletines EVI Clínico (total)" },
        { v: eviMes, l: "Evidencia difundida este mes" }
      ])
      + kpiRow([
        { v: ev.cob + " / " + ev.totalUn, l: "Unidades con actividad en el mes" },
        { v: docsVig, l: "Documentos vigentes (acumulado)" }
      ]);

    return {
      titulo: "Capacidad Operativa y Producción · UBPC",
      periodo: perLabel,
      filtros: "",
      body,
      excel: {
        headers: ["Actividad", "Cantidad", "Tiempo c/u (h)", "Tiempo total (h)"],
        rows: estim.items.map(i => ({ Actividad: i.lab, Cantidad: i.n, "Tiempo c/u (h)": i.w, "Tiempo total (h)": Math.round(i.n * i.w * 10) / 10 }))
      }
    };
  }

  /* ---------- Rondas Clínicas UBPC (Pilar 1 · Mejora continua) ----------
     Se alimenta solo del módulo de Rondas Clínicas (colección rondasClinicas):
     no crea ni copia registros. Dos modos: consolidado e individual. */
  function rondasPeriodo(sel) {
    const tipo = PER_TIPOS[sel.tipo] ? sel.tipo : "mes";
    const actual = perActual(tipo);
    const per = sel.start != null && sel.tipo === tipo && sel.start <= actual.start ? perDe(tipo, sel.start) : actual;
    return { tipo, actual, per };
  }
  // Datos agregados de un conjunto de rondas (para el reporte, el consolidado y el Informe Anual)
  function rondasAgregado(list) {
    const A = U.rondas.api, arr = A.arr;
    const cs = []; list.forEach(r => arr(r.compromisos).forEach(c => cs.push(Object.assign({ ronda: r }, c))));
    const cnt = (getter, excl) => { const m = new Map(); list.forEach(r => getter(r).forEach(x => { if (!x || (excl && excl.includes(x))) return; m.set(x, (m.get(x) || 0) + 1); })); return [...m.entries()].map(([l, v]) => ({ l, v })).sort((a, b) => b.v - a.v); };
    const compr = {}; A.COMPR.concat(["Sin evaluar"]).forEach(k => compr[k] = 0); list.forEach(r => compr[A.comprDe(r)]++);
    const evC = list.length - compr["Sin evaluar"];
    return {
      n: list.length, func: list.reduce((n, r) => n + (Number(r.funcionarios) || 0), 0),
      unidades: [...new Set(list.map(r => r.unidad).filter(Boolean))].sort(),
      practicas: cnt(r => [A.practicaDe(r)]), temas: cnt(r => A.conOtro(r.temas, r.temasOtro)),
      barreras: cnt(r => A.conOtro(r.barreras, r.barrerasOtro), [A.SIN_BAR]), facilitadores: cnt(r => A.conOtro(r.facilitadores, r.facilitadoresOtro)),
      interv: cnt(r => A.conOtro(r.intervenciones, r.intervencionesOtro)),
      retro: list.filter(r => arr(r.intervenciones).includes("Retroalimentación")).length,
      compr, evC, pAdec: evC ? Math.round(compr["Adecuada"] / evC * 100) : null,
      cs, cerr: cs.filter(c => c.estado === "Cerrado").length, proc: cs.filter(c => c.estado === "En proceso").length,
      pend: cs.filter(c => (c.estado || "Pendiente") === "Pendiente").length, venc: cs.filter(A.vencido).length,
      pCump: cs.length ? Math.round(cs.filter(c => c.estado === "Cerrado").length / cs.length * 100) : null,
      res: A.RESULTADOS.map(k => ({ l: k, v: cs.filter(c => (c.resultado || "Pendiente de evaluación") === k).length, c: A.RES_C[k] }))
    };
  }
  const semaf = (k, txt) => { const C = (U.rondas && U.rondas.api.COMPR_C) || {}; const c = C[k] || "#8a94a6";
    return `<span style="display:inline-block;padding:1px 8px;border-radius:10px;background:${c};color:#fff;font-weight:700;font-size:9pt;white-space:nowrap">● ${esc(txt || k)}</span>`; };
  const semafDist = compr => ["Adecuada", "Parcial", "Insuficiente"].filter(k => compr[k]).map(k => semaf(k, k + " " + compr[k])).join(" ") || '<span class="muted">Sin evaluar</span>';
  function repRondas() {
    if (!U.rondas || !U.rondas.api) return { titulo: "Rondas Clínicas UBPC", periodo: "", body: `<p class="muted">El módulo de Rondas Clínicas no está disponible.</p>` };
    const A = U.rondas.api, arr = A.arr;
    const sel = Object.assign({ modo: "consolidado", tipo: "mes", start: null, unidad: "Todas", practica: "Todas", id: "" }, S().getConfig("reporte.rondas.sel", {}) || {});
    const { tipo, actual, per } = rondasPeriodo(sel);
    const todas = A.all();
    const filtro = (r, p) => A.dia(r) && enPer(A.dia(r), p) && (sel.unidad === "Todas" || r.unidad === sel.unidad) && (sel.practica === "Todas" || A.practicaDe(r) === sel.practica);
    const list = todas.filter(r => filtro(r, per));
    const opts = []; for (let k = 0; k < (tipo === "mes" ? 24 : tipo === "trim" ? 12 : tipo === "sem" ? 8 : 5); k++) { const p = perPrev(actual, k); opts.push(`<option value="${p.start}" ${p.start === per.start ? "selected" : ""}>${esc(perLabel(p))}</option>`); }
    const unis = [...new Set(todas.map(r => r.unidad).filter(Boolean))].sort(), pracs = [...new Set(todas.map(A.practicaDe))].sort();
    if (sel.modo === "individual" && !list.some(r => r.id === sel.id)) sel.id = list.length ? list[0].id : "";
    const selector = `<div class="rcg-sel no-print">
      <label>Informe<select class="select" data-rr="modo"><option value="consolidado"${sel.modo === "consolidado" ? " selected" : ""}>Consolidado</option><option value="individual"${sel.modo === "individual" ? " selected" : ""}>Individual (una ronda)</option></select></label>
      <label>Tipo de período<select class="select" data-rr="tipo">${Object.keys(PER_TIPOS).map(t => `<option value="${t}" ${t === tipo ? "selected" : ""}>${PER_TIPOS[t].l}</option>`).join("")}</select></label>
      <label>Período<select class="select" data-rr="start">${opts.join("")}</select></label>
      <label>Unidad<select class="select" data-rr="unidad"><option value="Todas">Todas</option>${unis.map(u => `<option${u === sel.unidad ? " selected" : ""}>${esc(u)}</option>`).join("")}</select></label>
      <label>Buena práctica<select class="select" data-rr="practica"><option value="Todas">Todas</option>${pracs.map(u => `<option${u === sel.practica ? " selected" : ""}>${esc(u)}</option>`).join("")}</select></label>
      ${sel.modo === "individual" ? `<label>Ronda<select class="select" data-rr="id">${list.map(r => `<option value="${esc(r.id)}"${r.id === sel.id ? " selected" : ""}>${esc(A.fd(r.fecha) + " · " + (r.unidad || "") + " · " + (r.codigo || ""))}</option>`).join("") || "<option>Sin rondas en el período</option>"}</select></label>` : ""}</div>`;
    const filtrosTxt = [sel.unidad !== "Todas" ? sel.unidad : "", sel.practica !== "Todas" ? sel.practica : ""].filter(Boolean).join(" · ");
    const bind = box => box.querySelectorAll("[data-rr]").forEach(el => el.onchange = () => {
      const o = Object.assign({}, sel, { [el.dataset.rr]: el.dataset.rr === "start" ? Number(el.value) : el.value });
      if (el.dataset.rr === "tipo") o.start = null;
      S().setConfig("reporte.rondas.sel", o); renderReport("rondas", { keepScroll: true }); });
    const lst = (l, o) => esc(A.conOtro(l, o).join(", ") || "—");
    const excelRows = list.map(r => ({ "Código": r.codigo || "", Fecha: A.fh(r.fecha), Unidad: r.unidad || "", "Buena práctica": A.practicaDe(r), Profesional: r.profesional || "",
      Funcionarios: r.funcionarios, Temas: A.conOtro(r.temas, r.temasOtro).join(", "), Barreras: A.conOtro(r.barreras, r.barrerasOtro).join(", "),
      Intervenciones: A.conOtro(r.intervenciones, r.intervencionesOtro).join(", "), "Comprensión": A.comprDe(r), Compromisos: arr(r.compromisos).length,
      "Compromisos cerrados": arr(r.compromisos).filter(c => c.estado === "Cerrado").length }));
    const excel = { headers: Object.keys(excelRows[0] || { "Código": "" }), rows: excelRows };

    /* ----- Individual ----- */
    if (sel.modo === "individual") {
      const r = list.find(x => x.id === sel.id);
      if (!r) return { titulo: "Informe individual de Ronda Clínica", periodo: perLabel(per), filtros: filtrosTxt, body: selector + `<p class="muted">Sin rondas registradas en el período seleccionado.</p>`, bind, excel };
      const fila = (l, v) => `<tr><th style="width:30%;text-align:left">${esc(l)}</th><td style="text-align:left">${v}</td></tr>`;
      const cs = arr(r.compromisos);
      const body = selector + `<h3 class="rcg-h">1. Identificación de la ronda</h3>
        <table class="rep-tbl"><tbody>${fila("Código", esc(r.codigo || "—"))}${fila("Fecha y hora", esc(A.fh(r.fecha)))}${fila("Unidad clínica", "<b>" + esc(r.unidad || "—") + "</b>")}
        ${fila("Programa · buena práctica evaluada", esc(A.practicaDe(r)))}${fila("Profesional responsable", esc(r.profesional || "—"))}${fila("Funcionarios abordados", esc(String(r.funcionarios ?? "—")))}
        ${fila("Motivo", esc(A.conOtro([r.motivo], r.motivoOtro)[0] || "—"))}</tbody></table>
        <h3 class="rcg-h">2. Buenas prácticas y temas abordados</h3><p>${lst(r.temas, r.temasOtro)}</p>
        <h3 class="rcg-h">3. Hallazgos y barreras identificadas</h3>
        <table class="rep-tbl"><tbody>${fila("Barreras", lst(r.barreras, r.barrerasOtro))}${fila("Facilitadores", lst(r.facilitadores, r.facilitadoresOtro))}${fila("Observaciones", esc(r.observaciones || "—"))}</tbody></table>
        <h3 class="rcg-h">4. Comprensión del personal</h3><p>${semaf(A.comprDe(r))}</p>
        <h3 class="rcg-h">5. Intervenciones y retroalimentación realizadas</h3><p>${lst(r.intervenciones, r.intervencionesOtro)}</p>
        <h3 class="rcg-h">6. Compromisos de mejora, responsables y plazos</h3>
        ${cs.length ? table(["Barrera", "Acción comprometida", "Responsable", "Plazo", "Estado", "Resultado"], cs.map(c => [esc(c.barrera), esc(c.accion), esc(c.responsable), esc(A.fd(c.fechaSeg)),
          `<span style="color:${A.vencido(c) ? "#c62f3b" : c.estado === "Cerrado" ? "#1f9d57" : "#b86e12"};font-weight:700">${esc(A.vencido(c) ? "Vencido" : c.estado || "Pendiente")}</span>`, esc(c.resultado || "Pendiente de evaluación")]), ["l", "l", "l", "c", "c", "c"]) : ""}
        ${cs.length ? "" : '<p class="muted">La ronda no requirió compromisos de seguimiento.</p>'}`;
      return { titulo: "Informe individual de Ronda Clínica", periodo: A.fh(r.fecha), filtros: (r.unidad || "") + " · " + A.practicaDe(r), body, bind, excel };
    }

    /* ----- Consolidado ----- */
    const G = rondasAgregado(list);
    const prev = perPrev(per), Gp = rondasAgregado(todas.filter(r => filtro(r, prev)));
    const dlt = (a, b, pct) => (a == null || b == null) ? "" : `<div class="rcg-kpi__d">${deltaFmt(a, b, pct)} <span class="muted">vs ${esc(perCorto(prev))}</span></div>`;
    const k = (v, l, c, d) => `<td class="rcg-kpi" style="border-top-color:${c}"><div class="rcg-kpi__v" style="color:${c}">${v == null ? "—" : v}</div><div class="rcg-kpi__l">${esc(l)}</div>${d || ""}</td>`;
    const kpis = `<table class="rcg-kpis"><tbody><tr>
      ${k(G.n, "Rondas realizadas", "#0f8f83", dlt(G.n, Gp.n))}${k(G.unidades.length, "Unidades intervenidas", "#176ac0", dlt(G.unidades.length, Gp.unidades.length))}
      ${k(G.func, "Funcionarios abordados", "#7a5cd0", dlt(G.func, Gp.func))}${k(G.pAdec == null ? "—" : G.pAdec + "%", "Comprensión adecuada", "#1f9d57", dlt(G.pAdec, Gp.pAdec, true))}
      ${k(G.pCump == null ? "—" : G.pCump + "%", "Compromisos cumplidos", "#e0912f", G.cs.length ? `<div class="rcg-kpi__d">${G.cerr} de ${G.cs.length}${G.venc ? ` · <b style="color:#c62f3b">${G.venc} vencido(s)</b>` : ""}</div>` : "")}
    </tr></tbody></table>`;
    const porU = G.unidades.map(un => { const l = list.filter(r => r.unidad === un), g = rondasAgregado(l);
      return [`<b>${esc(un)}</b>`, g.n, g.func, esc(g.practicas.map(x => x.l).join(", ")), semafDist(g.compr), esc((g.barreras[0] || {}).l || "—"), `${g.cerr}/${g.cs.length}`]; });
    const porP = G.practicas.map(p => { const l = list.filter(r => A.practicaDe(r) === p.l), g = rondasAgregado(l);
      return [`<b>${esc(p.l)}</b>`, g.n, g.unidades.length, esc(g.temas.slice(0, 3).map(x => x.l).join(", ") || "—"), semafDist(g.compr), g.pAdec == null ? "—" : g.pAdec + "%"]; });
    const top = (items, tot) => items.slice(0, 8).map(x => [esc(x.l), x.v, tot ? Math.round(x.v / tot * 100) + "%" : "—"]);
    const compRows = G.cs.slice().sort((a, b) => String(a.fechaSeg).localeCompare(String(b.fechaSeg))).map(c => [esc(c.ronda.unidad), esc(c.barrera), esc(c.accion), esc(c.responsable), esc(A.fd(c.fechaSeg)),
      `<span style="color:${A.vencido(c) ? "#c62f3b" : c.estado === "Cerrado" ? "#1f9d57" : "#b86e12"};font-weight:700">${esc(A.vencido(c) ? "Vencido" : c.estado || "Pendiente")}</span>`]);
    const serie = [5, 4, 3, 2, 1, 0].map(j => { const p = perPrev(per, j), g = rondasAgregado(todas.filter(r => filtro(r, p))); return { p, g }; });
    const mx = Math.max(1, ...serie.map(x => x.g.n));
    const evo = serie.map(({ p, g }) => [`<b>${esc(perLabel(p))}</b>`, `<div style="display:flex;align-items:center;gap:6px"><span style="display:inline-block;height:9px;width:${Math.round(g.n / mx * 90)}px;background:#0f8f83;border-radius:3px"></span>${g.n}</div>`,
      g.unidades.length, g.func, g.pAdec == null ? "—" : g.pAdec + "%", g.cs.length ? g.pCump + "%" : "—"]);
    const body = selector + kpis
      + `<h3 class="rcg-h">1. Unidades clínicas intervenidas</h3>` + table(["Unidad", "Rondas", "Funcionarios", "Buenas prácticas evaluadas", "Comprensión del personal", "Barrera principal", "Compromisos cerrados"], porU, ["l", "c", "c", "l", "c", "l", "c"])
      + `<h3 class="rcg-h">2. Buenas prácticas clínicas evaluadas</h3>` + table(["Buena práctica", "Rondas", "Unidades", "Temas más abordados", "Comprensión", "% adecuada"], porP, ["l", "c", "c", "l", "c", "c"])
      + `<h3 class="rcg-h">3. Principales hallazgos y barreras identificadas</h3>` + table(["Barrera", "Rondas", "% de rondas"], top(G.barreras, G.n), ["l", "c", "c"])
      + (G.facilitadores.length ? `<h4>Facilitadores identificados</h4>` + table(["Facilitador", "Rondas", "% de rondas"], top(G.facilitadores, G.n), ["l", "c", "c"]) : "")
      + `<h3 class="rcg-h">4. Resultados de comprensión del personal</h3>` + (G.n ? `<p>${["Adecuada", "Parcial", "Insuficiente", "Sin evaluar"].map(x => semaf(x, `${x}: ${G.compr[x]} (${Math.round(G.compr[x] / G.n * 100)}%)`)).join(" &nbsp;")}</p>
        <p class="muted" style="font-size:9pt">Verde: el equipo comprende y aplica la práctica · Amarillo: comprensión parcial, requiere refuerzo · Rojo: comprensión insuficiente, requiere intervención.</p>` : `<p class="muted">Sin datos para el período.</p>`)
      + `<h3 class="rcg-h">5. Intervenciones y retroalimentaciones realizadas</h3>` + table(["Intervención", "Rondas", "% de rondas"], top(G.interv, G.n), ["l", "c", "c"])
      + (G.n ? `<p style="font-size:10pt">Rondas con retroalimentación al equipo: <b>${G.retro}</b> de ${G.n}.</p>` : "")
      + `<h3 class="rcg-h">6. Compromisos de mejora, responsables y plazos</h3>` + table(["Unidad", "Barrera", "Acción comprometida", "Responsable", "Plazo", "Estado"], compRows, ["l", "l", "l", "l", "c", "c"])
      + `<h3 class="rcg-h">7. Estado de cumplimiento de los compromisos</h3>` + (G.cs.length ? kpiRow([{ v: G.cerr, l: "Cerrados" }, { v: G.proc, l: "En proceso" }, { v: G.pend, l: "Pendientes" }, { v: G.venc, l: "Vencidos" }])
        + table(["Resultado de la evaluación", "Compromisos", "%"], G.res.filter(x => x.v).map(x => [`<span style="color:${x.c};font-weight:700">● ${esc(x.l)}</span>`, x.v, Math.round(x.v / G.cs.length * 100) + "%"]), ["l", "c", "c"]) : `<p class="muted">Sin compromisos en el período.</p>`)
      + `<h3 class="rcg-h">8. Evolución y comparación entre períodos</h3>` + table(["Período", "Rondas", "Unidades", "Funcionarios", "Comprensión adecuada", "Compromisos cumplidos"], evo, ["l", "l", "c", "c", "c", "c"])
      + `<p class="rcg-nota">Fuente: módulo Rondas Clínicas UBPC (NT 234 y Programa BPSO). Datos calculados automáticamente, sin digitación adicional. No contiene datos identificables de pacientes.</p>`;
    return { titulo: "Informe consolidado de Rondas Clínicas UBPC", periodo: perLabel(per), filtros: filtrosTxt, body, bind, excel };
  }

  /* ---------- Informe completo por pilar ----------
     Reúne, en un solo documento, todos los reportes del pilar (completos, no resumidos).
     Cada sección usa el período y filtros elegidos en su propio reporte. */
  const PILAR_SECC = {
    1: { t: "Apoyo y Mejora Continua en Gestión del Cuidado", s: [["nt234", "Norma Técnica 234 · Prevención de LPP"], ["lpp", "Vigilancia epidemiológica de LPP"], ["rondas", "Rondas Clínicas UBPC"], ["indCuidado", "Indicadores de cuidado (UBPC)"]] },
    2: { t: "Gestión Documental", s: [["documental", "Gestión Documental"], ["reuniones", "Reuniones institucionales"]] },
    3: { t: "Programa RNAO / BPSO", s: [["rnao", "Implementación de Guías de Buenas Prácticas"], ["champion", "Red Champion HUAP"], ["indRNAO", "Indicadores del programa RNAO / BPSO"]] },
    4: { t: "Fortalecimiento de Buenas Prácticas", s: [["capacitacion", "Capacitación y cobertura"], ["evidencia", "Evidencia entregada"]] }
  };
  // Deja solo el período (formato legible), sin textos de alcance ni claves internas
  function limpiaPer(v) {
    const parts = String(v || "").split("·").map(x => x.trim()).filter(Boolean).map(x => /^\d{4}(-(S[12]|T[1-4]|\d{2}))?$/.test(x) ? U.calc.periodo(x).label : x)
      .filter(x => x !== "—" && /\d{4}/.test(x));
    return [...new Set(parts)].join(" · ");
  }
  function repPilar(n) {
    const P = PILAR_SECC[n];
    const esRN = i => /rnao|bpso/i.test((i.programa || "") + " " + (i.nombre || ""));
    const build = k => {
      if (k === "indCuidado") return S().all("indicadores").some(i => !esRN(i)) ? repIndicadores(i => !esRN(i)) : null;
      if (k === "indRNAO") return S().all("indicadores").some(esRN) ? repIndicadores(esRN) : null;
      if (k === "nt234") return repNT234();
      const d = REPORTS.find(r => r.key === k); return d ? d.build() : null;
    };
    let idx = 0; const toc = [], periodos = [];
    const secciones = P.s.map(([k, tit]) => {
      let r; try { r = build(k); } catch (e) { r = null; }
      if (!r) return "";
      const num = n + "." + (++idx); toc.push([num, tit, limpiaPer(r.periodo)]); if (r.periodo) periodos.push(r.periodo);
      const d = document.createElement("div"); d.innerHTML = r.body || "";
      d.querySelectorAll(".no-print, .rcg-sel, .rich-bar, [data-concl], script").forEach(x => x.remove());
      [...d.querySelectorAll("h3")].forEach(h => { if (/conclusi|observaci/i.test(h.textContent) && !(h.nextElementSibling && !/^H[23]$/.test(h.nextElementSibling.tagName))) h.remove(); });
      let j = 0; d.querySelectorAll("h3").forEach(h => { const t = h.textContent.replace(/^\s*\d+(\.\d+)*\.?\s*/, "").trim(); const nh = document.createElement("h4"); nh.className = "sdg-h4"; nh.textContent = `${num}.${++j} ${t}`; h.replaceWith(nh); });
      return `<h3 class="rcg-h sdg-h3" style="page-break-before:${idx > 1 ? "always" : "auto"}">${num} ${esc(tit)}${toc[toc.length - 1][2] ? ` <span style="font-weight:500;font-size:10pt;color:#5b6b7c">· ${esc(toc[toc.length - 1][2])}</span>` : ""}</h3>${d.innerHTML || '<p class="muted">Sin datos para el período.</p>'}`;
    }).join("");
    const indice = `<h3 class="rcg-h">Índice</h3>` + table(["N°", "Sección", "Período"], toc.map(([a, b, c]) => [`<b>${a}</b>`, esc(b), esc(c || "—")]), ["c", "l", "c"])
      + `<p class="muted no-print" style="font-size:12px">Cada sección toma el período y los filtros elegidos en su propio reporte. Para cambiarlos, abre ese reporte, ajústalo y vuelve a generar este informe.</p>`;
    const pers = [...new Set(periodos.map(limpiaPer).filter(Boolean))];
    return { titulo: `Informe de Gestión · Pilar ${n}: ${P.t}`, periodo: pers.length === 1 ? pers[0] : pers.length ? "Según sección (detalle en el índice)" : "—", body: indice + secciones, obsTitulo: "Análisis y conclusiones del pilar" };
  }

  const REPORTS = [
    { key: "pilar1", title: "Informe de Gestión del Pilar 1", icon: "📘", desc: "NT 234, vigilancia de LPP, Rondas Clínicas e indicadores de cuidado, en un solo documento.", build: () => repPilar(1) },
    { key: "pilar2", title: "Informe de Gestión del Pilar 2", icon: "📘", desc: "Gestión documental y reuniones institucionales, en un solo documento.", build: () => repPilar(2) },
    { key: "pilar3", title: "Informe de Gestión del Pilar 3", icon: "📘", desc: "Guías BPSO, Red Champion e indicadores del programa, en un solo documento.", build: () => repPilar(3) },
    { key: "pilar4", title: "Informe de Gestión del Pilar 4", icon: "📘", desc: "Capacitación, cobertura y evidencia entregada, en un solo documento.", build: () => repPilar(4) },
    { key: "sdgc", oculto: true, title: "Informe de Gestión UBPC · SDGC", icon: "📘", desc: "Informe completo de todo lo trabajado por la UBPC, por área, con datos e intervenciones, para entregar a la SDGC.", build: repInformeSDGC },
    { key: "consolidado", title: "Reporte Consolidado de Gestión UBPC", icon: "🏛️", desc: "Resumen ejecutivo por cartera de servicios, con período seleccionable y comparación con el período anterior.", build: repConsolidado },
    { key: "rnao", title: "Programa RNAO", icon: "🧭", desc: "Cumplimiento, evaluaciones y acciones de mejora.", build: repRNAO },
    { key: "champion", title: "Estado Red Champion HUAP", icon: "⭐", desc: "Champions por unidad, participación, transferencia a los equipos y quiénes requieren seguimiento.", build: repChampion },
    { key: "nt234", oculto: true, title: "Norma Técnica 234", icon: "🛡️", desc: "Prevención de LPP: cumplimiento por unidad y planes de mejora.", build: repNT234 },
    { key: "rondas", title: "Rondas Clínicas UBPC", icon: "🩺", desc: "Informe consolidado (por unidad, buena práctica y período) o individual de cada ronda: hallazgos, comprensión, compromisos y evolución.", build: repRondas },
    { key: "nt234a4", title: "Informe institucional NT 234 (A4)", icon: "🏛️", desc: "Mensual, comparativo trimestral y anual de cumplimiento, con epidemiología de LPP, análisis y firmas.", build: repNT234A4 },
    { key: "lpp", title: "Vigilancia epidemiológica de LPP", icon: "🩹", desc: "Incidencia, tendencia mensual, unidades, categorías, dispositivos, planes de mejora y conclusiones.", build: repLPP },
    { key: "capacitacion", title: "Capacitación y cobertura", icon: "🎓", desc: "Actividades, personas capacitadas y cobertura.", build: repCapacitacion },
    { key: "indicadores", title: "Indicadores UBPC", icon: "📏", desc: "Semáforo, cumplimiento, tendencias y alertas por indicador.", build: () => {
      const r = repIndicadores(); const api = U.indicadoresApi || {};
      if (api.informePersonalizado) {
        r.body = `<div class="rcg-sel no-print" style="display:flex;justify-content:flex-end;margin-bottom:.4rem"><button class="btn btn--ghost btn--sm" data-ind-pers title="Elegir período, programa, unidad y secciones">⚙️ Informe personalizado</button></div>` + r.body;
        r.bind = box => { const b = box.querySelector("[data-ind-pers]"); if (b) b.onclick = () => api.informePersonalizado(); };
      }
      return r; } },
    { key: "ico", oculto: true, title: "Índice de Capacidad Operativa", icon: "⏱️", desc: "Tu tiempo técnico vs. el trabajo del mes, evolución y justificación de Referente Técnico.", build: repICO },
    { key: "capacidad", title: "Capacidad Operativa y Producción", icon: "🧮", desc: "Índice de capacidad (¿se necesita otra enfermera?), evolución y producción de la UBPC del mes, para la SDGC.", build: repCapacidadProduccion },
    { key: "evidencia", title: "Evidencia entregada", icon: "🔬", desc: "Cantidad y tipo de evidencia difundida: EVI Científica y EVI Clínico.", build: repEvidencia },
    { key: "documental", title: "Gestión Documental", icon: "🗂️", desc: "Inventario de documentos, versiones, estado y V°B° UBPC.", build: repDocumental },
    { key: "reuniones", title: "Reuniones", icon: "📅", desc: "Reuniones de la UBPC: participantes, unidades y actas.", build: repReuniones }
  ];

  // Reportes ordenados por pilar de la cartera de servicios UBPC
  const REP_GRUPOS = [
    { n: "1", t: "Pilar 1 · Apoyo y Mejora Continua", d: "NT 234, vigilancia de LPP y Rondas Clínicas.", c: "#0f8f83", keys: ["pilar1", "nt234a4", "lpp", "rondas"] },
    { n: "2", t: "Pilar 2 · Gestión Documental", d: "Documentos, protocolos y reuniones.", c: "#176ac0", keys: ["pilar2", "documental", "reuniones"] },
    { n: "3", t: "Pilar 3 · Programa RNAO / BPSO", d: "Implementación de guías y Red Champion.", c: "#7a5cd0", keys: ["pilar3", "rnao", "champion"] },
    { n: "4", t: "Pilar 4 · Fortalecimiento de Buenas Prácticas", d: "Capacitación y evidencia entregada.", c: "#e0912f", keys: ["pilar4", "capacitacion", "evidencia"] },
    { n: "★", t: "Gestión global de la UBPC", d: "Reportes que reúnen todos los pilares.", c: "#1554b8", keys: ["consolidado", "indicadores", "capacidad"] }
  ];
  /* ---------- Vista ---------- */
  function reportes() {
    return `<div class="page-head"><h1>Reportes institucionales</h1>
      <p>Genera reportes con la identidad HUAP/UBPC, listos para imprimir, exportar a PDF, Word o Excel.</p></div>
      <a class="card rep-ia no-print" href="#/coord/informeAnual">
        <div class="rep-ia__ico">📘</div>
        <div class="rep-ia__t"><h3 class="card__title">Informe Anual de Gestión</h3>
          <p class="card__hint">Informe institucional completo del año para la SDGC y la Dirección: portada, índice, cuatro pilares, hitos, balance, proyecciones y anexos. Se alimenta solo desde los módulos y se exporta a PDF y Word.</p></div>
        <span class="btn btn--primary btn--sm">Abrir informe anual →</span></a>
      <div class="no-print rep-pils" id="rep-cards">
        ${REP_GRUPOS.map(g => { const l = g.keys.map(k => REPORTS.find(r => r.key === k && !r.oculto)).filter(Boolean); if (!l.length) return "";
          return `<section class="rep-pil${g.n === "★" ? " rep-pil--wide" : ""}" style="--gc:${g.c}"><div class="rep-pil__h"><span class="rep-pil__n">${g.n}</span><div><h2>${esc(g.t)}</h2><p>${esc(g.d)}</p></div></div>
          <div class="rep-pil__l">${l.map(r => `<button class="rep-row${/^pilar\d$/.test(r.key) ? " rep-row--full" : ""}" data-gen="${r.key}" title="${esc(r.desc)}">
            <span class="rep-row__ic">${r.icon}</span>
            <span class="rep-row__b"><b>${esc(r.title)}</b><small>${esc(r.desc)}</small></span>
            <span class="rep-row__go">Generar →</span></button>`).join("")}</div></section>`; }).join("")}
      </div>
      <div id="rep-view"></div>`;
  }

  // Cada reporte enlaza al módulo donde se registran sus datos.
  const MOD_LINK = { champion: ["#/coord/m3?tab=champion", "Ir a Red Champion"], rnao: ["#/coord/m3", "Ir a Programa RNAO"], nt234a4: ["#/coord/m1?tab=nt234", "Ir a NT 234"], nt234: ["#/coord/m1?tab=nt234", "Ir a NT 234"],
    lpp: ["#/coord/m1?tab=nt234&sub=epi", "Ir a Epidemiología LPP"], capacitacion: ["#/coord/m4?tab=capacitacion", "Ir a Capacitación"], indicadores: ["#/coord/indicadores", "Ir a Indicadores"],
    capacidad: ["#/coord/indicadores?tab=capacidad", "Ir a Capacidad Operativa"], ico: ["#/coord/indicadores?tab=capacidad", "Ir a Capacidad Operativa"], evidencia: ["#/coord/m4?tab=evi", "Ir a EVI"],
    documental: ["#/coord/m2", "Ir a Gestión Documental"], reuniones: ["#/coord/m2?tab=reuniones", "Ir a Reuniones"], rondas: ["#/coord/m1?tab=nt234&sub=rondas", "Ir a Rondas Clínicas"] };
  function renderReport(key, opts) {
    const def = REPORTS.find(r => r.key === key); if (!def) return;
    const rep = def.build();
    // Observaciones editables en todos los reportes (se guardan solas por reporte y salen en PDF/Word)
    const obsKey = "reporte." + key + ".observaciones";
    const obs = S().getConfig(obsKey, "");
    const obsHTML = /data-concl=/.test(rep.body) ? "" : `<h3 ${rep.obsTitulo ? 'class="rcg-h"' : 'style="text-align:left"'}>${esc(rep.obsTitulo || "Observaciones")}</h3>
      <p class="muted no-print" style="margin:.1rem 0 .4rem;font-size:12px">Escribe aquí tu análisis u observaciones del período. Se guarda sola y aparece en el PDF / Word.</p>
      <div class="rep-concl" contenteditable="true" data-concl="${obsKey}">${obs ? esc(obs).replace(/\r?\n/g, "<br>") : ""}</div>`;
    const full = rep.raw ? rep.body : `${hdrHTML(rep.titulo, rep.periodo, rep.filtros)}${rep.body}${obsHTML}${firmaHTML()}`;
    const box = document.getElementById("rep-view");
    box.innerHTML = `
      <div class="rep-actions no-print">
        <strong>${esc(rep.titulo)} <span class="rep-ver" title="Versión del portal cargada">v53</span></strong>
        <div class="btn-row">
          ${MOD_LINK[key] ? `<a class="btn btn--ghost btn--sm" href="${MOD_LINK[key][0]}">↩ ${MOD_LINK[key][1]}</a>` : ""}
          <button class="btn btn--primary btn--sm" data-pdf title="Descarga el archivo PDF con el mismo formato de la impresión">⬇️ Descargar PDF</button>
          <button class="btn btn--ghost btn--sm" data-print>🖨️ Imprimir</button>
          <button class="btn btn--ghost btn--sm" data-word>📄 Word</button>
          <button class="btn btn--ghost btn--sm" data-excel>📊 Excel</button>
        </div>
      </div>
      <div class="reporte${rep.raw ? " reporte--raw" : ""}" id="rep-doc">${rep.raw ? "" : '<div class="franja" style="border-radius:3px"></div>'}${full}</div>`;
    // Impresión WYSIWYG: se imprime la misma vista en pantalla (idéntica al preview)
    box.querySelector("[data-print]").onclick = () => {
      try { fitRepForPrint(); window.print(); } catch (e) {} finally { setTimeout(resetRepAfterPrint, 400); }
    };
    box.querySelector("[data-pdf]").onclick = () => descargarPDF(rep.titulo, rep.periodo);
    box.querySelector("[data-word]").onclick = () => { box.querySelectorAll("[data-concl]").forEach(ce2 => S().setConfig(ce2.dataset.concl, conclVal(ce2)));
      const doc = box.querySelector("#rep-doc").cloneNode(true); doc.querySelectorAll(".no-print, .franja").forEach(n => n.remove());
      doc.querySelectorAll("[data-rich]").forEach(n => { n.innerHTML = richSanitize(n.innerHTML); n.removeAttribute("contenteditable"); });
      ui().exportWord("reporte-" + key + "-ubpc", rep.titulo, '<div class="reporte"><div class="rep-franja"></div>' + wordify(doc.innerHTML) + "</div>", REP_WORD_CSS); };
    box.querySelector("[data-excel]").onclick = () => rep.excelFn ? rep.excelFn() : rep.excel
      ? ui().exportExcel("reporte-" + key + "-ubpc", rep.excel.rows, rep.excel.headers, rep.titulo)
      : ui().toast("Este reporte no tiene tabla exportable", "danger");
    // Conclusión editable (se guarda sola en la configuración)
    box.querySelectorAll("[data-concl]").forEach(ce => ce.addEventListener("blur", () => { try { S().setConfig(ce.dataset.concl, conclVal(ce)); ui().toast("Guardado", "ok"); } catch (e) {} }));
    bindRich(box);
    if (rep.bind) rep.bind(box);
    if (!opts || !opts.keepScroll) box.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Ajuste automático a UNA hoja A4 al imprimir: mide el reporte con la misma
  // compactación de impresión y, si no cabe, lo reduce (zoom) para que entre en
  // una sola página aunque el usuario tenga márgenes por defecto.
  const MMPX = 96 / 25.4; // px por mm a 96dpi (CSS)
  function fitRepForPrint() {
    const rep = document.getElementById("rep-doc");
    if (!rep) return;
    const availW = (210 - 11 * 2) * MMPX; // A4 ancho menos padding de .app__main
    const availH = (297 - 9 * 2) * MMPX;  // A4 alto menos padding de .app__main
    document.body.classList.add("rep-fitting");
    rep.style.zoom = "1";
    rep.style.width = availW + "px";
    rep.style.maxWidth = "none";
    // Reportes largos (consolidado, o que necesitarían reducirse a menos del
    // 85%): se imprimen en varias hojas a tamaño normal en vez de achicarse.
    const natH0 = rep.scrollHeight;
    if (rep.querySelector(".rcg-blk") || natH0 > availH / 0.85) {
      document.body.classList.remove("rep-fitting"); rep.style.width = ""; rep.style.maxWidth = "";
      document.body.classList.add("rep-multi");
      // Margen de página 0 (así el navegador NO imprime fecha, URL ni nº de
      // página). El margen superior/inferior de cada hoja lo dan un thead y un
      // tfoot vacíos, que el navegador repite en todas las páginas.
      if (!rep.querySelector(":scope > .rep-pg")) {
        const t = document.createElement("table"); t.className = "rep-pg";
        t.innerHTML = '<thead><tr><td class="rep-pg__sp"></td></tr></thead><tbody><tr><td class="rep-pg__c"></td></tr></tbody><tfoot><tr><td class="rep-pg__sp"></td></tr></tfoot>';
        const c = t.querySelector(".rep-pg__c");
        while (rep.firstChild) c.appendChild(rep.firstChild);
        rep.appendChild(t);
      }
      return;
    }
    const natH = rep.scrollHeight;             // alto real con estilos compactos
    document.body.classList.remove("rep-fitting");
    if (natH > availH) rep.style.zoom = String(Math.max(0.5, (availH / natH)));
  }
  /* ---------- Descargar PDF (mismo formato que la impresión) ----------
     Aplica en pantalla las mismas reglas @media print, decide igual que
     fitRepForPrint (1 hoja compactada o varias hojas a tamaño normal), corta
     las páginas sin partir filas, tarjetas ni bloques, y descarga el archivo. */
  const VEND_V = "20260731";
  function cargarScript(src) {
    return new Promise((ok, err) => {
      if (document.querySelector(`script[data-src="${src}"]`)) return ok();
      const s = document.createElement("script"); s.src = src + "?v=" + VEND_V; s.dataset.src = src;
      s.onload = () => ok(); s.onerror = () => err(new Error("No se pudo cargar " + src)); document.head.appendChild(s);
    });
  }
  function cortesPagina(rep, pageH, win) {
    const getComputedStyle = (win || window).getComputedStyle.bind(win || window);
    const r0 = rep.getBoundingClientRect().top;
    const total = rep.scrollHeight;
    const atom = [], heads = [], forced = [];
    const SEL = "tr, li, p, h1, h2, h3, h4, svg, img, .rep-kpi, .rep-kpis, .rep-firma, .rep-concl, .rcg-anc, .rcg-kpis, .nt-inf__blk, .nt-inf__cierre, .nt-inf__kpis, .nt-inf__duo, .nt-inf__firmas, .nt-inf__obs";
    rep.querySelectorAll("*").forEach(el => {
      const cs = getComputedStyle(el); if (cs.display === "none" || el.closest("[data-pdf-hide]")) return;
      const b = el.getBoundingClientRect(); if (!b.height) return;
      const top = b.top - r0, bot = b.bottom - r0;
      if (el.matches(SEL) || cs.breakInside === "avoid" || cs.breakInside === "avoid-page" || cs.pageBreakInside === "avoid") atom.push([top, bot]);
      if (/^H[1-4]$/.test(el.tagName) || cs.breakAfter === "avoid" || cs.pageBreakAfter === "avoid") heads.push([top, bot]);
      if (cs.breakBefore === "page" || cs.pageBreakBefore === "always") forced.push(top);
    });
    // Cada línea de texto también es indivisible (nunca se corta una línea).
    const doc = rep.ownerDocument, tw = doc.createTreeWalker(rep, 4 /* SHOW_TEXT */), rg = doc.createRange();
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.nodeValue.trim() || n.parentElement.closest("[data-pdf-hide]")) continue;
      rg.selectNodeContents(n);
      for (const rc of rg.getClientRects()) if (rc.height) atom.push([rc.top - r0 - 1, rc.bottom - r0 + 1]);
    }
    const cuts = []; let start = 0;
    while (start < total - 2) {
      let cut = start + pageH;
      if (cut >= total) { cuts.push([start, total]); break; }
      const f = forced.filter(t => t > start + 20 && t < cut); if (f.length) cut = Math.min(...f);
      for (let i = 0; i < 12; i++) {
        let nc = cut;
        atom.forEach(([t, b]) => { if (t < nc && b > nc + 0.5 && t > start + 1 && b - t <= pageH) nc = Math.min(nc, t); });
        heads.forEach(([t, b]) => { if (t > start + 1 && b <= nc && nc - b < 46) nc = Math.min(nc, t); });
        if (nc === cut) break; cut = nc;
      }
      if (cut <= start + 40) cut = start + pageH; // bloque más alto que una hoja: se corta
      cuts.push([start, cut]); start = cut;
    }
    return cuts;
  }
  // Documento aislado de ancho A4 (como la impresión real: 210 mm = 794 px),
  // con las hojas de estilo del portal y las reglas @media print activas.
  const _cssCache = {};
  async function marcoA4(rep, multi) {
    const fr = document.createElement("iframe");
    fr.setAttribute("aria-hidden", "true");
    fr.style.cssText = "position:fixed;left:-12000px;top:0;width:794px;height:1123px;border:0;visibility:hidden";
    document.body.appendChild(fr);
    const d = fr.contentDocument;
    // Hojas de estilo con las reglas de impresión ACTIVAS y en su orden original
    // (igual que al imprimir): @media print → all, @media screen → desactivada.
    const comoPrint = (css, base) => css
      .replace(/@media\s+(only\s+)?screen\b/gi, "@media __scr__")
      .replace(/@media\s+print\b/gi, "@media all")
      .replace(/@media __scr__/g, "@media print")
      .replace(/url\((['"]?)(?!data:|https?:|blob:|#)([^'")]+)\1\)/g, (m, q, u) => `url("${new URL(u, base).href}")`);
    let css = "";
    for (const l of document.querySelectorAll('link[rel="stylesheet"]')) {
      if (!_cssCache[l.href]) _cssCache[l.href] = await (await fetch(l.href)).text();
      css += comoPrint(_cssCache[l.href], l.href) + "\n";
    }
    document.querySelectorAll("style").forEach(x => { css += comoPrint(x.textContent, document.baseURI) + "\n"; });
    // Reproduce la cadena de contenedores del reporte (mismas clases que en el portal)
    let html = rep.outerHTML;
    for (let el = rep.parentElement; el && el !== document.body; el = el.parentElement) {
      const t = el.tagName.toLowerCase();
      html = `<${t}${el.id ? ` id="${el.id}"` : ""}${el.className && typeof el.className === "string" ? ` class="${el.className}"` : ""}>${html}</${t}>`;
    }
    d.open();
    d.write(`<!doctype html><html lang="es" class="${document.documentElement.className}"${document.documentElement.dataset.theme ? ` data-theme="${document.documentElement.dataset.theme}"` : ""}><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<base href="${document.baseURI}"><style>${css}</style><style>[data-pdf-hide]{display:none !important}</style></head>
      <body class="${document.body.className}${multi ? " rep-multi" : ""}">${html}</body></html>`);
    d.close();
    await new Promise(r => { if (d.readyState === "complete") r(); else fr.onload = () => r(); setTimeout(r, 3000); });
    if (d.fonts && d.fonts.ready) await d.fonts.ready;
    await Promise.all([...d.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 3000); })));
    const r2 = d.getElementById("rep-doc");
    r2.style.zoom = "1"; r2.style.width = ""; r2.style.maxWidth = "";
    return { fr, d, rep: r2 };
  }
  async function descargarPDF(titulo, periodo) {
    const rep = document.getElementById("rep-doc"); if (!rep) return;
    const btn = document.querySelector("[data-pdf]"); if (btn) { btn.disabled = true; btn.textContent = "Generando PDF…"; }
    let M = null;
    try {
      document.querySelectorAll("[data-concl]").forEach(ce => S().setConfig(ce.dataset.concl, conclVal(ce)));
      await cargarScript("assets/vendor/html2canvas-pro.min.js"); await cargarScript("assets/vendor/jspdf.umd.min.js");
      const mm = MMPX;
      // Misma decisión que la impresión: una hoja compactada, o varias hojas.
      M = await marcoA4(rep, false);
      const fitH = (297 - 18) * mm;
      const multi = !!M.rep.querySelector(".rcg-blk") || M.rep.scrollHeight > fitH / 0.85;
      if (multi) { M.fr.remove(); M = await marcoA4(rep, true); }
      const mx = multi ? 14 : 11, my = multi ? 11 : 9;
      // Lo que la impresión oculta, se marca para que el render lo respete.
      M.rep.querySelectorAll("*").forEach(el => { if (M.fr.contentWindow.getComputedStyle(el).display === "none") el.setAttribute("data-pdf-hide", ""); });
      const pageH = (297 - my * 2) * mm;
      const SC = 2;
      const h2c = typeof window.html2canvas === "function" ? window.html2canvas : window.html2canvas.html2canvas;
      // Los cortes se miden en la MISMA copia que se dibuja (así coinciden exacto).
      let W = M.rep.getBoundingClientRect().width, cuts = null;
      const canvas = await h2c(M.rep, { scale: SC, backgroundColor: "#ffffff", useCORS: true, logging: false, windowWidth: 794, windowHeight: 1123, scrollX: 0, scrollY: 0,
        onclone: async (cd) => {
          if (cd.fonts && cd.fonts.ready) { try { await cd.fonts.ready; } catch (e) {} }
          const cr = cd.getElementById("rep-doc") || cd.querySelector(".reporte");
          if (!cr) return;
          W = cr.getBoundingClientRect().width;
          cuts = multi ? cortesPagina(cr, pageH, cd.defaultView) : [[0, cr.scrollHeight]];
        } });
      if (!cuts) cuts = multi ? cortesPagina(M.rep, pageH, M.fr.contentWindow) : [[0, M.rep.scrollHeight]];
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
      const k = canvas.width / W; // px de canvas por px CSS
      cuts.forEach(([a, b], i) => {
        const y0 = Math.round(a * k), h = Math.max(1, Math.min(canvas.height - y0, Math.round((b - a) * k)));
        const pc = document.createElement("canvas"); pc.width = canvas.width; pc.height = h;
        const ctx = pc.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, pc.width, h);
        ctx.drawImage(canvas, 0, y0, canvas.width, h, 0, 0, canvas.width, h);
        if (i) pdf.addPage();
        let wmm = W / mm, hmm = (h / k) / mm;
        if (!multi) { const z = Math.min(1, (297 - my * 2) / hmm); wmm *= z; hmm *= z; }
        pdf.addImage(pc.toDataURL("image/jpeg", 0.93), "JPEG", mx + ((210 - mx * 2) - wmm) / 2, my, wmm, hmm, undefined, "FAST");
      });
      const nombre = (titulo + (periodo ? " - " + periodo : "")).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[–—]/g, "-").replace(/[^A-Za-z0-9 ()._,-]+/g, " ").replace(/\s+/g, " ").trim();
      pdf.save((nombre.replace(/[\s-]+$/, "") || "reporte-ubpc") + ".pdf");
      ui().toast("PDF descargado", "ok");
    } catch (e) {
      console.error(e); ui().toast("No se pudo generar el PDF. Usa «Imprimir» y elige «Guardar como PDF».", "danger");
    } finally {
      if (M) M.fr.remove();
      if (btn) { btn.disabled = false; btn.textContent = "⬇️ Descargar PDF"; }
    }
  }

  function resetRepAfterPrint() {
    const rep = document.getElementById("rep-doc");
    if (!rep) return;
    rep.style.zoom = ""; rep.style.width = ""; rep.style.maxWidth = "";
    document.body.classList.remove("rep-fitting", "rep-multi");
    const t = rep.querySelector(":scope > .rep-pg");
    if (t) { const c = t.querySelector(".rep-pg__c"); while (c.firstChild) rep.insertBefore(c.firstChild, t); t.remove(); }
  }
  window.addEventListener("beforeprint", fitRepForPrint);
  window.addEventListener("afterprint", resetRepAfterPrint);

  function reportesBind(root, params) {
    document.querySelectorAll("[data-gen]").forEach(b => b.onclick = () => renderReport(b.dataset.gen));
    // Enlace directo: #/coord/reportes?rep=indicadores abre ese reporte de inmediato.
    if (params && params.rep && REPORTS.some(r => r.key === params.rep)) renderReport(params.rep);
  }

  U.coord.views.reportes = reportes;
  U.coord.binders.reportes = reportesBind;
  // Acceso de solo lectura para validación de cálculos (no modifica datos)
  U.reportesApi = { build: k => { const d = REPORTS.find(r => r.key === k); return d ? d.build() : null; }, metricas: () => consolidadoMetricas(), periodo: perDe };
})();
