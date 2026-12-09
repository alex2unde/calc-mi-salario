const instanciasPorContenedor = new WeakMap();

function fechaActualLocal() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0");
  const dia = String(hoy.getDate()).padStart(2, "0");
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function formatoMoneda(valor) {
  return `$${valor.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Monta una tarjeta de indemnización rápida y delega el cálculo en el controlador.
 * @param {{ contenedor: Element, calcular: (fechaInicio: string, fechaFin: string) => object, urlCalculadoraTradicional: string, idPrefix: string, obtenerAclaracionResultado?: () => string }} opciones
 */
export function crearTarjetaIndemnizacionRapida({
  contenedor,
  calcular,
  urlCalculadoraTradicional,
  idPrefix,
  obtenerAclaracionResultado,
}) {
  if (!contenedor || typeof contenedor.appendChild !== "function") {
    throw new TypeError("Se requiere un contenedor para la tarjeta.");
  }
  if (typeof calcular !== "function") {
    throw new TypeError("Se requiere una función para calcular la indemnización.");
  }
  if (
    typeof urlCalculadoraTradicional !== "string" ||
    urlCalculadoraTradicional.length === 0
  ) {
    throw new TypeError("Se requiere la URL de la calculadora tradicional.");
  }
  if (typeof idPrefix !== "string" || !/^[a-z][a-z0-9-]*$/i.test(idPrefix)) {
    throw new TypeError("La identificación debe comenzar con una letra.");
  }

  const instanciaExistente = instanciasPorContenedor.get(contenedor);
  if (instanciaExistente) {
    return instanciaExistente;
  }

  const ids = {
    tarjeta: `${idPrefix}-indemnizacion-rapida`,
    titulo: `${idPrefix}-titulo-indemnizacion-rapida`,
    botonSi: `${idPrefix}-calcular-indemnizacion-si`,
    botonNo: `${idPrefix}-calcular-indemnizacion-no`,
    formulario: `${idPrefix}-formulario-indemnizacion-rapida`,
    fechaIngreso: `${idPrefix}-fecha-ingreso-rapida`,
    error: `${idPrefix}-error-indemnizacion-rapida`,
    resultado: `${idPrefix}-resultado-indemnizacion-rapida`,
    enlace: `${idPrefix}-calculadora-tradicional`,
  };

  if (Object.values(ids).some((id) => document.getElementById(id))) {
    throw new Error("La identificación de la tarjeta ya está en uso.");
  }

  const tarjeta = document.createElement("section");
  tarjeta.className = "indemnizacion-rapida";
  tarjeta.id = ids.tarjeta;
  tarjeta.setAttribute("aria-labelledby", ids.titulo);
  tarjeta.hidden = true;
  tarjeta.innerHTML = `
    <h3 id="${ids.titulo}">¿Querés calcular tu indemnización?</h3>
    <div class="indemnizacion-rapida__opciones">
      <button class="btnCalc" id="${ids.botonSi}" type="button">
        Sí, calcular
      </button>
      <button class="btnCalc" id="${ids.botonNo}" type="button">
        Ahora no
      </button>
    </div>
    <div id="${ids.formulario}" hidden>
      <label for="${ids.fechaIngreso}">Fecha de ingreso</label>
      <input
        class="indemnizacion-rapida__fecha"
        id="${ids.fechaIngreso}"
        type="date"
      />
      <p id="${ids.error}" role="alert" aria-live="polite"></p>
      <div id="${ids.resultado}" aria-live="polite" hidden></div>
    </div>
  `;

  const botonSi = tarjeta.querySelector(`#${ids.botonSi}`);
  const botonNo = tarjeta.querySelector(`#${ids.botonNo}`);
  const formulario = tarjeta.querySelector(`#${ids.formulario}`);
  const fechaIngreso = tarjeta.querySelector(`#${ids.fechaIngreso}`);
  const errorIndemnizacion = tarjeta.querySelector(`#${ids.error}`);
  const resultadoIndemnizacion = tarjeta.querySelector(`#${ids.resultado}`);
  let calcularSeleccionado = false;

  const enlaceTradicional = document.createElement("a");
  enlaceTradicional.id = ids.enlace;
  enlaceTradicional.href = urlCalculadoraTradicional;
  enlaceTradicional.textContent = "Realizar un cálculo más detallado";

  function limpiarResultado() {
    errorIndemnizacion.textContent = "";
    resultadoIndemnizacion.hidden = true;
    resultadoIndemnizacion.replaceChildren();
  }

  function mostrarResultado(calculo) {
    const aclaracionResultado =
      typeof obtenerAclaracionResultado === "function"
        ? obtenerAclaracionResultado()
        : "";

    resultadoIndemnizacion.innerHTML = `
      <h4 class="h4-total">Total estimado</h4>
      <p class="resultadoFinal">${formatoMoneda(calculo.total)}</p>
      ${
        aclaracionResultado
          ? `<p class="aviso-simulacion" role="note">${aclaracionResultado}</p>`
          : ""
      }
      <details>
        <summary>Ver desglose de conceptos</summary>
        <div class="resultado1"><span>Indemnización por antigüedad:</span><span>${formatoMoneda(calculo.indemnizacionAntiguedad)}</span></div>
        <div class="resultado1"><span>Aguinaldo proporcional:</span><span>${formatoMoneda(calculo.SACaguinaldo)}</span></div>
        <div class="resultado1"><span>Vacaciones proporcionales:</span><span>${formatoMoneda(calculo.vacacionesProp)}</span></div>
        <div class="resultado1"><span>SAC de vacaciones:</span><span>${formatoMoneda(calculo.SACvacaciones)}</span></div>
        <div class="resultado1"><span>Integración del mes de despido:</span><span>${formatoMoneda(calculo.intMesDespido)}</span></div>
        <div class="resultado1"><span>SAC de integración:</span><span>${formatoMoneda(calculo.intMesDespidoSAC)}</span></div>
      </details>
      <small>Estimación orientativa basada en el sueldo actual. El importe puede diferir de la indemnización que corresponda según el historial salarial y las circunstancias de la relación laboral.</small>
    `;

    const parrafoEnlace = document.createElement("p");
    parrafoEnlace.appendChild(enlaceTradicional);
    resultadoIndemnizacion.appendChild(parrafoEnlace);
    resultadoIndemnizacion.hidden = false;
  }

  function actualizarResultado() {
    limpiarResultado();

    const fechaInicio = fechaIngreso.value;
    if (!fechaInicio) {
      return;
    }

    const fechaFin = fechaActualLocal();
    if (fechaInicio > fechaFin) {
      errorIndemnizacion.textContent =
        "La fecha de ingreso no puede ser posterior a la fecha actual.";
      return;
    }
    if (!fechaIngreso.validity.valid) {
      errorIndemnizacion.textContent = "Ingresá una fecha de ingreso válida.";
      return;
    }

    try {
      const calculo = calcular(fechaInicio, fechaFin);
      mostrarResultado(calculo);
    } catch {
      errorIndemnizacion.textContent =
        "No se pudo calcular la estimación. Revisá la fecha y volvé a intentar.";
    }
  }

  botonSi.addEventListener("click", () => {
    calcularSeleccionado = true;
    formulario.hidden = false;
    fechaIngreso.max = fechaActualLocal();
    fechaIngreso.focus();
    actualizarResultado();
  });

  botonNo.addEventListener("click", () => {
    calcularSeleccionado = false;
    formulario.hidden = true;
    tarjeta.hidden = true;
    limpiarResultado();
  });

  fechaIngreso.addEventListener("input", actualizarResultado);
  contenedor.appendChild(tarjeta);

  const instancia = Object.freeze({
    mostrar() {
      tarjeta.hidden = false;
      fechaIngreso.max = fechaActualLocal();
      if (calcularSeleccionado) {
        actualizarResultado();
      }
    },
  });

  instanciasPorContenedor.set(contenedor, instancia);
  return instancia;
}
