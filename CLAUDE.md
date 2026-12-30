# Portal UBPC — reglas del proyecto

- **Todos los informes (impresión, PDF y Word) deben llevar los párrafos justificados.** Esto aplica a los informes existentes y a cualquier informe nuevo.
  - Ventanas de impresión: incluir `${UBPC.ui.JUST}` en el `<head>`.
  - Word: `U.ui.exportWord` ya lo incluye.
  - En el portal: los estilos `.reporte p/li` y `@media print` en `assets/css/styles.css` ya lo aplican.
- Los informes son formales (van a jefaturas):
  - sin símbolos técnicos (Σ, num/den) ni recuadros ⚠️ en la versión impresa;
  - encabezado HUAP / UBPC;
  - firma del «Enfermero Coordinador · Unidad de Buenas Prácticas Clínicas».
- No inventar datos.
- No registrar datos identificables de pacientes.
- No modificar los registros originales.
- Subir la versión de caché en `index.html` (`?v=`) en cada cambio de JS o CSS.
