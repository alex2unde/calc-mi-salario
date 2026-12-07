export function registrarDescargaPDF({
  nombreArchivo = "sueldo-calculado.pdf",
} = {}) {
  const botonDescarga = document.getElementById("botonPDF");

  if (!botonDescarga || botonDescarga.dataset.pdfCompartidoRegistrado === "true") {
    return;
  }

  botonDescarga.dataset.pdfCompartidoRegistrado = "true";
  botonDescarga.addEventListener("click", async () => {
    const capturaAqui = document.getElementById("divPDF");

    if (!capturaAqui || capturaAqui.dataset.pdfReady === "false") {
      alert("Primero realizá el cálculo para generar el PDF.");
      return;
    }

    async function generadorDisponible() {
      try {
        const listo = Boolean(await window.html2pdfReady);
        return listo && typeof window.html2pdf === "function";
      } catch {
        return false;
      }
    }

    function abrirDialogoImpresion() {
      alert(
        "El generador PDF no está disponible. Se abrirá el diálogo de impresión; elegí «Guardar como PDF» para guardar el archivo.",
      );

      const copiaParaImprimir = capturaAqui.cloneNode(true);
      copiaParaImprimir.removeAttribute("id");
      copiaParaImprimir.id = "pdfFallbackPrint";
      copiaParaImprimir.classList.add("forzar-PDF");
      document.body.append(copiaParaImprimir);
      document.body.classList.add("imprimir-solo-pdf");

      let temporizadorLimpieza;
      const limpiarPreparacion = () => {
        window.removeEventListener("afterprint", limpiarPreparacion);
        window.clearTimeout(temporizadorLimpieza);
        document.body.classList.remove("imprimir-solo-pdf");
        copiaParaImprimir.remove();
      };

      window.addEventListener("afterprint", limpiarPreparacion, { once: true });

      try {
        temporizadorLimpieza = window.setTimeout(limpiarPreparacion, 60000);
        window.print();
      } catch {
        limpiarPreparacion();
      }
    }

    if (!(await generadorDisponible())) {
      abrirDialogoImpresion();
      return;
    }

    capturaAqui.classList.add("forzar-PDF");

    const configPDF = {
      margin: 5,
      filename: nombreArchivo,
      image: { type: "jpeg", quality: 0.98 },
      pagebreak: { mode: ["css", "legacy"] },
      html2canvas: {
        scale: 2,
        useCORS: true,
        letterRendering: true,
        scrollY: 0,
        ignoreElements: (element) => element.classList.contains("no-pdf"),
      },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    };

    try {
      await window.html2pdf().set(configPDF).from(capturaAqui).save();
    } catch {
      abrirDialogoImpresion();
    } finally {
      capturaAqui.classList.remove("forzar-PDF");
    }
  });
}
