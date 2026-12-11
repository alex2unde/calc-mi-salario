import { montarNavegacionInferior } from "./navegacion-compartida.js";
import { registrarDescargaPDF } from "./pdf-compartido.js";
import { crearTarjetaIndemnizacionRapida } from "./componentes/indemnizacion-rapida.js";
import {
  calculoBaseJornal,
  diaDelJornal,
  aplicarAumentoHipotetico,
  tituloSiNo,
  calcularAntiguedad,
  obtenerPorcentajeAntiguedad,
  valorHora,
  DIVISOR_JORNALERO,
  valorHoraConItemsPext,
  horasExtra50,
  horasExtra100,
  valorDiaEfectivo,
  calcularSuspensionEfectivo,
  asignacionNoRem,
  calculoPresPerfecto,
  calculoPresCompleto,
  verificarHorasHabiles,
  calcularSuspensionJornal,
  sumaHaberes,
  jubilacion,
  ley19032,
  sindicato,
  sepelio,
  obraSocial,
  REFRIGERIO,
  totalDescuentos,
  totalNeto,
  cotizacionDolar,
  convertirPesosADolares,
  cotizacionReal,
  convertirPesosAReales,
  cotizacionChileno,
  convertirAchilenos,
  calcularIndemnizacionRapidaBodega,
} from "./modelo.js";

montarNavegacionInferior();

let simulacionParitariaActiva = false;
let opcionParitariaElegida = null;

function configurarControlAyuda(boton, explicacion, etiqueta) {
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

configurarControlAyuda(
  document.getElementById("botonAyudaAumentoBGA"),
  document.getElementById("ayudaAumentoBGA"),
  "ayuda sobre el aumento hipotético",
);

// boton del menu desplegable responsive-----------------------------------------------------------------
const botonMenu = document.getElementById("menu");
const navDesplega = document.getElementById("nav__links");

botonMenu.addEventListener("click", () => {
  navDesplega.classList.toggle("active");
});

// Variable global para saber si el operario es efectivo o temporario----------------------
let tipoDeOperario = "efectivo";

const opcionMesOp = document.getElementById("selectMes");
const btnTemporario = document.getElementById("temporario");
const btnEfectivo = document.getElementById("efectivo");

btnTemporario.addEventListener("click", () => {
  tipoDeOperario = "temporario";

  opcionMesOp.classList.add("visible");
  document.getElementById("temporario").classList.add("activo");
  document.getElementById("efectivo").classList.remove("activo");
});

btnEfectivo.addEventListener("click", () => {
  tipoDeOperario = "efectivo";

  opcionMesOp.classList.remove("visible");
  document.getElementById("efectivo").classList.add("activo");
  document.getElementById("temporario").classList.remove("activo");
});

function capturaValores() {
  const numeroMes = Number(document.getElementById("opcionesMes").value);
  const elementCategoria = document.getElementById("opcionesCat");
  const selectCategoria = Number(document.getElementById("opcionesCat").value);
  const valorTitulo = Number(document.getElementById("tituloSec1").value || 0);
  const tieneTituloSi = document.getElementById("tituloSec1").checked;
  const tieneTituloNo = document.getElementById("tituloSec2").checked;
  const inpHoras50 = Number(document.getElementById("horasEx50").value);
  const inpHoras100 = Number(document.getElementById("horasEx100").value);
  const diasSuspension = Number(
    document.getElementById("dias-suspencion").value || 0,
  );
  const selectAntiguedad = Number(document.getElementById("opcionesAnt").value);
  const inpAnticipo = Number(document.getElementById("anticipo").value || 0);
  const dineroEnNegro = Number(document.getElementById("enNegro").value || 0);
  const porcentajeAumento = simulacionParitariaActiva
    ? Number(document.getElementById("porcentajeAumentoBGA").value || 0)
    : 0;

  return {
    numeroMes,
    elementCategoria,
    selectCategoria,
    valorTitulo,
    tieneTituloSi,
    tieneTituloNo,
    inpHoras50,
    inpHoras100,
    diasSuspension,
    selectAntiguedad,
    inpAnticipo,
    dineroEnNegro,
    porcentajeAumento,
  };
}

//Se va a obviar para solo se vera reflejado la diferencia en cuanto a presentismos.
// function mostrarInputMes() {
//   const radioMesCompleto = document.getElementById("mesCompleto2").checked;
//   const divMesHoras = document.getElementById("horasLabel");
//   const inpHorasTrabajadas = Number(
//     document.getElementById("horasTrab").value || 0,
//   );

//   if (!radioMesCompleto) {
//     divMesHoras.style.display = "none";
//     return 0;
//   } else {
//     divMesHoras.style.display = "block";
//     return inpHorasTrabajadas;
//   }
// }

// variable global para usarlo en ambos controladores (calculadora e indemnización)
const iconoSugerencias = document.getElementById("divSugerencias");
const formularioSug = document.getElementById("formularioSugerencias");

// 1. SOLUCIÓN AL CLIC ADENTRO: Frenar la burbuja
formularioSug.addEventListener("click", (event) => {
  event.stopPropagation(); // El clic muere en el form, no llega al div padre
});

// 2. Abrir y cerrar con el ícono
iconoSugerencias.addEventListener("click", () => {
  if (formularioSug.style.display === "block") {
    formularioSug.style.display = "none";
  } else {
    formularioSug.style.display = "block";
  }
});

// 3. Cerrar al hacer clic afuera
document.addEventListener("click", (event) => {
  if (formularioSug.style.display === "block") {
    if (
      !formularioSug.contains(event.target) &&
      !iconoSugerencias.contains(event.target)
    ) {
      formularioSug.style.display = "none";
    }
  }
});

// 4. SOLUCIÓN AL ENVÍO: Enviar "en silencio" sin recargar la página
formularioSug.addEventListener("submit", async (event) => {
  // Frenamos la recarga automática
  event.preventDefault();

  // Recolectamos lo que el usuario escribió
  const formData = new FormData(formularioSug);

  try {
    // Usamos fetch para enviar los datos a la URL que pusiste en el action de tu HTML
    const response = await fetch(formularioSug.action, {
      method: "POST",
      body: formData,
      headers: {
        Accept: "application/json", // Le decimos a Formspree que no nos redirija
      },
    });

    if (response.ok) {
      alert("¡Sugerencia enviada con éxito! Gracias por ayudarnos.");
      formularioSug.reset(); // Limpia los campos (nombre, mensaje, etc)
      formularioSug.style.display = "none"; // Cierra la ventanita
    } else {
      alert("Hubo un problema al enviar la sugerencia.");
    }
  } catch (error) {
    alert("Error de conexión. Revisá tu internet e intentá nuevamente.");
  }
});

//se exporta para usar algunas variables o funciones para el caluculo en viña.
async function controladorPrincipal() {
  const {
    numeroMes,
    elementCategoria,
    selectCategoria: categoriaBase,
    valorTitulo,
    tieneTituloSi,
    tieneTituloNo,
    inpHoras50,
    inpHoras100,
    diasSuspension,
    selectAntiguedad,
    inpAnticipo,
    dineroEnNegro,
    porcentajeAumento,
  } = capturaValores();

  const importeSimulado = (importe) =>
    aplicarAumentoHipotetico(importe, porcentajeAumento);
  const selectCategoria = importeSimulado(categoriaBase);

  const nombreCategoria =
    elementCategoria.options[elementCategoria.selectedIndex].text;
  const basicoComun = importeSimulado(
    Number(elementCategoria.options[0].value),
  );

  const secundarioCompleto = tituloSiNo(
    tieneTituloSi,
    importeSimulado(valorTitulo),
  );

  const aniosAntiguedad = Number(selectAntiguedad);
  const porcentajeAntiguedad = obtenerPorcentajeAntiguedad(aniosAntiguedad);
  const haberBasico = Number(selectCategoria);
  const antiguedad = calcularAntiguedad(haberBasico, porcentajeAntiguedad);
  console.log(
    "Antiguedad calculada: ",
    haberBasico,
    " * ",
    porcentajeAntiguedad,
    " = ",
    antiguedad,
  );

  const precioHora = valorHora(selectCategoria, DIVISOR_JORNALERO);
  //valor de la hora con antiguedad agregada por recibo de balbo.
  const precioHoraConItems = valorHoraConItemsPext(
    selectCategoria,
    DIVISOR_JORNALERO,
    antiguedad,
  );

  const horasAl50 = horasExtra50(precioHoraConItems);
  const valorHoraAl50 = horasAl50 * inpHoras50;
  const horasAl100 = horasExtra100(precioHoraConItems);
  const valorHoraAl100 = horasAl100 * inpHoras100;

  const valorDiaSuspension = valorDiaEfectivo(selectCategoria);
  const suspenciones = calcularSuspensionEfectivo(
    diasSuspension,
    valorDiaSuspension,
  );

  const noRemunerativo = importeSimulado(asignacionNoRem(nombreCategoria));
  const refrigerioSimulado = importeSimulado(REFRIGERIO);
  const sepelioSimulado = importeSimulado(sepelio);

  //no sera variable constante por si hay suspensiones.
  let presentismoPerfecto = calculoPresPerfecto(basicoComun);
  let presentismoCompleto = calculoPresCompleto(basicoComun);
  if (suspenciones > 0) {
    presentismoPerfecto = 0;
    presentismoCompleto = 0;
  }

  const radioMesCompleto = document.getElementById("mesCompleto1").checked;

  const totalHaberes = sumaHaberes(
    radioMesCompleto,
    selectCategoria,
    antiguedad,
    secundarioCompleto,
    presentismoPerfecto,
    presentismoCompleto,
    valorHoraAl50,
    valorHoraAl100,
  );

  const descuentoJubilacion = jubilacion(totalHaberes);
  const descuentoLey19032 = ley19032(totalHaberes);
  const descuentoSindicato = sindicato(totalHaberes);
  const obraSocialDesc = obraSocial(totalHaberes);
  const anticipo = inpAnticipo;

  const descuentos = totalDescuentos(
    sepelioSimulado,
    descuentoJubilacion,
    descuentoLey19032,
    descuentoSindicato,
    obraSocialDesc,
    suspenciones,
  );

  const totalFinal = totalNeto(
    totalHaberes,
    descuentos,
    anticipo,
    refrigerioSimulado,
    noRemunerativo,
    dineroEnNegro,
  );

  const dolarVenta = await cotizacionDolar();
  const totalEnDolares = convertirPesosADolares(totalFinal, dolarVenta);

  const realVenta = await cotizacionReal();
  const totalEnReales = convertirPesosAReales(totalFinal, realVenta);

  const chilenoVenta = await cotizacionChileno();
  const totalEnChilenos = convertirAchilenos(totalFinal, chilenoVenta);

  let resultadosTemporario = {};

  if (tipoDeOperario === "temporario") {
    // Si el operario es temporario, el básico se calcula en base a las horas trabajadas, sino, se toma el valor de la categoría.
    // const mesHorasInput = mostrarInputMes();
    // const horasValor = calculoHorasMes(mesHorasInput, precioHora);
    //queda comentado por que no se va a pedir el input de horas trabajadas.

    const horasHabilesDelMes = verificarHorasHabiles(numeroMes);
    const baseJornal = calculoBaseJornal(precioHora, horasHabilesDelMes);
    const valorDia = diaDelJornal(precioHora);

    const SuspensionJornal = calcularSuspensionJornal(diasSuspension, valorDia);

    const haberesTemporario = sumaHaberes(
      radioMesCompleto,
      baseJornal,
      antiguedad,
      secundarioCompleto,
      presentismoPerfecto,
      presentismoCompleto,
      valorHoraAl50,
      valorHoraAl100,
    );
    const jubilacionTemp = jubilacion(haberesTemporario);
    const ley19032Temp = ley19032(haberesTemporario);
    const sindicatoTemp = sindicato(haberesTemporario);
    const obraSocialTemp = obraSocial(haberesTemporario);
    const descuentosTemp = totalDescuentos(
      sepelioSimulado,
      jubilacionTemp,
      ley19032Temp,
      sindicatoTemp,
      obraSocialTemp,
      SuspensionJornal,
    );
    const totalFinalTemp = totalNeto(
      haberesTemporario,
      descuentosTemp,
      anticipo,
      refrigerioSimulado,
      noRemunerativo,
      dineroEnNegro,
    );

    resultadosTemporario = {
      horasHabilesDelMes,
      baseJornal,
      valorDia,
      SuspensionJornal,
      haberesTemporario,
      jubilacionTemp,
      ley19032Temp,
      sindicatoTemp,
      obraSocialTemp,
      descuentosTemp,
      totalFinalTemp,
    };
  }

  return {
    tipoDeOperario,
    numeroMes,
    nombreMes:
      document.getElementById("opcionesMes").selectedOptions[0].textContent,
    referenciaEscala: document
      .querySelector(".p-actualizacion")
      ?.textContent.trim()
      .replace(/^✔\s*/, ""),
    porcentajeAumento,
    nombreCategoria,
    basicoComun,
    selectCategoria,
    valorTitulo,
    tieneTituloSi,
    tieneTituloNo,
    inpHoras50,
    inpHoras100,
    diasSuspension,
    selectAntiguedad,
    inpAnticipo,
    dineroEnNegro,
    secundarioCompleto,
    porcentajeAntiguedad,
    antiguedad,
    precioHora,
    precioHoraConItems,
    horasAl50,
    valorHoraAl50,
    horasAl100,
    valorHoraAl100,
    valorDiaSuspension,
    suspenciones,
    noRemunerativo,
    presentismoPerfecto,
    presentismoCompleto,
    radioMesCompleto,
    totalHaberes,
    descuentoJubilacion,
    descuentoLey19032,
    descuentoSindicato,
    obraSocialDesc,
    anticipo,
    descuentos,
    REFRIGERIO: refrigerioSimulado,
    sepelio: sepelioSimulado,
    totalFinal,
    dolarVenta,
    totalEnDolares,
    realVenta,
    totalEnReales,
    chilenoVenta,
    totalEnChilenos,
    ...resultadosTemporario,
  };
}

function formatearConversionDisponible(valor, locale, opciones) {
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    return "No disponible";
  }

  return valor.toLocaleString(locale, opciones);
}

function imprimirResultado(resultado) {
  const divResultado = document.getElementById("resultado");
  const {
    tipoDeOperario,
    nombreMes,
    referenciaEscala,
    porcentajeAumento,
    selectCategoria,
    baseJornal,
    antiguedad,
    valorHoraAl50,
    valorHoraAl100,
    diasSuspension,
    SuspensionJornal,
    suspenciones,
    secundarioCompleto,
    radioMesCompleto,
    presentismoPerfecto,
    presentismoCompleto,
    noRemunerativo,
    REFRIGERIO,
    dineroEnNegro,
    jubilacionTemp,
    ley19032Temp,
    sindicatoTemp,
    obraSocialTemp,
    descuentoJubilacion,
    descuentoLey19032,
    obraSocialDesc,
    descuentoSindicato,
    sepelio,
    inpAnticipo,
    totalFinalTemp,
    totalFinal,
    totalEnDolares,
    totalEnReales,
    totalEnChilenos,
  } = resultado;

  const porcentajeFormateado = String(porcentajeAumento).replace(".", ",");
  const referenciaEscalaTexto = referenciaEscala
    ? ` Referencia de actualización mostrada en la página: ${referenciaEscala}.`
    : "";
  const notaMes =
    tipoDeOperario === "temporario"
      ? ` Para el jornalero, ${nombreMes} se usa solo para estimar las horas hábiles del año actual; no selecciona otra escala.`
      : " El selector de mes no modifica la escala.";
  const avisoSimulacion =
    porcentajeAumento > 0
      ? `
    <div class="aviso-simulacion" id="avisoSimulacionResultado" role="note">
      <strong>SIMULACIÓN DE AUMENTO: ${porcentajeFormateado}%</strong>
      <button
        class="simulacion-aumento__boton-ayuda no-pdf"
        id="botonAyudaAvisoSimulacion"
        type="button"
        aria-label="Mostrar explicación de la simulación"
        aria-expanded="false"
        aria-controls="explicacionAvisoSimulacion"
      >
        ?
      </button>
      <p class="aviso-simulacion__explicacion" id="explicacionAvisoSimulacion" hidden>Aplicada sobre los valores cargados en esta calculadora. No es una escala oficial ni una liquidación oficial.${referenciaEscalaTexto}${notaMes}</p>
    </div>
  `
      : "";

  if (tipoDeOperario === "temporario") {
    divResultado.innerHTML = `
<div id="divPDF">
  ${avisoSimulacion}

  <h4 class="h4-titulo-arriba" >Haberes Remunerativos</h4>

    <div class="resultado1">
        <span> Basico: </span>
        <span> $${baseJornal.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span> 
    </div>

    <div class="resultado1"> 
        <span> Antiguedad: </span>
        <span> $${antiguedad.toLocaleString("es-AR")} </span>
    </div>

    <div class="resultado1"> 
        <span> Horas Extra al 50%: </span>
        <span> $${valorHoraAl50.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1"> 
        <span> Horas Extra al 100%: </span>
        <span> $${valorHoraAl100.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1">
        <span> Suspencion: (${diasSuspension}) dias</span>
        <span> $${SuspensionJornal.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div>

    <div class="resultado1">
        <span> Titulo Secundario: </span>
        <span> $${secundarioCompleto.toLocaleString("es-AR")} </span>
    </div> 

    ${
      radioMesCompleto
        ? `<div class="resultado1"> 
        <span> Presentismo Perf.: </span>
        <span> $${presentismoPerfecto.toLocaleString("es-AR")} </span>
    </div> 

    <div class="resultado1">  
        <span> Presentismo Comp.: </span>
        <span> $${presentismoCompleto.toLocaleString("es-AR")} </span>
    </div>`
        : ""
    }

    <h4 class="h4-enMedio">Haberes No Remunerativos</h4>

    <div class="resultado1"> 
        <span> No Remunerativo: </span>
        <span> $${noRemunerativo.toLocaleString("es-AR")} </span>
    </div> 

    <div class="resultado1"> 
        <span> Refrigerio: </span>
        <span> $${REFRIGERIO.toLocaleString("es-AR")} </span>
    </div> 

    <div class="resultado1">
        <span> Dinero en negro: </span>
        <span> $${dineroEnNegro.toLocaleString("es-AR")} </span>
    </div>

      <h4 class="h4-enMedio">Deducciones</h4>

    <div class="resultado1"> 
        <span> Jubilacion: </span>
        <span> $${jubilacionTemp.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1"> 
        <span> Ley 19032: </span>
        <span> $${ley19032Temp.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1"> 
        <span> Obra social: </span>
        <span> $${obraSocialTemp.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div>

    <div class="resultado1"> 
        <span> Sindicato: </span>
        <span> $${sindicatoTemp.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1"> 
        <span> Sepelio: </span>
        <span> $${sepelio.toLocaleString("es-AR")} </span>
    </div>

    <div class="resultado1"> 
        <span> Anticipo: </span>
        <span> $${inpAnticipo.toLocaleString("es-AR")} </span>
    </div> 

  <div class="resultado1">
<h4 class="h4-total">Total Neto</h4>
</div>  

    <div class="resultadoFinal">
      <div class="resultEnMonedaFinal moneda-pesos">
        <h4 class="h4-titulo-arriba">Total</h4>
        <span class="numeroPesos">$${totalFinalTemp.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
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
        <div class="sello-de-agua">
        <span class="sello-texto">SUELDOBODEGA.com.ar</span>
        </div>
    </div>
</div>
`;
  } else {
    divResultado.innerHTML = `
<div id="divPDF">
  ${avisoSimulacion}

  <h4 class="h4-titulo-arriba" >Haberes Remunerativos</h4>

    <div class="resultado1">
        <span> Basico: </span>
        <span> $${selectCategoria.toLocaleString("es-AR")} </span> 
    </div> 

    <div class="resultado1"> 
        <span> Antiguedad: </span>
        <span> $${antiguedad.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1"> 
        <span> Horas Extra al 50%: </span>
        <span> $${valorHoraAl50.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1"> 
        <span> Horas Extra al 100%: </span>
        <span> $${valorHoraAl100.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1">
        <span> Suspencion: (${diasSuspension}) dias</span>
        <span> $${suspenciones.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div>

    <div class="resultado1">
        <span> Titulo Secundario: </span>
        <span> $${secundarioCompleto.toLocaleString("es-AR")} </span>
    </div> 
    ${
      radioMesCompleto
        ? `<div class="resultado1"> 
        <span> Presentismo Perf.: </span>
        <span> $${presentismoPerfecto.toLocaleString("es-AR")} </span>
    </div> 
    <div class="resultado1">  
        <span> Presentismo Comp.: </span>
        <span> $${presentismoCompleto.toLocaleString("es-AR")} </span>
    </div>`
        : ""
    }

    <h4 class="h4-enMedio">Haberes No Remunerativos</h4>

    <div class="resultado1"> 
        <span> No Remunerativo: </span>
        <span> $${noRemunerativo.toLocaleString("es-AR")} </span>
    </div> 

    <div class="resultado1"> 
        <span> Refrigerio: </span>
        <span> $${REFRIGERIO.toLocaleString("es-AR")} </span>
    </div> 

        <div class="resultado1">
        <span> Dinero en negro: </span>
        <span> $${dineroEnNegro.toLocaleString("es-AR")} </span>
    </div>

 <h4 class="h4-enMedio">Deducciones</h4>

    <div class="resultado1"> 
        <span> Jubilacion: </span>
        <span> $${descuentoJubilacion.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1"> 
        <span> Ley 19032: </span>
        <span> $${descuentoLey19032.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1"> 
        <span> Obra social: </span>
        <span> $${obraSocialDesc.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div>

    <div class="resultado1"> 
        <span> Sindicato: </span>
        <span> $${descuentoSindicato.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} </span>
    </div> 

    <div class="resultado1"> 
        <span> Sepelio: </span>
        <span> $${sepelio.toLocaleString("es-AR")} </span>
    </div>

    <div class="resultado1"> 
        <span> Anticipo: </span>
        <span> $${inpAnticipo.toLocaleString("es-AR")} </span>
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

    </div>
        <div class="sello-de-agua">
        <span class="sello-texto">SUELDOBODEGA.com.ar</span>
        </div>
</div>
    `;
  }

  const botonAyudaAviso = document.getElementById("botonAyudaAvisoSimulacion");
  const explicacionAviso = document.getElementById(
    "explicacionAvisoSimulacion",
  );
  if (botonAyudaAviso && explicacionAviso) {
    configurarControlAyuda(
      botonAyudaAviso,
      explicacionAviso,
      "explicación de la simulación",
    );
  }
}

let ultimoResultadoSalarial = null;

const campoPorcentajeAumento = document.getElementById("porcentajeAumentoBGA");
const valorAumentoBGA = document.getElementById("valorAumentoBGA");
const botonDisminuirAumentoBGA = document.getElementById(
  "botonDisminuirAumentoBGA",
);
const botonAumentarAumentoBGA = document.getElementById(
  "botonAumentarAumentoBGA",
);
const formatoAumentoBGA = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function actualizarPresentacionAumento() {
  const porcentaje = Number(campoPorcentajeAumento.value || 0);
  const porcentajeTexto = formatoAumentoBGA.format(porcentaje);

  valorAumentoBGA.textContent = `${porcentajeTexto}%`;
  campoPorcentajeAumento.setAttribute(
    "aria-valuetext",
    `${porcentajeTexto} por ciento`,
  );
  botonDisminuirAumentoBGA.disabled =
    porcentaje <= Number(campoPorcentajeAumento.min);
  botonAumentarAumentoBGA.disabled =
    porcentaje >= Number(campoPorcentajeAumento.max);
}

function ajustarPorcentajeAumento(direccion) {
  const paso = Number(campoPorcentajeAumento.step) || 0.1;
  const precision = (String(paso).split(".")[1] || "").length;
  const escala = 10 ** precision;
  const valorActual = Number(campoPorcentajeAumento.value || 0);
  const valorAjustado = Math.max(
    Number(campoPorcentajeAumento.min),
    Math.min(
      Number(campoPorcentajeAumento.max),
      Math.round((valorActual + direccion * paso) * escala) / escala,
    ),
  );

  campoPorcentajeAumento.value = valorAjustado.toFixed(precision);
  campoPorcentajeAumento.dispatchEvent(
    new Event("input", { bubbles: true }),
  );
}

botonDisminuirAumentoBGA.addEventListener("click", () =>
  ajustarPorcentajeAumento(-1),
);
botonAumentarAumentoBGA.addEventListener("click", () =>
  ajustarPorcentajeAumento(1),
);
campoPorcentajeAumento.addEventListener("input", actualizarPresentacionAumento);
actualizarPresentacionAumento();

campoPorcentajeAumento.addEventListener("input", () => {
  const aviso = document.getElementById("avisoSimulacionResultado");
  if (!aviso || !ultimoResultadoSalarial) {
    return;
  }

  const porcentajeActual = Number(campoPorcentajeAumento.value || 0);
  const coincideConResultado =
    porcentajeActual === ultimoResultadoSalarial.porcentajeAumento;
  aviso.hidden = !coincideConResultado || !(porcentajeActual > 0);

  if (!coincideConResultado) {
    const botonAyuda = document.getElementById("botonAyudaAvisoSimulacion");
    const explicacion = document.getElementById("explicacionAvisoSimulacion");
    if (botonAyuda && explicacion) {
      botonAyuda.setAttribute("aria-expanded", "false");
      botonAyuda.setAttribute(
        "aria-label",
        "Mostrar explicación de la simulación",
      );
      explicacion.hidden = true;
    }
  }
});

function obtenerSueldoComputable(resultado) {
  if (resultado.tipoDeOperario === "temporario") {
    return (
      resultado.totalFinalTemp +
      resultado.descuentosTemp +
      resultado.anticipo -
      resultado.REFRIGERIO -
      resultado.noRemunerativo -
      resultado.dineroEnNegro
    );
  }

  return resultado.totalHaberes;
}

function calcularIndemnizacionBodega(fechaInicio, fechaFin) {
  try {
    const mayorSueldo = obtenerSueldoComputable(ultimoResultadoSalarial);
    return calcularIndemnizacionRapidaBodega(
      mayorSueldo,
      fechaInicio,
      fechaFin,
    );
  } catch (error) {
    console.error("No se pudo calcular la indemnización rápida:", error);
    throw error;
  }
}

function obtenerAclaracionSimulacionIndemnizacion() {
  const porcentaje = String(ultimoResultadoSalarial.porcentajeAumento).replace(
    ".",
    ",",
  );
  const referencia = ultimoResultadoSalarial.referenciaEscala
    ? ` Referencia de actualización mostrada en la página: ${ultimoResultadoSalarial.referenciaEscala}.`
    : "";

  return `La base salarial de esta estimación usa una simulación de aumento hipotético del ${porcentaje}% sobre los valores BGA cargados en la calculadora.${referencia} No es una escala oficial ni una liquidación oficial.`;
}

const tarjetaIndemnizacionRapida = crearTarjetaIndemnizacionRapida({
  contenedor: document.getElementById("indemnizacionRapidaMount"),
  calcular: calcularIndemnizacionBodega,
  obtenerAclaracionResultado: obtenerAclaracionSimulacionIndemnizacion,
  urlCalculadoraTradicional: "indemnizacion.html",
  idPrefix: "bodega-indemnizacion-rapida",
});

const controlesSimulacionBGA = document.getElementById(
  "controlesSimulacionBGA",
);
const botonSiSimularParitariaBGA = document.getElementById(
  "botonSiSimularParitariaBGA",
);
const botonNoSimularParitariaBGA = document.getElementById(
  "botonNoSimularParitariaBGA",
);

function invalidarResultadoPorCambioParitaria() {
  if (!ultimoResultadoSalarial) {
    return;
  }

  const mensaje = document.createElement("p");
  mensaje.className = "simulacion-paritaria__resultado-pendiente";
  mensaje.setAttribute("role", "status");
  mensaje.textContent =
    "La opción de paritaria cambió. Volvé a calcular para actualizar el resultado.";
  const resultadoPDF = document.createElement("div");
  resultadoPDF.id = "divPDF";
  resultadoPDF.appendChild(mensaje);
  document.getElementById("resultado").replaceChildren(resultadoPDF);
}

function elegirOpcionParitaria(opcion) {
  if (opcionParitariaElegida === opcion) {
    return;
  }

  const opcionAnterior = opcionParitariaElegida;
  const simular = opcion === "si";
  const habiaResultado = Boolean(ultimoResultadoSalarial);
  opcionParitariaElegida = opcion;
  simulacionParitariaActiva = simular;

  if (!simular || opcionAnterior === "no") {
    campoPorcentajeAumento.value = "0";
    campoPorcentajeAumento.dispatchEvent(
      new Event("input", { bubbles: true }),
    );
  }

  controlesSimulacionBGA.hidden = !simular;
  botonSiSimularParitariaBGA.setAttribute(
    "aria-pressed",
    String(simular),
  );
  botonNoSimularParitariaBGA.setAttribute(
    "aria-pressed",
    String(!simular),
  );
  botonSiSimularParitariaBGA.setAttribute(
    "aria-expanded",
    String(simular),
  );
  botonNoSimularParitariaBGA.setAttribute(
    "aria-expanded",
    String(simular),
  );

  if (!simular) {
    const botonAyuda = document.getElementById("botonAyudaAumentoBGA");
    const ayuda = document.getElementById("ayudaAumentoBGA");
    botonAyuda.setAttribute("aria-expanded", "false");
    botonAyuda.setAttribute(
      "aria-label",
      "Mostrar ayuda sobre el aumento hipotético",
    );
    ayuda.hidden = true;
  }

  if (habiaResultado) {
    invalidarResultadoPorCambioParitaria();
  }
}

botonSiSimularParitariaBGA.addEventListener("click", () =>
  elegirOpcionParitaria("si"),
);
botonNoSimularParitariaBGA.addEventListener("click", () =>
  elegirOpcionParitaria("no"),
);

//boton para calcular
const formulario = document.getElementById("formulario");
formulario.addEventListener("submit", async (event) => {
  event.preventDefault(); //asi no se recarga la pagina al presionar el boton.
  const resultado = await controladorPrincipal();
  imprimirResultado(resultado);
  ultimoResultadoSalarial = resultado;
  tarjetaIndemnizacionRapida.mostrar();
});

registrarDescargaPDF();
