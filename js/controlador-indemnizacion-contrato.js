import { montarNavegacionInferior } from "./navegacion-compartida.js";
import { registrarDescargaPDF } from "./pdf-compartido.js";
import {
  BASE_INDEMNIZATORIA_PARITARIA,
  calcularIndemnizacionContrato,
} from "./modelo-indemnizacion-contrato.js";

montarNavegacionInferior();
registrarDescargaPDF({
  nombreArchivo: "estimacion-indemnizacion-contratistas.pdf",
});

const formulario = document.getElementById("formulario-indemnizacion-contrato");
const campoHectareas = document.getElementById("cantidadHectareas");
const campoAniosAnteriores = document.getElementById(
  "aniosAgricolasCompletosAnteriores",
);
const campoFechaCese = document.getElementById("fechaCese");
const campoCausal = document.getElementById("causalFinalizacion");
const contenedorResultado = document.getElementById(
  "resultadoIndemnizacionContrato",
);
const contenedorDatosPDF = document.getElementById("datosCalculoPDF");
const contenedorPDF = document.getElementById("divPDF");

const formatoMoneda = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function fechaLocalParaInput(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

function formatearFecha(fechaISO) {
  const [anio, mes, dia] = fechaISO.split("-");
  return `${dia}/${mes}/${anio}`;
}

function crearFilaResultado(etiqueta, valor) {
  const fila = document.createElement("div");
  fila.className = "resultado1";

  const textoEtiqueta = document.createElement("span");
  textoEtiqueta.textContent = etiqueta;
  const textoValor = document.createElement("span");
  textoValor.textContent = valor;

  fila.append(textoEtiqueta, textoValor);
  return fila;
}

function mostrarBaseParitaria() {
  const detalleBase = document.getElementById("baseParitariaDetalle");
  detalleBase.textContent =
    `Última base paritaria cargada: ${formatoMoneda.format(BASE_INDEMNIZATORIA_PARITARIA.montoPorHectareaAnual)} por hectárea y año. ` +
    `Período publicado: ${BASE_INDEMNIZATORIA_PARITARIA.periodoVigencia}. ` +
    `${BASE_INDEMNIZATORIA_PARITARIA.notaEscalas} No se presenta como vigente fuera de ese período.`;
}

function textoDeCausal(causalFinalizacion) {
  if (causalFinalizacion === "articulo-34") {
    return "Supuesto seleccionado: incumplimiento del empleador (artículo 34). Se aplica la estimación si se configuran las condiciones estatutarias; esta herramienta no comprueba hechos, emplazamientos ni pruebas.";
  }

  if (causalFinalizacion === "articulo-33") {
    return "Supuesto seleccionado: causal prevista en el artículo 33 atribuida al contratista. Si se configura una causal estatutaria, el resultado es cero. Esta herramienta no comprueba los hechos.";
  }

  return "Supuesto seleccionado: no renovación o rescisión sin causa justificada. La herramienta registra esta selección y no verifica las circunstancias de la finalización.";
}

function presentarDatosEntradaPDF(calculo) {
  const titulo = document.createElement("h3");
  titulo.textContent = "Datos de la estimación";

  const textoHectareas = new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 6,
  }).format(calculo.cantidadHectareas);
  const textoCausal = campoCausal.selectedOptions[0].textContent.trim();
  const filas = [
    crearFilaResultado("Hectáreas:", `${textoHectareas} ha`),
    crearFilaResultado(
      "Años agrícolas completos anteriores:",
      String(calculo.aniosAgricolasCompletosAnteriores),
    ),
    crearFilaResultado("Fecha de cese:", formatearFecha(calculo.fechaCese)),
    crearFilaResultado("Causal seleccionada:", textoCausal),
  ];

  contenedorDatosPDF.replaceChildren(titulo, ...filas);
  contenedorDatosPDF.hidden = false;
}

function presentarResultado(calculo) {
  const filas = [
    crearFilaResultado(
      "Base indemnizatoria total (hectáreas × base por hectárea):",
      formatoMoneda.format(calculo.baseIndemnizatoriaTotal),
    ),
    crearFilaResultado(
      `Antigüedad (${calculo.aniosAgricolasCompletosAnteriores} años):`,
      formatoMoneda.format(calculo.indemnizacionPorAntiguedad),
    ),
    crearFilaResultado(
      `Proporcional del ciclo (${calculo.mesesCompletosDelCicloActual}/12 meses):`,
      formatoMoneda.format(calculo.proporcionalFijoDelCicloActual),
    ),
  ];

  const total = document.createElement("p");
  total.className = "resultadoFinal";
  total.textContent = `Total: ${formatoMoneda.format(calculo.resultadoTotalMvp)}`;

  const ciclo = document.createElement("p");
  ciclo.textContent =
    `Ciclo asumido para la fecha de cese: ${formatearFecha(calculo.inicioCiclo)} al ${formatearFecha(calculo.finCiclo)}. ` +
    `Se cuentan ${calculo.mesesCompletosDelCicloActual} meses completos.`;

  const causal = document.createElement("p");
  causal.textContent = textoDeCausal(calculo.causalFinalizacion);

  contenedorResultado.replaceChildren(...filas, total, ciclo, causal);
  presentarDatosEntradaPDF(calculo);
  contenedorPDF.dataset.pdfReady = "true";
}

function actualizarValidezHectareas() {
  const hectareas = Number(campoHectareas.value);
  campoHectareas.setCustomValidity(
    campoHectareas.value !== "" && Number.isFinite(hectareas) && hectareas > 0
      ? ""
      : "Ingresá una cantidad de hectáreas mayor que cero.",
  );
}

campoFechaCese.value = fechaLocalParaInput(new Date());
mostrarBaseParitaria();
campoHectareas.addEventListener("input", actualizarValidezHectareas);

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const calculo = calcularIndemnizacionContrato({
    cantidadHectareas: campoHectareas.value,
    aniosAgricolasCompletosAnteriores: campoAniosAnteriores.value,
    fechaCese: campoFechaCese.value,
    causalFinalizacion: campoCausal.value,
  });

  presentarResultado(calculo);
});
