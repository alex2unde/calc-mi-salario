import { montarNavegacionInferior } from "./navegacion-compartida.js";
import { registrarDescargaPDF } from "./pdf-compartido.js";
import { crearTarjetaIndemnizacionRapida } from "./componentes/indemnizacion-rapida.js";
import {
  valorHora,
  DIVISOR_JORNALERO,
  verificarHorasHabiles,
  calculoBaseJornal,
  diaDelJornal,
  calcularSuspensionJornal,
  calculoPresPerfecto,
  antiguedadViña,
  MENSAJES_ANTIGUEDAD_VINA,
  ASIGNACION_VINA,
  REFRIGERIO_VIÑA,
  SEPELIO_VIÑA,
  valorDiaViña,
  valorHoraViña,
  horasExtra50,
  horasExtra100,
  sumaHaberesViña,
  jubilacion,
  ley19032,
  obraSocial,
  sindicato,
  totalDescuentos,
  valorDiaEfectivo,
  calcularSuspensionEfectivo,
  cotizacionDolar,
  convertirPesosADolares,
  cotizacionReal,
  convertirPesosAReales,
  cotizacionChileno,
  convertirAchilenos,
  calcularIndemnizacionRapidaViña,
} from "./modelo.js";

montarNavegacionInferior();

const botonMenu = document.getElementById("menu");
const navDesplega = document.getElementById("nav__links");

botonMenu.addEventListener("click", () => {
  navDesplega.classList.toggle("active");
});

registrarDescargaPDF();

let simulacionParitariaVinaActiva = false;
let opcionParitariaVinaElegida = null;

//variable dinamica para trabajar con diferentes liquidaciones--------------------------------------------
// let tipoDePago = "mensual";
// const botonQuincenal = document.getElementById("quincenal");
// const botonMensual = document.getElementById("mensual");

// botonQuincenal.addEventListener("click", () => {
//   tipoDePago = "quincenal";

//   botonQuincenal.classList.add("activo");
//   botonMensual.classList.remove("activo");
// });

// botonMensual.addEventListener("click", () => {
//   tipoDePago = "mensual";

//   botonMensual.classList.add("activo");
//   botonQuincenal.classList.remove("activo");
// });

// Variable global y excuchadores para saber si el operario es efectivo o temporario----------------------
let tipoDeOperario = "efectivo";

const opcionMesOp = document.getElementById("selectMes");
const btnTemporario = document.getElementById("temporario");
const btnEfectivo = document.getElementById("efectivo");

btnTemporario.addEventListener("click", () => {
  tipoDeOperario = "temporario";

  opcionMesOp.classList.add("visible");
  btnTemporario.classList.add("activo");
  btnEfectivo.classList.remove("activo");
});

btnEfectivo.addEventListener("click", () => {
  tipoDeOperario = "efectivo";

  opcionMesOp.classList.remove("visible");
  btnEfectivo.classList.add("activo");
  btnTemporario.classList.remove("activo");
});

//por ahora no va a funcionar.
//funcion que verifica si el checkbox de insalubre esta seleccionado.
// const insalubre = document.getElementById("checkInsalubre");
// const divInputDiasInsalubre = document.getElementById("divInputDiasInsalubre");
// const diasInsalubre = document.getElementById("diasInsalubre");
// let cantidadDiasInsalubre = 0;

// insalubre.addEventListener("change", () => {
//   if (insalubre.checked) {
//     divInputDiasInsalubre.classList.add("visible");
//     cantidadDiasInsalubre = Number(
//       document.getElementById("diasInsalubre").value || 0,
//     );
//   } else {
//     divInputDiasInsalubre.classList.remove("visible");
//     diasInsalubre.value = 0;
//     cantidadDiasInsalubre = 0;
//   }
// });

//funcion que recoge los datos que el usuario ingresa en el formulario de viña.
function obtencionDatos() {
  const numeroMes = Number(document.getElementById("opcionesMes").value);
  const basicoCategoriaViña = Number(
    document.getElementById("opcionesCat-viña").value,
  );
  const antiguedadViñaSelect = Number(
    document.getElementById("opcionesAnt").value,
  );
  const radioMesCompleto = document.getElementById("mesCompleto1").checked;
  const inpHoras50 = Number(document.getElementById("horasEx50").value);
  const inpHoras100 = Number(document.getElementById("horasEx100").value);
  const diasSuspension = Number(
    document.getElementById("dias-suspencion").value || 0,
  );
  const porcentajeAumento = simulacionParitariaVinaActiva
    ? Number(document.getElementById("porcentajeAumentoVina").value || 0)
    : 0;
  // const checkboxVendimia = document.getElementById("checkVendimia").checked;

  //estructuramos
  return {
    basicoCategoriaViña,
    antiguedadViñaSelect,
    radioMesCompleto,
    inpHoras50,
    inpHoras100,
    diasSuspension,
    porcentajeAumento,
    // checkboxVendimia,
    numeroMes,
  };
}

//funcion para calcular el sueldo neto de viña, usando las formulas de la funcion modelo.js.
async function controladorPrincipalViña() {
  //des-estructura.
  const {
    basicoCategoriaViña,
    antiguedadViñaSelect,
    radioMesCompleto,
    inpHoras50,
    inpHoras100,
    diasSuspension,
    porcentajeAumento,
    // checkboxVendimia, -se comenta por si despues se implementa-
    numeroMes,
  } = obtencionDatos();

  const aplicarAumentoParitario = (importe) =>
    importe * (1 + porcentajeAumento / 100);
  const basicoCategoriaSimulado = aplicarAumentoParitario(
    basicoCategoriaViña,
  );
  const asignacionMensualSimulada = aplicarAumentoParitario(ASIGNACION_VINA);
  const refrigerioMensualSimulado = aplicarAumentoParitario(REFRIGERIO_VIÑA);
  const sepelioSimulado = aplicarAumentoParitario(SEPELIO_VIÑA);

  let basico = 0;
  let valorDiaSuspension = 0;
  let suspenciones = 0;
  let horasHabilesDelMes = 0;
  let valorDia = 0;
  let suspensionJornal = 0;
  let refrigerio_temporario = 0;
  let asignacion_temporario = 0;

  if (tipoDeOperario === "efectivo") {
    //sacamos el basico de la categoria elegida en el select.
    basico = basicoCategoriaSimulado;
    console.log("basico", basico);
    valorDiaSuspension = valorDiaEfectivo(basico); //basico / 25
    console.log("valorDiaSuspension", valorDiaSuspension);
    suspenciones = calcularSuspensionEfectivo(
      diasSuspension,
      valorDiaSuspension,
    );
    console.log("suspenciones", suspenciones);
  } else {
    const precioHora = valorHora(basicoCategoriaSimulado, DIVISOR_JORNALERO);
    console.log("precioHora", precioHora);
    horasHabilesDelMes = verificarHorasHabiles(numeroMes);
    console.log("horasHabilesDelMes", horasHabilesDelMes);
    const diasTrabajados = Math.floor(horasHabilesDelMes / 8);
    console.log("diasTrabajados", diasTrabajados);
    basico = calculoBaseJornal(precioHora, horasHabilesDelMes);
    console.log("basico", basico);
    valorDia = diaDelJornal(precioHora);
    console.log("valorDia", valorDia);
    suspensionJornal = calcularSuspensionJornal(diasSuspension, valorDia);
    console.log("suspensionJornal", suspensionJornal);
    refrigerio_temporario = (refrigerioMensualSimulado / 25) * diasTrabajados;
    console.log("refrigerio_temporario", refrigerio_temporario);
    asignacion_temporario = (asignacionMensualSimulada / 25) * diasTrabajados;
    console.log("asignacion_temporario", asignacion_temporario);
  }

  // ------------------------antiguedad--------------------------
  //multiplica el basico por 2.5%.
  const calculoAntiguedadViña = antiguedadViña(basico);
  console.log("calculoAntiguedadViña", calculoAntiguedadViña);
  //numero de años de antiguedad por el calculo del 2.5% del basico.
  const antiguedadViñacorrespondiente =
    calculoAntiguedadViña * antiguedadViñaSelect;
  console.log("antiguedadViña", antiguedadViñacorrespondiente);
  //segun la opcion elegida en el select, muestra un mensaje con la cantidad de años.
  const mensajeAntiguedadViña = MENSAJES_ANTIGUEDAD_VINA[antiguedadViñaSelect];
  console.log("mensajeAntiguedadViña", mensajeAntiguedadViña);

  //-------------------------valor hora y dia (efectivo/ mensual) para horas extras----------------
  const valorDiaViña_var = valorDiaViña(basico, antiguedadViñacorrespondiente); //b + a / 25
  console.log("valorDiaViña", valorDiaViña_var);
  const valorHoraViña_var = valorHoraViña(valorDiaViña_var); //v / 8 || / 6
  console.log("valorHoraViña", valorHoraViña_var);

  //-------------------------horas extras--------------------------
  const horasExtra50_var = horasExtra50(valorHoraViña_var); //valor de la hora con antiguedad * 1.5
  console.log("horasExtra50", horasExtra50_var);
  const valorFinalHorasExtra50 = horasExtra50_var * inpHoras50;
  console.log("valorFinalHorasExtra50", valorFinalHorasExtra50);
  const horasExtra100_var = horasExtra100(valorHoraViña_var); //valor de la hora con antiguedad * 2
  console.log("horasExtra100", horasExtra100_var);
  const valorFinalHorasExtra100 = horasExtra100_var * inpHoras100;
  console.log("valorFinalHorasExtra100", valorFinalHorasExtra100);

  // ------------------------presentismo--------------------------
  // Premio mensual a la asistencia de la escala CCT 154/91 nov-dic 2026.
  // El 5% del Obrero Común se redondea hacia arriba al peso: $24.591.
  let presentismo = aplicarAumentoParitario(24591);
  console.log("presentismo", presentismo);
  //si el radio button de mes completo no esta seleccionado, o se selecciono "NO", el presentismo es 0.
  if (!radioMesCompleto) {
    presentismo = 0;
  }

  // ------------------------asignaciones--------------------------
  console.log("refrigerio", refrigerioMensualSimulado);
  console.log("asignacion", asignacionMensualSimulada);
  const noRemunerativos =
    refrigerioMensualSimulado + asignacionMensualSimulada;
  console.log("noRemunerativos_efectivo", noRemunerativos);
  const noRemunerativosTemp = refrigerio_temporario + asignacion_temporario;
  console.log("noRemunerativos_temporario", noRemunerativosTemp);

  //------------------------calculos finales--------------------------
  const sumatoria = sumaHaberesViña(
    basico,
    antiguedadViñacorrespondiente,
    presentismo,
    valorFinalHorasExtra50,
    valorFinalHorasExtra100,
  );
  console.log("sueldoFinalViña", sumatoria);

  //------------------------Deducciones--------------------------
  const jubilacion_var = jubilacion(sumatoria);
  console.log("jubilacion", jubilacion_var);
  const ley19032_var = ley19032(sumatoria);
  console.log("ley19032", ley19032_var);
  const obraSocial_var = obraSocial(sumatoria);
  console.log("obraSocial", obraSocial_var);
  const sindicato_var = sindicato(sumatoria);
  console.log("sindicato", sindicato_var);
  console.log("sepelio", sepelioSimulado);

  const totalDescuentos_var = totalDescuentos(
    sepelioSimulado,
    jubilacion_var,
    ley19032_var,
    sindicato_var,
    obraSocial_var,
    suspenciones,
  );
  console.log("totalDescuentos", totalDescuentos_var);

  //------------------------total final--------------------------
  let totalFinal = 0;
  if (tipoDeOperario === "efectivo") {
    totalFinal = sumatoria - totalDescuentos_var + noRemunerativos;
  } else {
    totalFinal = sumatoria - totalDescuentos_var + noRemunerativosTemp;
  }
  console.log("totalFinal", totalFinal);

  //--------------------cotizaciones---------------------------------
  const dolarVenta = await cotizacionDolar();
  const totalEnDolares = convertirPesosADolares(totalFinal, dolarVenta);

  const realVenta = await cotizacionReal();
  const totalEnReales = convertirPesosAReales(totalFinal, realVenta);

  const chilenoVenta = await cotizacionChileno();
  const totalEnChilenos = convertirAchilenos(totalFinal, chilenoVenta);

  //------------------------retorno de valores operarios efectivos--------------------------
  return {
    basico,
    antiguedadViñacorrespondiente,
    mensajeAntiguedadViña,
    presentismo,
    REFRIGERIO_VIÑA: refrigerioMensualSimulado,
    ASIGNACION_VINA: asignacionMensualSimulada,
    jubilacion_var,
    ley19032_var,
    sindicato_var,
    obraSocial_var,
    suspenciones,
    diasSuspension,
    SEPELIO_VIÑA: sepelioSimulado,
    porcentajeAumento,
    valorFinalHorasExtra50,
    valorFinalHorasExtra100,
    refrigerio_temporario,
    asignacion_temporario,
    sumatoria,
    totalDescuentos_var,
    totalFinal,
    totalEnDolares,
    totalEnReales,
    totalEnChilenos,
    tipoDeOperario,
  };
}

function formatearConversionDisponible(valor, locale, opciones) {
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    return "No disponible";
  }

  return valor.toLocaleString(locale, opciones);
}

const formatoPorcentajeParitariaViña = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatearPorcentajeParitariaViña(porcentaje) {
  return formatoPorcentajeParitariaViña.format(porcentaje);
}

function configurarControlAyudaViña(boton, explicacion, etiqueta) {
  boton.addEventListener("click", () => {
    const estabaAbierto = boton.getAttribute("aria-expanded") === "true";
    const quedaAbierto = !estabaAbierto;

    boton.setAttribute("aria-expanded", String(quedaAbierto));
    boton.setAttribute(
      "aria-label",
      `${quedaAbierto ? "Ocultar" : "Mostrar"} ${etiqueta}`,
    );
    explicacion.hidden = !quedaAbierto;
  });
}

function crearAvisoSimulacionViña(porcentajeAumento) {
  if (!(porcentajeAumento > 0)) {
    return "";
  }

  const porcentajeTexto = formatearPorcentajeParitariaViña(porcentajeAumento);

  return `
    <div class="aviso-simulacion" id="avisoSimulacionResultadoVina" role="note">
      <strong>SIMULACIÓN HIPOTÉTICA DE AUMENTO: ${porcentajeTexto}%</strong>
      <button
        class="simulacion-aumento__boton-ayuda no-pdf"
        id="botonAyudaAvisoSimulacionVina"
        type="button"
        aria-label="Mostrar explicación de la simulación de Viña"
        aria-expanded="false"
        aria-controls="explicacionAvisoSimulacionVina"
      >
        ?
      </button>
      <p class="aviso-simulacion__explicacion" id="explicacionAvisoSimulacionVina" hidden>
        Escenario hipotético uniforme aplicado a la escala de Viña cargada de
        noviembre-diciembre de 2026. Cubre básicos, premio de asistencia,
        asignación, refrigerio y sepelio (que se conserva como descuento);
        antigüedad, horas extras y descuentos sobre haberes se recalculan. En
        temporarios, asignación y refrigerio se aumentan antes del prorrateo.
        Se conserva la lógica actual de suspensiones; en temporarios, el importe
        de suspensión calculado no se refleja en el descuento final.
        No es una escala futura oficial ni una liquidación oficial. Se conserva
        el descuento sindical actual del 2%; no se incorpora el aporte solidario
        del 1,5% ni la contribución patronal OSPAV.
      </p>
    </div>
  `;
}

function imprimirviña(resultado) {
  const divVistaResultado = document.getElementById("resultado");

  const {
    basico,
    antiguedadViñacorrespondiente,
    mensajeAntiguedadViña,
    presentismo,
    REFRIGERIO_VIÑA,
    ASIGNACION_VINA,
    jubilacion_var,
    ley19032_var,
    sindicato_var,
    obraSocial_var,
    suspenciones,
    diasSuspension,
    SEPELIO_VIÑA,
    valorFinalHorasExtra50,
    valorFinalHorasExtra100,
    refrigerio_temporario,
    asignacion_temporario,
    sumatoria,
    totalDescuentos_var,
    totalFinal,
    totalEnDolares,
    totalEnReales,
    totalEnChilenos,
    tipoDeOperario,
    porcentajeAumento,
  } = resultado;

  divVistaResultado.innerHTML = `
  <div id="divPDF">
  ${crearAvisoSimulacionViña(porcentajeAumento)}

  <h4 class="h4-titulo-arriba" >Haberes Remunerativos</h4>

  <div class="resultado1">
  <span> Basico: </span> 
  <span> $${basico.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

  <div class="resultado1">
  <span> Antiguedad (${mensajeAntiguedadViña}):</span>
  <span> $${antiguedadViñacorrespondiente.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

  <div class="resultado1">
  <span> Horas extras 50%: </span>
  <span> $${valorFinalHorasExtra50.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

  <div class="resultado1">
  <span> Horas extras 100%: </span>
  <span> $${valorFinalHorasExtra100.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
  </div>

  <div class="resultado1">
  <span> Presentismo: </span> 
  <span> $${presentismo.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

<h4 class="h4-enMedio">Haberes No Remunerativos</h4>

${
  tipoDeOperario === "efectivo"
    ? `
  <div class="resultado1">
  <span> No remunerativo: </span> 
  <span> $${ASIGNACION_VINA.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

  <div class="resultado1">
  <span> Refrigerio: </span> 
  <span> $${REFRIGERIO_VIÑA.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>`
    : `<div class="resultado1">
  <span> No remunerativo: </span> 
  <span> $${asignacion_temporario.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

  <div class="resultado1">
  <span> Refrigerio: </span> 
  <span> $${refrigerio_temporario.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>`
}

  <h4 class="h4-enMedio">Deducciones</h4>

  ${
    suspenciones != 0
      ? `
<div class="resultado1">
  <span> Suspención (${diasSuspension} ${diasSuspension < 2 ? `dia` : `dias`}): </span>
  <span> $${suspenciones.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>`
      : ""
  }
<div class="resultado1">
  <span> Jubilacion: </span>
  <span> $${jubilacion_var.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

  <div class="resultado1">
  <span> Ley 19032: </span>
  <span> $${ley19032_var.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

    <div class="resultado1">
  <span> Obra Social: </span>
  <span> $${obraSocial_var.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

  <div class="resultado1">
  <span> Sindicato: </span>
  <span> $${sindicato_var.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

  <div class="resultado1">
  <span> Sepelio: </span>
  <span> $${SEPELIO_VIÑA.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
  </div>

  <div class="resultado1">
</div>  

    <div class="resultadoFinal">
      <div class="resultEnMonedaFinal moneda-pesos">
        <h4 class="h4-titulo-arriba">Total</h4>
        <span class="numeroPesos">$${totalFinal.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
      </div>

      <div class="div-conversion">
        <div class="resultEnMonedas no-pdf numeroDolares">
          <span>${formatearConversionDisponible(totalEnDolares, "en-US", { style: "currency", currency: "USD" })}</span>
          <img class="bandera-conversion" src="assets/imagenes/bandera-eeuu.svg" alt="Bandera de Estados Unidos">
        </div>
        <div class="resultEnMonedas no-pdf numeroReal">
          <span>${formatearConversionDisponible(totalEnReales, "pt-BR", { style: "currency", currency: "BRL" })}</span>
          <img class="bandera-conversion" src="assets/imagenes/bandera-brasil.svg" alt="Bandera de Brasil">
        </div>
        <div class="resultEnMonedas no-pdf numeroChileno">
          <span>${formatearConversionDisponible(totalEnChilenos, "es-CL", { style: "currency", currency: "CLP" })}</span>
          <img class="bandera-conversion" src="assets/imagenes/bandera-chile.svg" alt="Bandera de Chile">
        </div>

  
    </div>  
        <div class="sello-de-agua-viña">
        <span class="sello-texto">SUELDOBODEGA.com.ar</span>
        </div>`;

  const botonAyudaAviso = document.getElementById(
    "botonAyudaAvisoSimulacionVina",
  );
  const explicacionAviso = document.getElementById(
    "explicacionAvisoSimulacionVina",
  );
  if (botonAyudaAviso && explicacionAviso) {
    configurarControlAyudaViña(
      botonAyudaAviso,
      explicacionAviso,
      "explicación de la simulación",
    );
  }
}

let ultimoResultadoSalarialValido = null;
let ultimoSueldoComputable = null;

function fechaActualLocal() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0");
  const dia = String(hoy.getDate()).padStart(2, "0");
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

function esFechaISOValida(fecha) {
  if (typeof fecha !== "string") {
    return false;
  }

  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!partes) {
    return false;
  }

  const [, anio, mes, dia] = partes.map(Number);
  const fechaValidada = new Date(0);
  fechaValidada.setUTCHours(0, 0, 0, 0);
  fechaValidada.setUTCFullYear(anio, mes - 1, dia);

  return (
    fechaValidada.getUTCFullYear() === anio &&
    fechaValidada.getUTCMonth() === mes - 1 &&
    fechaValidada.getUTCDate() === dia
  );
}

function guardarResultadoSalarialValido(resultado) {
  if (
    !resultado ||
    !Number.isFinite(resultado.sumatoria) ||
    !Number.isFinite(resultado.valorFinalHorasExtra50) ||
    !Number.isFinite(resultado.valorFinalHorasExtra100)
  ) {
    return false;
  }

  const sueldoComputable =
    resultado.sumatoria -
    resultado.valorFinalHorasExtra50 -
    resultado.valorFinalHorasExtra100;

  if (!Number.isFinite(sueldoComputable)) {
    return false;
  }

  ultimoResultadoSalarialValido = resultado;
  ultimoSueldoComputable = sueldoComputable;
  return true;
}

// La futura interfaz enviará la fecha de ingreso sin recalcular el sueldo.
function actualizarIndemnizacionRapidaViña(fechaInicio) {
  if (
    !ultimoResultadoSalarialValido ||
    !esFechaISOValida(fechaInicio)
  ) {
    return null;
  }

  const fechaFin = fechaActualLocal();
  if (fechaInicio > fechaFin) {
    return null;
  }

  if (
    typeof ultimoSueldoComputable !== "number" ||
    !Number.isFinite(ultimoSueldoComputable) ||
    ultimoSueldoComputable <= 0
  ) {
    return null;
  }

  try {
    return calcularIndemnizacionRapidaViña(
      ultimoSueldoComputable,
      fechaInicio,
      fechaFin,
    );
  } catch (error) {
    console.error("No se pudo calcular la indemnización rápida de Viña:", error);
    return null;
  }
}

function obtenerAclaracionSimulacionIndemnizacionViña() {
  const porcentajeAumento = ultimoResultadoSalarialValido?.porcentajeAumento || 0;
  if (!(porcentajeAumento > 0)) {
    return "";
  }

  const porcentajeTexto = formatearPorcentajeParitariaViña(porcentajeAumento);
  return `Esta estimación usa el último sueldo calculado con una simulación hipotética uniforme del ${porcentajeTexto}% sobre la escala de Viña de noviembre-diciembre de 2026. No es una escala futura oficial ni una liquidación oficial.`;
}

const tarjetaIndemnizacionRapidaViña = crearTarjetaIndemnizacionRapida({
  contenedor: document.getElementById("indemnizacionRapidaMount"),
  calcular: actualizarIndemnizacionRapidaViña,
  obtenerAclaracionResultado: obtenerAclaracionSimulacionIndemnizacionViña,
  urlCalculadoraTradicional: "indemnizacion-viña.html",
  idPrefix: "vina-indemnizacion-rapida",
});

const controlesSimulacionParitariaViña = document.getElementById(
  "controlesSimulacionParitariaVina",
);
const botonSiSimularParitariaViña = document.getElementById(
  "botonSiSimularParitariaVina",
);
const botonNoSimularParitariaViña = document.getElementById(
  "botonNoSimularParitariaVina",
);
const campoPorcentajeAumentoViña = document.getElementById(
  "porcentajeAumentoVina",
);
const valorAumentoViña = document.getElementById("valorAumentoVina");
const botonDisminuirAumentoViña = document.getElementById(
  "botonDisminuirAumentoVina",
);
const botonAumentarAumentoViña = document.getElementById(
  "botonAumentarAumentoVina",
);

function actualizarPresentacionAumentoViña() {
  const porcentaje = Number(campoPorcentajeAumentoViña.value || 0);
  const porcentajeTexto = formatearPorcentajeParitariaViña(porcentaje);

  valorAumentoViña.textContent = `${porcentajeTexto}%`;
  campoPorcentajeAumentoViña.setAttribute(
    "aria-valuetext",
    `${porcentajeTexto} por ciento`,
  );
  botonDisminuirAumentoViña.disabled = porcentaje <= 0;
  botonAumentarAumentoViña.disabled = porcentaje >= 10;
}

function invalidarResultadoPorCambioParitariaViña(mensaje) {
  if (!ultimoResultadoSalarialValido) {
    return;
  }

  ultimoResultadoSalarialValido = null;
  ultimoSueldoComputable = null;

  const mensajePendiente = document.createElement("p");
  mensajePendiente.className = "simulacion-paritaria__resultado-pendiente";
  mensajePendiente.setAttribute("role", "status");
  mensajePendiente.textContent = mensaje;

  const resultadoPDF = document.createElement("div");
  resultadoPDF.id = "divPDF";
  resultadoPDF.appendChild(mensajePendiente);
  document.getElementById("resultado").replaceChildren(resultadoPDF);

  const tarjetaIndemnizacion = document.getElementById(
    "vina-indemnizacion-rapida-indemnizacion-rapida",
  );
  if (tarjetaIndemnizacion) {
    tarjetaIndemnizacion.hidden = true;
  }
}

function ajustarPorcentajeAumentoViña(direccion) {
  const paso = Number(campoPorcentajeAumentoViña.step) || 0.1;
  const precision = (String(paso).split(".")[1] || "").length;
  const escala = 10 ** precision;
  const valorActual = Number(campoPorcentajeAumentoViña.value || 0);
  const valorAjustado = Math.max(
    0,
    Math.min(
      10,
      Math.round((valorActual + direccion * paso) * escala) / escala,
    ),
  );

  campoPorcentajeAumentoViña.value = valorAjustado.toFixed(precision);
  campoPorcentajeAumentoViña.dispatchEvent(
    new Event("input", { bubbles: true }),
  );
}

function cerrarAyudaAumentoViña() {
  const botonAyuda = document.getElementById("botonAyudaAumentoVina");
  const ayuda = document.getElementById("ayudaAumentoVina");
  botonAyuda.setAttribute("aria-expanded", "false");
  botonAyuda.setAttribute(
    "aria-label",
    "Mostrar ayuda sobre el aumento hipotético de Viña",
  );
  ayuda.hidden = true;
}

function elegirOpcionParitariaViña(opcion) {
  if (opcionParitariaVinaElegida === opcion) {
    return;
  }

  const habiaResultado = Boolean(ultimoResultadoSalarialValido);
  const opcionAnterior = opcionParitariaVinaElegida;
  const simular = opcion === "si";
  opcionParitariaVinaElegida = opcion;
  simulacionParitariaVinaActiva = simular;

  if (!simular || opcionAnterior === "no") {
    campoPorcentajeAumentoViña.value = "0";
  }

  controlesSimulacionParitariaViña.hidden = !simular;
  botonSiSimularParitariaViña.setAttribute(
    "aria-pressed",
    String(simular),
  );
  botonNoSimularParitariaViña.setAttribute(
    "aria-pressed",
    String(!simular),
  );
  botonSiSimularParitariaViña.setAttribute(
    "aria-expanded",
    String(simular),
  );
  botonNoSimularParitariaViña.setAttribute(
    "aria-expanded",
    String(simular),
  );
  cerrarAyudaAumentoViña();
  actualizarPresentacionAumentoViña();

  if (habiaResultado) {
    invalidarResultadoPorCambioParitariaViña(
      "La opción de paritaria cambió. Volvé a calcular para actualizar el resultado y la indemnización rápida.",
    );
  }
}

configurarControlAyudaViña(
  document.getElementById("botonAyudaAumentoVina"),
  document.getElementById("ayudaAumentoVina"),
  "ayuda sobre el aumento hipotético de Viña",
);
botonDisminuirAumentoViña.addEventListener("click", () =>
  ajustarPorcentajeAumentoViña(-1),
);
botonAumentarAumentoViña.addEventListener("click", () =>
  ajustarPorcentajeAumentoViña(1),
);
campoPorcentajeAumentoViña.addEventListener("input", () => {
  actualizarPresentacionAumentoViña();

  if (
    ultimoResultadoSalarialValido &&
    Number(campoPorcentajeAumentoViña.value || 0) !==
      ultimoResultadoSalarialValido.porcentajeAumento
  ) {
    invalidarResultadoPorCambioParitariaViña(
      "El porcentaje cambió. Volvé a calcular para actualizar el resultado y la indemnización rápida.",
    );
  }
});
botonSiSimularParitariaViña.addEventListener("click", () =>
  elegirOpcionParitariaViña("si"),
);
botonNoSimularParitariaViña.addEventListener("click", () =>
  elegirOpcionParitariaViña("no"),
);
actualizarPresentacionAumentoViña();

//boton para calcular
const formulario = document.getElementById("formulario");
formulario.addEventListener("submit", async (event) => {
  event.preventDefault(); //asi no se recarga la pagina al presionar el boton.
  const resultado = await controladorPrincipalViña();
  guardarResultadoSalarialValido(resultado);
  imprimirviña(resultado);
  tarjetaIndemnizacionRapidaViña.mostrar();
});
