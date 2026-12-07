export const BASE_INDEMNIZATORIA_PARITARIA = Object.freeze({
  montoPorHectareaAnual: 323781.43,
  periodoVigencia: "01/10/2026 al 31/10/2026",
  notaEscalas:
    "Según la información disponible, no hay escalas publicadas para noviembre ni diciembre de 2026.",
});

const CAUSALES_FINALIZACION = new Set([
  "sin-renovacion-sin-causa",
  "articulo-34",
  "articulo-33",
]);

function crearFechaLocal(anio, mes, dia) {
  const fecha = new Date(0);
  fecha.setHours(0, 0, 0, 0);
  fecha.setFullYear(anio, mes - 1, dia);
  return fecha;
}

function analizarFechaLocal(fechaISO) {
  if (typeof fechaISO !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) {
    throw new Error("Ingresá una fecha de cese válida.");
  }

  const [anio, mes, dia] = fechaISO.split("-").map(Number);
  const fecha = crearFechaLocal(anio, mes, dia);

  if (
    fecha.getFullYear() !== anio ||
    fecha.getMonth() !== mes - 1 ||
    fecha.getDate() !== dia
  ) {
    throw new Error("Ingresá una fecha de cese válida.");
  }

  return fecha;
}

function formatearFechaISO(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

function calcularMesesCompletosDelCiclo(fechaCese, anioInicioCiclo) {
  let mesesCompletos = 0;

  for (
    let desplazamientoMes = 0;
    desplazamientoMes < 12;
    desplazamientoMes += 1
  ) {
    const ultimoDiaDelMes = new Date(
      anioInicioCiclo,
      4 + desplazamientoMes + 1,
      0,
    );
    ultimoDiaDelMes.setHours(0, 0, 0, 0);

    if (fechaCese >= ultimoDiaDelMes) {
      mesesCompletos += 1;
    }
  }

  return mesesCompletos;
}

export function calcularIndemnizacionContrato({
  cantidadHectareas,
  aniosAgricolasCompletosAnteriores,
  fechaCese,
  causalFinalizacion,
}) {
  const hectareas = Number(cantidadHectareas);
  const aniosAnteriores = Number(aniosAgricolasCompletosAnteriores);

  if (!Number.isFinite(hectareas) || hectareas <= 0) {
    throw new Error("La cantidad de hectáreas debe ser mayor que cero.");
  }

  if (!Number.isInteger(aniosAnteriores) || aniosAnteriores < 0) {
    throw new Error(
      "Los años agrícolas anteriores deben ser un entero no negativo.",
    );
  }

  if (!CAUSALES_FINALIZACION.has(causalFinalizacion)) {
    throw new Error("Seleccioná una causal de finalización.");
  }

  const fechaCeseLocal = analizarFechaLocal(fechaCese);
  const anioInicioCiclo =
    fechaCeseLocal.getMonth() >= 4
      ? fechaCeseLocal.getFullYear()
      : fechaCeseLocal.getFullYear() - 1;
  const inicioCiclo = crearFechaLocal(anioInicioCiclo, 5, 1);
  const finCiclo = crearFechaLocal(anioInicioCiclo + 1, 4, 30);
  const mesesCompletosDelCicloActual = calcularMesesCompletosDelCiclo(
    fechaCeseLocal,
    anioInicioCiclo,
  );

  const baseIndemnizatoriaTotal =
    hectareas * BASE_INDEMNIZATORIA_PARITARIA.montoPorHectareaAnual;
  const causalDelArticulo33 = causalFinalizacion === "articulo-33";
  const indemnizacionPorAntiguedad = causalDelArticulo33
    ? 0
    : baseIndemnizatoriaTotal * 0.2 * aniosAnteriores;
  const proporcionalFijoDelCicloActual = causalDelArticulo33
    ? 0
    : (baseIndemnizatoriaTotal * 0.2 * mesesCompletosDelCicloActual) / 12;

  return {
    cantidadHectareas: hectareas,
    aniosAgricolasCompletosAnteriores: aniosAnteriores,
    fechaCese: formatearFechaISO(fechaCeseLocal),
    causalFinalizacion,
    baseIndemnizatoriaParitariaPorHectarea:
      BASE_INDEMNIZATORIA_PARITARIA.montoPorHectareaAnual,
    baseIndemnizatoriaTotal,
    anioInicioCiclo,
    inicioCiclo: formatearFechaISO(inicioCiclo),
    finCiclo: formatearFechaISO(finCiclo),
    mesesCompletosDelCicloActual,
    indemnizacionPorAntiguedad,
    proporcionalFijoDelCicloActual,
    resultadoTotalMvp:
      indemnizacionPorAntiguedad + proporcionalFijoDelCicloActual,
    porcentajeDeCosechaIncluido: false,
  };
}
