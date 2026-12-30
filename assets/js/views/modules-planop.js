/* ============================================================
   PLANES OPERATIVOS (CUADRO) — formato corto y operativo, común
   para Programa RNAO/BPSO y Norma Técnica 234.
   El plan de intervención completo sigue existiendo; esto es el
   cuadro de acciones para planes más cortos.
   Colección propia «planesOperativos» (código UBPC-POP-AAAA-NNN).
   ============================================================ */
(function () {
  "use strict";
  const U = window.UBPC;
  const S = () => U.store, ui = () => U.ui;
  const esc = s => ui().esc(s);
  const COL = "planesOperativos";
  const PROGS = ["RNAO / BPSO", "NT 234"];
  const EST = ["Pendiente", "En curso", "Completado", "Retrasado"];
  const EST_C = { "Pendiente": "#8a94a6", "En curso": "#1e6fd0", "Completado": "#1f9d57", "Retrasado": "#c62f3b" };
  const FREC = ["—", "Única vez", "Diario", "Cada turno", "Semanal", "Quincenal", "Mensual", "Trimestral", "Según hallazgos"];
  const VERIF = ["Auditoría clínica", "Registro en ficha clínica", "Hoja de enfermería", "Lista de verificación", "Registro de asistencia", "Supervisión en terreno", "Reporte de indicador", "Acta o documento"];
  const hoy = () => ui().hoyISO();
  const fd = v => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || ""); return m ? `${m[3]}-${m[2]}-${m[1]}` : "—"; };
  const unidades = () => (U.data.CAT.unidades || []).filter(x => !/^todas/i.test(x));
  // Guías de Buenas Prácticas (GBP): nombre completo registrado en «Guías BPSO»; si no hay, las áreas del catálogo
  const guias = () => { const g = []; S().all("guiasBPSO").forEach(x => { const n = x.nombre || x.area; if (n && !g.includes(n)) g.push(n); });
    (U.data.CAT.guiasArea || []).forEach(a => { if (!S().all("guiasBPSO").some(x => x.area === a) && !g.includes(a)) g.push(a); }); return g; };
  const NT_IND = ["Valoración de riesgo de LPP", "2 medidas de prevención indicadas", "2 medidas de prevención ejecutadas (Global NT 234)", "Otro"];
  const vencida = a => a.estado !== "Completado" && a.plazo && a.plazo < hoy();
  const avance = p => { const l = (p.acciones || []); return l.length ? Math.round(l.filter(a => a.estado === "Completado").length / l.length * 100) : 0; };
  const estadoPlan = p => { const l = p.acciones || []; if (!l.length) return "Sin acciones"; if (l.every(a => a.estado === "Completado")) return "Completado"; if (l.some(vencida)) return "Con acciones vencidas"; return "En curso"; };
  const EP_C = { "Completado": "#1f9d57", "Con acciones vencidas": "#c62f3b", "En curso": "#1e6fd0", "Sin acciones": "#8a94a6" };

  /* ---------- Lista ---------- */
  function render(box, opts) {
    opts = opts || {}; const prog = opts.programa || "";
    const u = ui();
    const list = S().all(COL).filter(p => !prog || p.programa === prog).sort((a, b) => String(b.fechaModificacion || b.fechaCreacion).localeCompare(String(a.fechaModificacion || a.fechaCreacion)));
    box.innerHTML = `<div class="pop">
      <div class="section__head"><div><h3 class="section__title" style="margin:0">📋 Planes operativos (cuadro)</h3>
        <p class="section__hint">Formato corto: solo el cuadro de acciones con responsable, regularidad, plazo, verificador y estado. Sirve para ${prog ? esc(prog) : "RNAO / BPSO y NT 234"}. Para planes extensos usa el plan de intervención completo.</p></div>
        <button class="btn btn--primary btn--sm" data-pop-new>+ Nuevo plan operativo</button></div>
      ${list.length ? `<div class="grid grid--3">${list.map(p => { const ep = estadoPlan(p), av = avance(p), nv = (p.acciones || []).filter(vencida).length;
        return `<div class="card pop-card" style="--pc:${EP_C[ep]}">
          <div class="pop-card__top"><span class="pop-tag pop-tag--${p.programa === "NT 234" ? "nt" : "rn"}">${esc(p.programa)}</span><span class="pop-est" style="background:${EP_C[ep]}">${esc(ep)}</span></div>
          <h4 class="pop-card__t">${esc(p.unidad || "—")} · ${esc(p.foco || "—")}</h4>${p.indicador ? `<div class="pop-card__m">${esc(p.indicador)}</div>` : ""}${p.liderGuia ? `<div class="pop-card__m">Líder: ${esc(p.liderGuia)}${p.coliderGuia ? " · Co-líder: " + esc(p.coliderGuia) : ""}</div>` : ""}
          <div class="pop-card__m">${p.codigo ? `<span class="mono">${esc(p.codigo)}</span> · ` : ""}${(p.acciones || []).length} acción(es)${nv ? ` · <b style="color:#c62f3b">${nv} vencida(s)</b>` : ""}</div>
          <div class="pop-bar"><i style="width:${av}%"></i></div><div class="pop-card__m">${av}% de acciones completadas</div>
          <div class="btn-row" style="margin-top:.5rem"><button class="btn btn--primary btn--sm" data-pop-open="${p.id}">Abrir</button><button class="btn btn--ghost btn--sm" data-pop-print="${p.id}">🖨️ PDF</button><button class="btn btn--ghost btn--sm" data-pop-word="${p.id}">📄 Word</button><button class="btn btn--ghost btn--sm" data-pop-del="${p.id}" title="Eliminar">🗑️</button></div>
        </div>`; }).join("")}</div>`
        : u.empty("Aún no hay planes operativos.", "Crea uno con «+ Nuevo plan operativo»: es solo un cuadro de acciones.", "📋")}</div>`;
    box.querySelector("[data-pop-new]").onclick = () => editor(box, null, opts);
    box.querySelectorAll("[data-pop-open]").forEach(b => b.onclick = () => editor(box, S().get(COL, b.dataset.popOpen), opts));
    box.querySelectorAll("[data-pop-print]").forEach(b => b.onclick = () => imprimir(S().get(COL, b.dataset.popPrint)));
    box.querySelectorAll("[data-pop-word]").forEach(b => b.onclick = () => word(S().get(COL, b.dataset.popWord)));
    box.querySelectorAll("[data-pop-del]").forEach(b => b.onclick = () => u.confirmDelete("¿Eliminar este plan operativo?", () => { S().remove(COL, b.dataset.popDel); render(box, opts); }));
  }

  // Líder, co-líder y jefatura registrados en «Guías BPSO» para la guía·unidad (para precargar)
  const gk = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  function datosGuia(guia, unidad) {
    const unis = g => (Array.isArray(g.unidades) && g.unidades.length ? g.unidades : Array.isArray(g.unidadesImplementadoras) ? g.unidadesImplementadoras : []).filter(x => x && typeof x === "object");
    const cand = S().all("guiasBPSO").filter(x => gk(x.nombre) === gk(guia)).concat(S().all("guiasBPSO").filter(x => gk(x.area) === gk(guia) && gk(x.nombre) !== gk(guia)));
    for (const g of cand) { const u = unis(g).find(x => gk(x.unidad) === gk(unidad)); if (u) return { lider: u.lider || "", colider: u.colider || "", jefatura: u.jefatura || "" }; }
    return {};
  }
  /* ---------- Editor (cuadro) ---------- */
  function filaHTML(a) {
    a = a || {}; const o = (l, v) => l.map(x => `<option${x === v ? " selected" : ""}>${esc(x)}</option>`).join("");
    return `<tr data-row>
      <td><textarea class="input input--sm" data-f="accion" rows="2" placeholder="Acción concreta">${esc(a.accion || "")}</textarea></td>
      <td><input class="input input--sm" data-f="responsable" value="${esc(a.responsable || "")}" placeholder="Responsable"></td>
      <td><select class="input input--sm" data-f="regularidad">${o(FREC, a.regularidad || "—")}</select></td>
      <td><input class="input input--sm" type="date" data-f="plazo" value="${esc(a.plazo || "")}"></td>
      <td><input class="input input--sm" data-f="verificador" list="pop-verif" value="${esc(a.verificador || "")}" placeholder="Cómo se verifica"></td>
      <td><select class="input input--sm" data-f="estado">${o(EST, a.estado || "Pendiente")}</select></td>
      <td><button type="button" class="btn-icon" data-rm title="Quitar">🗑️</button></td></tr>`;
  }
  function editor(box, rec, opts) {
    const u = ui(); const p = rec || { programa: opts.programa || "RNAO / BPSO", acciones: [{}, {}, {}] };
    const focoOpts = pr => pr === "NT 234" ? NT_IND : guias();
    box.innerHTML = `<div class="card pop-ed">
      <div class="pop-ed__h"><button class="btn btn--ghost btn--sm" data-back>← Volver</button><h3>${rec ? "Plan operativo " + esc(rec.codigo || "") : "Nuevo plan operativo"}</h3></div>
      <div class="pop-g">
        <div class="field"><label>Programa *</label><select class="select" data-p="programa">${PROGS.map(x => `<option${x === p.programa ? " selected" : ""}>${x}</option>`).join("")}</select></div>
        <div class="field"><label>Unidad *</label><select class="select" data-p="unidad"><option value="">Seleccionar…</option>${unidades().concat(p.unidad && !unidades().includes(p.unidad) ? [p.unidad] : []).map(x => `<option${x === p.unidad ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
        <div class="field"><label data-foco-lbl>${p.programa === "NT 234" ? "Indicador NT 234 *" : "Guía de Buenas Prácticas (GBP) *"}</label><select class="select" data-p="foco"><option value="">Seleccionar…</option>${focoOpts(p.programa).concat(p.foco && !focoOpts(p.programa).includes(p.foco) ? [p.foco] : []).map(x => `<option${x === p.foco ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></div>
        <div class="field" data-bpso><label>Líder de guía *</label><input class="input" data-p="liderGuia" value="${esc(p.liderGuia || "")}" placeholder="Nombre del líder de guía"></div>
        <div class="field" data-bpso><label>Co-líder de guía</label><input class="input" data-p="coliderGuia" value="${esc(p.coliderGuia || "")}" placeholder="Nombre del co-líder de guía"></div>
        <div class="field"><label>Responsable de la unidad *</label><input class="input" data-p="responsableUnidad" value="${esc(p.responsableUnidad || "")}" placeholder="Jefatura o responsable de la unidad"></div>
        <div class="field pop-g__w" data-bpso><label>Indicador o brecha *</label><input class="input" data-p="indicador" maxlength="220" value="${esc(p.indicador || "")}" placeholder="Ej.: Reevaluación del riesgo de LPP cada 72 horas"></div>
        <div class="field pop-g__w"><label>Objetivo (una línea)</label><input class="input" data-p="objetivo" maxlength="220" value="${esc(p.objetivo || "")}" placeholder="Ej.: aumentar la reevaluación del riesgo de LPP al 85%"></div>
      </div>
      <datalist id="pop-verif">${VERIF.map(v => `<option value="${esc(v)}">`).join("")}</datalist>
      <div class="table-wrap"><table class="tbl pop-tbl"><thead><tr><th style="width:30%">Acción / actividad</th><th>Responsable</th><th>Regularidad</th><th>Plazo</th><th>Verificador</th><th>Estado</th><th></th></tr></thead>
        <tbody>${(p.acciones && p.acciones.length ? p.acciones : [{}]).map(filaHTML).join("")}</tbody></table></div>
      <button type="button" class="btn btn--ghost btn--sm" data-add>+ Agregar acción</button>
      <div class="btn-row" style="justify-content:flex-end;margin-top:.8rem">${rec ? `<button class="btn btn--ghost btn--sm" data-print>🖨️ PDF</button><button class="btn btn--ghost btn--sm" data-word>📄 Word</button>` : ""}<button class="btn btn--primary" data-save>💾 Guardar</button></div></div>`;
    const tb = box.querySelector(".pop-tbl tbody");
    box.querySelector("[data-back]").onclick = () => render(box, opts);
    box.querySelector("[data-add]").onclick = () => tb.insertAdjacentHTML("beforeend", filaHTML({}));
    tb.addEventListener("click", e => { if (e.target.closest("[data-rm]")) e.target.closest("tr").remove(); });
    const verBpso = () => { const bp = box.querySelector('[data-p="programa"]').value !== "NT 234"; box.querySelectorAll("[data-bpso]").forEach(x => x.style.display = bp ? "" : "none"); };
    verBpso();
    // Al elegir guía y unidad, se precargan líder, co-líder y responsable desde «Guías BPSO» (solo campos vacíos)
    const precargar = () => { const d = datosGuia(box.querySelector('[data-p="foco"]').value, box.querySelector('[data-p="unidad"]').value);
      [["liderGuia", d.lider], ["coliderGuia", d.colider], ["responsableUnidad", d.jefatura]].forEach(([k, v]) => { const i = box.querySelector(`[data-p="${k}"]`); if (i && v && !i.value.trim()) i.value = v; }); };
    box.querySelector('[data-p="unidad"]').addEventListener("change", precargar);
    box.querySelector('[data-p="foco"]').addEventListener("change", precargar);
    box.querySelector('[data-p="programa"]').onchange = e => { verBpso(); const pr = e.target.value, sel = box.querySelector('[data-p="foco"]');
      box.querySelector("[data-foco-lbl]").textContent = pr === "NT 234" ? "Indicador NT 234 *" : "Guía de Buenas Prácticas (GBP) *";
      sel.innerHTML = `<option value="">Seleccionar…</option>` + focoOpts(pr).map(x => `<option>${esc(x)}</option>`).join(""); };
    const leer = () => { const g = k => box.querySelector(`[data-p="${k}"]`).value.trim();
      const acciones = [...tb.querySelectorAll("[data-row]")].map(tr => { const o = {}; tr.querySelectorAll("[data-f]").forEach(i => o[i.dataset.f] = i.value.trim()); return o; }).filter(a => a.accion);
      const bp = g("programa") !== "NT 234";
      return { programa: g("programa"), unidad: g("unidad"), foco: g("foco"), objetivo: g("objetivo"), responsableUnidad: g("responsableUnidad"),
        liderGuia: bp ? g("liderGuia") : "", coliderGuia: bp ? g("coliderGuia") : "", indicador: bp ? g("indicador") : "", acciones, responsableUBPC: (U.auth.current() || {}).nombre || "" }; };
    const guardar = () => { const d = leer(); const falta = [];
      if (!d.unidad) falta.push("unidad"); if (!d.responsableUnidad) falta.push("responsable de la unidad");
      if (d.programa !== "NT 234") { if (!d.liderGuia) falta.push("líder de guía"); if (!d.indicador) falta.push("indicador o brecha"); } if (!d.foco) falta.push(d.programa === "NT 234" ? "indicador" : "guía"); if (!d.acciones.length) falta.push("al menos una acción");
      if (d.acciones.some(a => !a.responsable || !a.plazo)) falta.push("responsable y plazo de cada acción");
      if (falta.length) { u.toast("Falta: " + falta.join(", "), "danger"); return null; }
      let r; if (rec) { S().update(COL, rec.id, d); r = S().get(COL, rec.id); } else r = S().insert(COL, d, { withCode: true });
      u.toast("Plan operativo guardado" + (r.codigo ? " (" + r.codigo + ")" : ""), "ok"); return r; };
    box.querySelector("[data-save]").onclick = () => { if (guardar()) render(box, opts); };
    const pb = box.querySelector("[data-print]"); if (pb) pb.onclick = () => { const r = guardar(); if (r) imprimir(r); };
    const wb = box.querySelector("[data-word]"); if (wb) wb.onclick = () => { const r = guardar(); if (r) word(r); };
  }

  /* ---------- Documento (PDF / Word) con identidad HUAP/UBPC ---------- */
  function docHTML(p, word) {
    const logo = new URL("assets/img/huap-logo.png", location.href).href;
    const th = "background:#0f8f83;color:#fff;padding:5pt 6pt;border:1px solid #0f8f83;font-size:9.5pt";
    const td = "padding:4pt 6pt;border:1px solid #cfe3df;font-size:9.5pt;vertical-align:top";
    const filas = (p.acciones || []).map((a, i) => `<tr><td style="${td};text-align:center">${i + 1}</td><td style="${td}">${esc(a.accion)}</td><td style="${td}">${esc(a.responsable)}</td><td style="${td};text-align:center">${esc(a.regularidad || "—")}</td><td style="${td};text-align:center">${fd(a.plazo)}</td><td style="${td}">${esc(a.verificador || "—")}</td><td style="${td};text-align:center;color:${vencida(a) ? "#c62f3b" : EST_C[a.estado] || "#333"};font-weight:bold">${esc(vencida(a) ? "Vencida" : a.estado || "Pendiente")}</td></tr>`).join("");
    const meta = (l, v) => `<td style="padding:3pt 6pt;border:1px solid #cfe3df;background:#e8f4f2;color:#0d5044;font-weight:bold;font-size:9pt;width:17%">${l}</td><td style="padding:3pt 6pt;border:1px solid #cfe3df;font-size:9.5pt">${v}</td>`;
    return `<table style="width:100%;border-collapse:collapse;margin-bottom:8pt"><tr><td style="width:60px;border:0"><img src="${logo}" width="52" height="52" alt="HUAP"></td>
      <td style="border:0"><b style="color:#0d5044;font-size:12pt">Unidad de Buenas Prácticas Clínicas · UBPC</b><br><span style="color:#5b6b7c;font-size:9.5pt">Hospital de Urgencia Asistencia Pública</span></td>
      <td style="border:0;text-align:right;font-size:9pt;color:#5b6b7c">${esc(p.codigo || "")}<br>Emisión: ${fd(hoy())}</td></tr></table>
      <div style="height:3px;background:#0f8f83;margin-bottom:8pt"></div>
      <h2 style="font-family:Georgia,serif;color:#0d5044;font-size:15pt;margin:0 0 6pt">Plan operativo de mejora · ${esc(p.programa)}</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:8pt"><tr>${meta("Unidad", esc(p.unidad))}${meta(p.programa === "NT 234" ? "Indicador" : "Guía de Buenas Prácticas", esc(p.foco))}</tr>
        ${p.programa !== "NT 234" ? `<tr>${meta("Indicador o brecha", esc(p.indicador || "—"))}${meta("Responsable de la unidad", esc(p.responsableUnidad || "—"))}</tr>
        <tr>${meta("Líder de guía", esc(p.liderGuia || "—"))}${meta("Co-líder de guía", esc(p.coliderGuia || "—"))}</tr>` : `<tr>${meta("Responsable de la unidad", esc(p.responsableUnidad || "—"))}${meta("", "")}</tr>`}
        <tr>${meta("Objetivo", esc(p.objetivo || "—"))}${meta("Avance", avance(p) + "% de acciones completadas")}</tr></table>
      <table style="width:100%;border-collapse:collapse"><thead><tr><th style="${th};width:4%">N°</th><th style="${th};width:30%">Acción / actividad</th><th style="${th}">Responsable</th><th style="${th}">Regularidad</th><th style="${th}">Plazo</th><th style="${th}">Verificador</th><th style="${th}">Estado</th></tr></thead><tbody>${filas}</tbody></table>
      <table style="width:100%;border-collapse:collapse;margin-top:46pt"><tr><td style="border:0;width:55%"></td><td style="border:0;text-align:center;font-size:9.5pt"><div style="border-top:1px solid #34465a;padding-top:4pt">Enfermero Coordinador<br>Unidad de Buenas Prácticas Clínicas</div></td></tr></table>`;
  }
  function imprimir(p) {
    const w = window.open("", "_blank"); if (!w) { ui().toast("Permite las ventanas emergentes para imprimir", "danger"); return; }
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8">${(window.UBPC && window.UBPC.ui && window.UBPC.ui.JUST) || ""}<title>Plan operativo ${esc(p.codigo || "")}</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:'Segoe UI',Arial,sans-serif;color:#17263d;-webkit-print-color-adjust:exact;print-color-adjust:exact}tr{page-break-inside:avoid}</style></head><body>${docHTML(p)}</body></html>`);
    w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 600);
  }
  function word(p) { ui().exportWord("plan-operativo-" + (p.codigo || "ubpc"), "Plan operativo " + (p.codigo || ""), docHTML(p, true), `<style>@page WordSection1{size:29.7cm 21cm;mso-page-orientation:landscape;margin:1.4cm}</style>`); }

  U.planOp = { render, COL, vencida, estadoPlan };
})();
