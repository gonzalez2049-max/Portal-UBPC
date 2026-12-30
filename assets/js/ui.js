/* ============================================================
   UI — Helpers de interfaz: fechas CL, modales, toasts, badges,
   estados vacíos, exportación e impresión.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Fechas en formato chileno DD-MM-AAAA ---------- */
  function toDate(v) {
    if (!v) return null;
    if (v instanceof Date) return v;
    if (typeof v === "string") {
      const s = v.trim();
      // Fechas "solo día" (YYYY-MM-DD) se anclan al mediodía LOCAL para evitar el
      // corrimiento de un día por zona horaria (new Date("YYYY-MM-DD") es UTC).
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        const d = new Date(s + "T12:00:00");
        return isNaN(d) ? null : d;
      }
      // Registros antiguos guardados a medianoche UTC (T00:00:00Z) provienen de un
      // campo "solo día": se toma el día y se ancla al mediodía local (evita el -1).
      const mid = s.match(/^(\d{4}-\d{2}-\d{2})T00:00(?::00)?(?:\.000)?Z$/);
      if (mid) {
        const d = new Date(mid[1] + "T12:00:00");
        return isNaN(d) ? null : d;
      }
    }
    const d = new Date(v);
    return isNaN(d) ? null : d;
  }
  function fechaCL(v) {
    const d = toDate(v);
    if (!d) return "—";
    const p = n => String(n).padStart(2, "0");
    return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
  }
  function fechaHoraCL(v) {
    const d = toDate(v);
    if (!d) return "—";
    const p = n => String(n).padStart(2, "0");
    return `${fechaCL(d)} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  // Para inputs date (YYYY-MM-DD)
  function isoDay(v) {
    const d = toDate(v);
    if (!d) return "";
    const p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  function hoyISO() { return isoDay(new Date()); }
  function diasHasta(v) {
    const d = toDate(v); if (!d) return null;
    return Math.ceil((d - new Date()) / 86400000);
  }

  /* ---------- Escape HTML ---------- */
  function esc(s) {
    if (s == null) return "";
    return String(s).replace(/[&<>"']/g, c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function initials(name) {
    if (!name) return "?";
    return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  }

  /* ---------- Badges de estado ---------- */
  const ESTADO_MAP = {
    // genéricos
    "pendiente": "warn", "en curso": "info", "en desarrollo": "info",
    "completado": "ok", "completada": "ok", "finalizado": "ok", "finalizada": "ok",
    "cerrada": "ok", "cerrado": "ok", "aprobado": "ok", "vigente": "ok", "activo": "ok", "activa": "ok",
    "vencido": "danger", "vencida": "danger", "atrasado": "danger", "crítico": "danger",
    "en revisión": "info", "revisión": "info", "borrador": "neutral", "enviado": "info",
    "devuelta": "danger", "observaciones": "warn", "sin iniciar": "neutral",
    "en seguimiento": "warn", "intervención": "danger", "dentro de meta": "ok",
    // solicitudes
    "enviada": "info", "completada por referente": "info", "cerrada por coordinación": "ok"
  };
  // Estados del control documental: cada uno con su propio color (no se repiten)
  const DOC_EST = { "borrador": "#8a94a6", "en revisión": "#e0912f", "en revision": "#e0912f", "vigente": "#1f9d57", "enviado a calidad": "#1e6fd0", "obsoleto": "#c62f3b" };
  function estadoBadge(estado) {
    const key = String(estado || "").toLowerCase().trim();
    if (DOC_EST[key]) return `<span class="badge badge--doc" style="background:${DOC_EST[key]};color:#fff;border-color:${DOC_EST[key]}">${esc(estado)}</span>`;
    let kind = ESTADO_MAP[key];
    if (!kind) { // respaldo por palabra clave
      if (/cerrad|complet|finaliz|vigente|aprobad|dentro de meta/.test(key)) kind = "ok";
      else if (/curso|gesti|revisi|respond|enviad|seguimiento/.test(key)) kind = "info";
      else if (/pendiente|observ|amarillo/.test(key)) kind = "warn";
      else if (/vencid|devuel|crític|interven|rojo|atrasad/.test(key)) kind = "danger";
      else kind = "neutral";
    }
    return `<span class="badge badge--${kind}">${esc(estado || "—")}</span>`;
  }

  /* ---------- Estados vacíos ---------- */
  function empty(msg, sub, icon) {
    return `<div class="empty">
      <span class="empty__icon">${icon || "🗂️"}</span>
      <div class="empty__title">${esc(msg || "Aún no hay registros disponibles.")}</div>
      ${sub ? `<div>${esc(sub)}</div>` : ""}
    </div>`;
  }

  /* ---------- Toasts ---------- */
  function toast(msg, kind) {
    let host = document.getElementById("toasts");
    if (!host) { host = document.createElement("div"); host.id = "toasts"; document.body.appendChild(host); }
    const el = document.createElement("div");
    el.className = "toast" + (kind ? " toast--" + kind : "");
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; setTimeout(() => el.remove(), 300); }, 3200);
  }

  /* ---------- Modal genérico ---------- */
  let _modalEl = null;
  function modal(opts) {
    closeModal();
    opts = opts || {};
    const back = document.createElement("div");
    back.className = "modal-backdrop";
    back.innerHTML = `
      <div class="modal ${opts.wide ? "modal--lg" : ""}" role="dialog" aria-modal="true">
        <div class="modal__head">
          <h3 class="card__title">${esc(opts.title || "")}</h3>
          <button class="btn-icon" data-close aria-label="Cerrar">✕</button>
        </div>
        <div class="modal__body">${opts.body || ""}</div>
        <div class="modal__foot">${opts.footer || `<button class="btn btn--ghost" data-close>Cerrar</button>`}</div>
      </div>`;
    document.body.appendChild(back);
    _modalEl = back;
    // Solo se cierra con ✕, Cancelar/Cerrar o la tecla Esc.
    // Hacer clic o soltar el mouse fuera de la ventana NO la cierra, para no
    // perder lo que se está escribiendo, seleccionando o copiando.
    back.addEventListener("click", e => {
      const btn = e.target.closest && e.target.closest("[data-close]");
      if (btn && back.contains(btn)) closeModal();
    });
    document.addEventListener("keydown", escClose);
    if (typeof opts.onMount === "function") opts.onMount(back.querySelector(".modal"));
    return back;
  }
  function escClose(e) { if (e.key === "Escape") closeModal(); }
  function closeModal() {
    if (_modalEl) { _modalEl.remove(); _modalEl = null; document.removeEventListener("keydown", escClose); }
  }

  /* ---------- Confirmación antes de eliminar ---------- */
  function confirmDelete(message, onConfirm) {
    modal({
      title: "Confirmar eliminación",
      body: `<p class="narrativo">${esc(message || "¿Deseas eliminar este registro? Esta acción no se puede deshacer.")}</p>`,
      footer: `<button class="btn btn--ghost" data-close>Cancelar</button>
               <button class="btn btn--danger" data-confirm>Eliminar</button>`,
      onMount(m) {
        m.querySelector("[data-confirm]").addEventListener("click", () => { closeModal(); onConfirm(); });
      }
    });
  }

  /* ---------- Constructor de formularios ---------- */
  // fields: [{name,label,type,required,options,value,full,hint,rows}]
  function formHTML(fields, values) {
    values = values || {};
    return `<div class="form-grid">` + fields.map(f => {
      const v = values[f.name] != null ? values[f.name] : (f.value != null ? f.value : "");
      const req = f.required ? "req" : "";
      const style = f.full ? 'style="grid-column:1/-1"' : "";
      const id = "fld-" + f.name + "-" + Math.random().toString(36).slice(2, 6);
      let control;
      if (f.type === "select") {
        control = `<select class="select" id="${id}" name="${f.name}">
          ${(f.placeholder ? `<option value="">${esc(f.placeholder)}</option>` : "")}
          ${(f.options || []).map(o => {
            const val = typeof o === "object" ? o.value : o;
            const lab = typeof o === "object" ? o.label : o;
            return `<option value="${esc(val)}" ${String(v) === String(val) ? "selected" : ""}>${esc(lab)}</option>`;
          }).join("")}
        </select>`;
      } else if (f.type === "multi") {
        // Varios valores (p. ej. varias unidades). Se guarda como "A, B, C" para que los
        // registros antiguos con un solo valor sigan funcionando igual.
        const vals = String(v || "").split(/\s*,\s*/).filter(x => x && x !== "—");
        control = `<div class="msel" data-msel>
          <input type="hidden" name="${f.name}" value="${esc(vals.join(", "))}">
          <div class="msel__chips">${vals.map(x => `<span class="msel__chip">${esc(x)}<button type="button" data-msel-rm="${esc(x)}" aria-label="Quitar ${esc(x)}">×</button></span>`).join("")}</div>
          <select class="select msel__add" id="${id}" aria-label="${esc(f.label)}"><option value="">${esc(f.placeholder || "+ Agregar…")}</option>
            ${(f.options || []).filter(o => (typeof o === "object" ? o.value : o) !== "—").map(o => { const val = typeof o === "object" ? o.value : o; const lab = typeof o === "object" ? o.label : o;
              return `<option value="${esc(val)}"${vals.includes(String(val)) ? " disabled" : ""}>${esc(lab)}</option>`; }).join("")}</select>
        </div>`;
      } else if (f.type === "textarea") {
        control = `<textarea class="textarea" id="${id}" name="${f.name}" rows="${f.rows || 3}">${esc(v)}</textarea>`;
      } else {
        control = `<input class="input" id="${id}" type="${f.type || "text"}" name="${f.name}" value="${esc(v)}" ${f.attrs || ""}>`;
      }
      return `<div class="field" ${style}>
        <label class="${req}" for="${id}">${esc(f.label)}</label>
        ${control}
        ${f.hint ? `<div class="kpi__sub">${esc(f.hint)}</div>` : ""}
      </div>`;
    }).join("") + `</div>`;
  }
  // Comportamiento del selector múltiple (delegado: funciona en cualquier formulario)
  function mselSync(box, list) {
    const hid = box.querySelector('input[type="hidden"]'); hid.value = list.join(", ");
    box.querySelector(".msel__chips").innerHTML = list.map(x => `<span class="msel__chip">${esc(x)}<button type="button" data-msel-rm="${esc(x)}" aria-label="Quitar ${esc(x)}">×</button></span>`).join("");
    box.querySelectorAll(".msel__add option").forEach(o => { if (o.value) o.disabled = list.includes(o.value); });
  }
  const mselList = box => String(box.querySelector('input[type="hidden"]').value || "").split(/\s*,\s*/).filter(Boolean);
  if (typeof document !== "undefined" && !window.__mselBound) {
    window.__mselBound = true;
    document.addEventListener("change", e => {
      const sel = e.target.closest && e.target.closest(".msel__add"); if (!sel || !sel.value) return;
      const box = sel.closest("[data-msel]"); const list = mselList(box);
      if (!list.includes(sel.value)) list.push(sel.value);
      sel.value = ""; mselSync(box, list);
    });
    document.addEventListener("click", e => {
      const b = e.target.closest && e.target.closest("[data-msel-rm]"); if (!b) return;
      e.preventDefault(); const box = b.closest("[data-msel]");
      mselSync(box, mselList(box).filter(x => x !== b.dataset.mselRm));
    });
  }
  function readForm(rootEl) {
    const data = {};
    rootEl.querySelectorAll("input,select,textarea").forEach(el => {
      if (!el.name) return;
      data[el.name] = el.type === "checkbox" ? el.checked : el.value.trim();
    });
    return data;
  }

  /* ---------- Descargas / exportación ---------- */
  function download(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  // Exporta filas a CSV (abre en Excel). rows: array de objetos; headers opcional.
  function exportCSV(filename, rows, headers) {
    if (!rows || !rows.length) { toast("No hay datos para exportar", "danger"); return; }
    headers = headers || Object.keys(rows[0]);
    const escCell = s => `"${String(s == null ? "" : s).replace(/"/g, '""')}"`;
    const csv = "﻿" + [headers.map(escCell).join(";")]
      .concat(rows.map(r => headers.map(h => escCell(r[h])).join(";"))).join("\r\n");
    download(filename.replace(/\.\w+$/, "") + ".csv", csv, "text/csv;charset=utf-8");
  }
  function printSection() { window.print(); }
  // Imprime SOLO un dashboard (el elemento dado), ordenado en A4 horizontal,
  // con encabezado institucional y fecha. No toca la página: trabaja sobre una copia.
  function buildPrintDash(el, title) {
    const old = document.getElementById("print-dash-root"); if (old) old.remove();
    const oldSt = document.getElementById("print-dash-page"); if (oldSt) oldSt.remove();
    const root = document.createElement("div"); root.id = "print-dash-root";
    const copy = el.cloneNode(true);
    copy.querySelectorAll(".no-print,button,.btn,[data-print-hide],.tabs,input[type=file]").forEach(n => n.remove());
    copy.querySelectorAll("select").forEach(sl => { const sp = document.createElement("span"); sp.className = "pd-sel"; sp.textContent = sl.options[sl.selectedIndex] ? sl.options[sl.selectedIndex].text : ""; sl.replaceWith(sp); });
    copy.querySelectorAll("input").forEach(i => { const sp = document.createElement("span"); sp.className = "pd-sel"; sp.textContent = i.value; i.replaceWith(sp); });
    copy.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
    copy.querySelectorAll("table").forEach(t => { const ths = [...t.querySelectorAll("thead th")]; const ix = ths.findIndex(th => /^acci[oó]n(es)?$/i.test(th.textContent.trim()));
      if (ix >= 0) t.querySelectorAll("tr").forEach(tr => { const c = tr.children[ix]; if (c) c.remove(); }); });
    root.innerHTML = `<div class="pd-head"><img src="assets/img/huap-logo.png" alt="HUAP"><div><div class="pd-ttl">${esc(title || "Dashboard")}</div>
      <div class="pd-sub">Unidad de Buenas Prácticas Clínicas – UBPC · Hospital de Urgencia Asistencia Pública</div></div>
      <div class="pd-date">Emitido ${esc(fechaCL(new Date()))}</div></div>`;
    root.appendChild(copy);
    document.body.appendChild(root);
    const st = document.createElement("style"); st.id = "print-dash-page"; st.textContent = "@page{size:A4 landscape;margin:0}"; document.head.appendChild(st);
    document.body.classList.add("print-dash");
  }
  function cleanPrintDash() {
    document.body.classList.remove("print-dash");
    ["print-dash-root", "print-dash-page"].forEach(id => { const n = document.getElementById(id); if (n) n.remove(); });
  }
  // Imprime SOLO un dashboard (el elemento dado), ordenado en A4 horizontal,
  // con encabezado institucional y fecha. Trabaja sobre una copia de la vista.
  function printDash(el, title) {
    if (!el) return;
    buildPrintDash(el, title);
    setTimeout(() => { try { window.print(); } catch (e) {} }, 60);
  }
  // Si se imprime con Ctrl+P en una pantalla con dashboard, usa el mismo formato.
  window.addEventListener("beforeprint", () => {
    if (document.body.classList.contains("print-dash")) return;
    const b = document.querySelector("[data-print-dash]");
    const el = b && document.querySelector(b.dataset.printDash);
    if (el && el.offsetParent !== null) buildPrintDash(el, b.dataset.printTitle);
  });
  window.addEventListener("afterprint", () => setTimeout(cleanPrintDash, 50));
  // Barra con el botón «Imprimir esta página» para un dashboard (target = selector).
  function printBar(target, title) {
    return `<div class="pd-bar no-print"><button class="btn btn--ghost btn--sm" data-print-dash="${esc(target)}" data-print-title="${esc(title)}">🖨️ Imprimir esta página</button></div>`;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-print-dash]"); if (!b) return;
    e.preventDefault(); printDash(document.querySelector(b.dataset.printDash), b.dataset.printTitle);
  });
  // Envuelve el contenido de una ventana de impresión para usar @page margin:0
  // (sin fecha, título, URL ni nº de página del navegador) y aun así tener
  // margen arriba/abajo en TODAS las hojas: thead/tfoot vacíos que se repiten.
  function printPaged(html, mm) {
    const sp = `<tr><td style="height:${mm || 12}mm;padding:0;border:0;background:none"></td></tr>`;
    return `<table style="width:100%;border-collapse:collapse;border:0;margin:0"><thead>${sp}</thead><tfoot>${sp}</tfoot><tbody><tr><td style="padding:0;border:0;background:none;text-align:inherit">${html}</td></tr></tbody></table>`;
  }

  // Exporta una tabla a Excel (.xls que abre en Excel con formato)
  function exportExcel(filename, rows, headers, title) {
    if (!rows || !rows.length) { toast("No hay datos para exportar", "danger"); return; }
    headers = headers || Object.keys(rows[0]);
    const th = headers.map(h => `<th style="background:#0f8f83;color:#fff;padding:6px;border:1px solid #ccc;text-align:left">${esc(h)}</th>`).join("");
    const trs = rows.map(r => `<tr>${headers.map(h => `<td style="padding:5px;border:1px solid #ddd">${esc(r[h] == null ? "" : r[h])}</td>`).join("")}</tr>`).join("");
    const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head>
      <body>${title ? `<h3>${esc(title)}</h3>` : ""}<table>${`<thead><tr>${th}</tr></thead>`}<tbody>${trs}</tbody></table></body></html>`;
    download(filename.replace(/\.\w+$/, "") + ".xls", "﻿" + html, "application/vnd.ms-excel");
  }

  // Regla institucional: todo informe impreso, PDF o Word lleva los párrafos justificados.
  const JUST_CSS = "p,li,dd,blockquote,.just,.rep-concl,.rep-p{text-align:justify;text-justify:inter-word;-webkit-hyphens:auto;hyphens:auto}";
  const JUST = `<style>${JUST_CSS}</style>`;
  // Exporta contenido HTML a Word (.doc que abre en Word)
  function exportWord(filename, title, innerHTML, extraCSS) {
    // Tamaño de página A4 con márgenes, para que el Word se vea como el PDF.
    const page = `<style>@page WordSection1{size:21cm 29.7cm;margin:1.4cm 1.6cm}div.WordSection1{page:WordSection1}</style>`;
    const styles = `<style>body{font-family:'Segoe UI',Arial,sans-serif;color:#17263d;font-size:11pt}
      h1,h2,h3{font-family:'Georgia',serif;color:#0d5044} table{border-collapse:collapse;width:100%;font-size:10pt}
      th{background:#0f8f83;color:#fff;text-align:center;padding:6px;border:1px solid #0f8f83}
      td{padding:5px;border:1px solid #ddd;text-align:center;vertical-align:middle} .muted{color:#5a6b84}</style>`;
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title || "")}</title>${page}${styles}${JUST}${extraCSS || ""}</head>
      <body><div class="WordSection1">${innerHTML}</div></body></html>`;
    download(filename.replace(/\.\w+$/, "") + ".doc", "﻿" + html, "application/msword");
  }

  window.UBPC = window.UBPC || {};
  window.UBPC.ui = {
    JUST, JUST_CSS,
    fechaCL, fechaHoraCL, isoDay, hoyISO, diasHasta,
    esc, initials, estadoBadge, empty, toast, modal, closeModal,
    confirmDelete, formHTML, readForm, download, exportCSV, exportExcel, exportWord, printSection, printPaged, printDash, printBar
  };
})();
