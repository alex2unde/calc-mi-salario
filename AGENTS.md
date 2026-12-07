# Instrucciones para Codex

## Proyecto y estructura
- SueldoBodega es una PWA hecha con HTML, CSS y JavaScript Vanilla, con soporte offline mediante el Service Worker.
- Respeta la arquitectura y los patrones existentes. Verifica en los archivos las rutas y los nombres antes de documentarlos o modificarlos.
- Las calculadoras son independientes por categoría. La estructura verificada es: Bodega (`calculadora.html` e `indemnizacion.html`), Viña (`calculadora-viña.html` e `indemnizacion-viña.html`) y Contratistas (`calculadora-contrato.html`). Contratistas aún no tiene una página separada de indemnización; vuelve a verificarlo antes de documentar o implementar cambios relacionados.

## Cálculos
- No traslades fórmulas entre Bodega, Viña y Contratistas sin respaldo documental aplicable a la categoría.
- Antes de programar cambios en cálculos legales, analiza las fuentes aplicables y separa las reglas confirmadas de los puntos pendientes.

## Cambios y validación
- Mantén los cambios pequeños y aislados. No refactorices páginas existentes ni agregues dependencias sin autorización.
- Preserva el funcionamiento offline. Actualiza el Service Worker solo cuando un cambio aprobado lo requiera.
- No hagas commit ni push sin autorización explícita.
- Sigue las instrucciones del usuario sobre si revisar o ejecutar pruebas.
