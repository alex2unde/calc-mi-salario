//------------------------------contrato--------------------------------------------

// Escala vigente de contratistas de viñas y frutales (octubre de 2026).
export const PARITARIA_VIGENTE = {
  cultivos: {
    vinasProduccion: { rem: 16398.25, noRem: 26002.0 },
    vinasSinProduccion: { rem: 24376.76, noRem: 38646.67 },
    frutalesProduccion: { rem: 13625.94, noRem: 21602.42 },
    frutalesSinProduccion: { rem: 23931.87, noRem: 37941.54 },
  },
  intercaladas: {
    unaHilera: { rem: 1572.74, noRem: 2491.28 },
    dosHileras: { rem: 2262.01, noRem: 3292.31 },
    tresHileras: { rem: 2711.42, noRem: 4285.77 },
  },
  tareasUnidad: {
    enguanados: { rem: 234.48, noRem: 361.33 },
    sinEnguanar: { rem: 181.07, noRem: 289.45 },
    rodrigones: { rem: 181.07, noRem: 289.45 },
    cabeceros: { rem: 234.48, noRem: 361.33 },
  },
  sepelioFijo: 7708.85,
  fondoDesempleoPorHa: 1168.27,
  cuotaExtraPorHa: 848.0,
};

function sumarTareas(tipoImporte, tareas) {
  return Object.entries(tareas).reduce((total, [tipoTarea, cantidad]) => {
    const tarifa = PARITARIA_VIGENTE.tareasUnidad[tipoTarea];
    return total + (tarifa ? tarifa[tipoImporte] * Number(cantidad || 0) : 0);
  }, 0);
}

function calcularSubtotal(
  tipoImporte,
  tipoCultivo,
  hectareas,
  intercaladas,
  tareas,
) {
  const cultivo = PARITARIA_VIGENTE.cultivos[tipoCultivo];
  if (!cultivo) return 0;

  const tarifaIntercalada =
    intercaladas === "ninguna"
      ? 0
      : PARITARIA_VIGENTE.intercaladas[intercaladas]?.[tipoImporte] || 0;

  return (
    (cultivo[tipoImporte] + tarifaIntercalada) * Number(hectareas) +
    sumarTareas(tipoImporte, tareas)
  );
}

// Las tareas se reciben como cantidades por unidad: { enguanados: 2, rodrigones: 1 }.
// Los importes del cultivo y de las hileras se multiplican por hectáreas.
export function calcularRemunerativo(
  tipoCultivo,
  hectareas,
  intercaladas,
  tareas = {},
) {
  return calcularSubtotal("rem", tipoCultivo, hectareas, intercaladas, tareas);
}

export function calcularNoRemunerativo(
  tipoCultivo,
  hectareas,
  intercaladas,
  tareas = {},
) {
  return calcularSubtotal(
    "noRem",
    tipoCultivo,
    hectareas,
    intercaladas,
    tareas,
  );
}

export function desgloseDescuentos(totalRem, hectareas) {
  const retencionesDeLey = Number(totalRem) * 0.17;
  const seguroSepelio = PARITARIA_VIGENTE.sepelioFijo;
  const fondoDesempleo =
    PARITARIA_VIGENTE.fondoDesempleoPorHa * Number(hectareas);
  const cuotaExtraordinaria =
    PARITARIA_VIGENTE.cuotaExtraPorHa * Number(hectareas);

  return [
    { nombre: "Retenciones", importe: retencionesDeLey },
    { nombre: "Sepelio", importe: seguroSepelio },
    { nombre: "F. Desempleo", importe: fondoDesempleo },
    { nombre: "Cuota extr.", importe: cuotaExtraordinaria },
  ];
}

export function calcularDescuentos(totalRem, hectareas) {
  return desgloseDescuentos(totalRem, hectareas).reduce(
    (total, descuento) => total + descuento.importe,
    0,
  );
}

export function calcularSueldoNeto(totalRem, totalNoRem, totalDescuentos) {
  return Number(totalRem) + Number(totalNoRem) - Number(totalDescuentos);
}

//---------------------------------------viña----------------------------------------------
//valores globales para viña
//checkbox de trabajo insalubre.

//mensajes eque aparecen en la impresion mostrando en los resulatdos la antiguedad ya seleccionada.
export const MENSAJES_ANTIGUEDAD_VINA = {
  0: "0 a 3 años",
  1: "3 a 6 años",
  2: "6 a 9 años",
  3: "9 a 12 años",
  4: "12 a 15 años",
  5: "15 a 18 años",
  6: "18 a 21 años",
  7: "21 a 24 años",
  8: "24 a 27 años",
  9: "27 a 30 años",
  10: "mas de 30 años",
};

// Escala CCT 154/91, noviembre-diciembre de 2026.
// Fuente: Vina_2026-11y12.pdf. Estos tres importes coinciden con la escala.
// suma mensual no remunerativa
export const ASIGNACION_VINA = 211688;
// valor mensual por refrigerio
export const REFRIGERIO_VIÑA = 168761;
// Subsidio de Sepelio: 40% de un Jornal del obrero Común
export const SEPELIO_VIÑA = 13957;

//se obtiene el % de la antiguedad por categoria.
export function antiguedadViña(basico) {
  return basico * 0.025;
}
export function valorDiaViña(basico, antiguedadViña) {
  return (basico + antiguedadViña) / 25;
}
//funcion para calcular el valor de la hora segun si es insalubre o no. pero decidi no utilizarlo por ahora para poner en funcionamiento ya.
// export function valorHoraViña(valorDiaViña, insalubre) {
//   if (insalubre === true) {
//     return valorDiaViña / 6;
//   } else {
//     return valorDiaViña / 8;
//   }
// }
export function valorHoraViña(valorDiaViña) {
  return valorDiaViña / 8;
}

//El Encargado percibirá el 30% sobre el sueldo establecido para el Obrero Común (Art.32)
function valorEncargado(valorObComun) {
  return valorObComun * 0.3;
}
// El Capataz percibirá el 35% sobre el sueldo establecido para el Obrero Común (Art. 32)
function valorCapataz(valorObComun) {
  return valorObComun * 0.35;
}
//suma de los haberes percibidos
export function sumaHaberesViña(
  basico,
  antiguedadViñacorrespondiente,
  presentismo,
  horasAl50,
  horasAl100,
) {
  return (
    basico +
    antiguedadViñacorrespondiente +
    presentismo +
    horasAl50 +
    horasAl100
  );
}

//-----------------------------------------bodega--------------------------------------
// valores globales para bodega
// asignacion no remunerativa
const ASIGNACION_COMUN = 202584;
const ASIGNACION_AYUDANTE_REPARTO = 210687;
const ASIGNACION_ESPECIAL = 222842;
const ASIGNACION_MEDIO_OFICIAL = 230946;
const ASIGNACION_CALIFICADO = 239049;
const ASIGNACION_LARGA_DISTANCIA = 247152;
const ASIGNACION_FOGUISTA = 255256;
const ASIGNACION_ENCARGADO = 263359;

export const REFRIGERIO = 206659;
export const sepelio = 16331;

export const DIVISOR_JORNALERO = 200;

export function aplicarAumentoHipotetico(importe, porcentajeAumento) {
  return importe * (1 + porcentajeAumento / 100);
}

export function calculoBaseJornal(valorHora, horasDelMes) {
  return valorHora * horasDelMes;
}
export function diaDelJornal(valorHora) {
  return valorHora * 8;
}
//funcion para saber cuantas horas habiles tiene el mes seleccionado.
export function verificarHorasHabiles(mesSeleccionado) {
  const fechaActual = new Date();
  const anioActual = fechaActual.getFullYear();
  const diaDeInicio = new Date(anioActual, Number(mesSeleccionado) - 1, 1);
  const diasDelMes = new Date(anioActual, Number(mesSeleccionado), 0).getDate();

  let diaHabil = 0;
  let diaNoHabil = 0;
  let diaSabdo = 0;

  for (let i = 1; i <= diasDelMes; i++) {
    diaDeInicio.setDate(i);

    let nombreDia = diaDeInicio.toLocaleString("es-AR", { weekday: "long" });

    if (nombreDia === "domingo") {
      diaNoHabil++;
    } else if (nombreDia === "sábado") {
      diaSabdo++;
    } else {
      diaHabil++;
    }
  }

  let horasSabado = diaSabdo * 4;
  let horasSemana = diaHabil * 8;

  let horasHabiles = horasSabado + horasSemana;

  return Math.floor(horasHabiles);
}
//regex para validar que solo se ingresen numeros en los input.
function validarNumeros(numeros) {
  const regexNumero = /^\d+$/;

  if (regexNumero.test(numeros)) {
    return `Solo numeros.`;
  }

  if (numeros.trim() === "") {
    return 0;
  }
}
export function tituloSiNo(tieneTitulo, titulo) {
  const valorDelTitulo = tieneTitulo ? titulo : 0;

  return valorDelTitulo;
}
export function valorHora(categoria, divisorJornalero) {
  return categoria / divisorJornalero;
}
export function valorHoraConItemsPext(categoria, divisorJornalero, antiguedad) {
  return (categoria + antiguedad) / divisorJornalero;
}
export function horasExtra50(valorHoraCitems) {
  return valorHoraCitems * 1.5;
}
export function horasExtra100(valorHoraCitems) {
  return valorHoraCitems * 2;
}
export function valorDiaEfectivo(basico) {
  return basico / 25;
}
export function calcularSuspensionEfectivo(diasSuspension, valorDiaSuspension) {
  return diasSuspension * valorDiaSuspension;
}
export function calcularSuspensionJornal(diasSuspension, valorDiaJornal) {
  return diasSuspension * valorDiaJornal;
}
function calculoHorasMes(horasInput, valorHoras) {
  return Number(horasInput) * Number(valorHoras);
}
export function asignacionNoRem(nombreCategoria) {
  switch (nombreCategoria) {
    case "Op. Común":
      return ASIGNACION_COMUN;
    case "Ayudante de Reparto":
      return ASIGNACION_AYUDANTE_REPARTO;
    case "Op. Especializado":
      return ASIGNACION_ESPECIAL;
    case "1/2 oficial":
      return ASIGNACION_MEDIO_OFICIAL;
    case "Calificado/Clarkista":
      return ASIGNACION_CALIFICADO;
    case "Larga distancia/Tonelero":
      return ASIGNACION_LARGA_DISTANCIA;
    case "Mecanico/ tetrabrick/ Foguista/ Oficial/ Destilador":
      return ASIGNACION_FOGUISTA;
    case "Oficiales toneleros vasija grande. Encargados de sección":
      return ASIGNACION_ENCARGADO;
    default:
      return console.log("Error en asignacionNoRem");
  }
}
export function calculoPresCompleto(basicoComun) {
  return basicoComun * 0.1;
}
// Tambien sirve para viña
export function calculoPresPerfecto(basicoComun) {
  return basicoComun * 0.05;
}
export function obtenerPorcentajeAntiguedad(anios) {
  const aniosValidados = Number(anios);

  if (
    !Number.isInteger(aniosValidados) ||
    aniosValidados < 1 ||
    aniosValidados > 30
  ) {
    return 0;
  }

  if (aniosValidados <= 25) {
    return aniosValidados / 100;
  }

  return (25 + (aniosValidados - 25) * 0.5) / 100;
}

export function calcularAntiguedad(categoria, porcentajeAntiguedad) {
  return categoria * porcentajeAntiguedad;
}
export function sumaHaberes(
  radioMes,
  categoria,
  antiguedad,
  titulo,
  presentPerfec,
  presentComplet,
  horasEx50,
  horasEx100,
) {
  if (radioMes) {
    return (
      categoria +
      antiguedad +
      titulo +
      presentPerfec +
      presentComplet +
      horasEx50 +
      horasEx100
    );
  } else {
    return categoria + antiguedad + titulo + horasEx50 + horasEx100;
  }
}
export function totalNeto(
  totalHaberes,
  descuentos,
  anticipo,
  refrigerio,
  noRemunerativo,
  dineroEnNegro,
) {
  return (
    totalHaberes -
    descuentos -
    anticipo +
    refrigerio +
    noRemunerativo +
    dineroEnNegro
  );
}
export function jubilacion(sueldoBruto) {
  return sueldoBruto * 0.11;
}
export function ley19032(sueldoBruto) {
  return sueldoBruto * 0.03;
}
export function sindicato(sueldoBruto) {
  return sueldoBruto * 0.02;
}
export function obraSocial(sueldoBruto) {
  return sueldoBruto * 0.03;
}
export function totalDescuentos(
  sepelio,
  descuentoJubilacion,
  descuentoLey19032,
  descuentoSindicato,
  OBRA_SOCIAL,
  suspensiones,
) {
  return (
    sepelio +
    descuentoJubilacion +
    descuentoLey19032 +
    descuentoSindicato +
    OBRA_SOCIAL +
    suspensiones
  );
}
export function sueldoFinal(totalSuma, totalDescuentos) {
  return totalSuma - totalDescuentos;
}

// -------------Indemnizacion-------------------------------------------------

//Dias totales del año de despido.
export function anioDiasTotales(fechaFin) {
  const parteFecha = fechaFin.split("-");
  const anio = Number(parteFecha[0]);
  const milisegundosPorDia = 1000 * 60 * 60 * 24;
  const fechaInicioAnio = new Date(anio, 0, 1);

  const diasDelAnio =
    Math.floor(
      (new Date(anio, 11, 31) - fechaInicioAnio) / milisegundosPorDia,
    ) + 1;

  return diasDelAnio;
}

//Dias totales del mes de despido.
export function diasDelUltimoMes(fechaFin) {
  const parteFecha = fechaFin.split("-");
  const anio = Number(parteFecha[0]);
  const mes = Number(parteFecha[1]);

  const fechaInicioMes = new Date(anio, mes - 1, 1);
  const fechaFinMes = new Date(anio, mes, 0);

  const milisegundosPorDia = 1000 * 60 * 60 * 24;
  const milisegundosDelMes = fechaFinMes - fechaInicioMes;
  const diasDelMes = milisegundosDelMes / milisegundosPorDia;

  return diasDelMes;
}

//Liquidacion por antiguedad.
export function calcularAntiguedadIndem(años, mejorSueldo) {
  return años * mejorSueldo;
}

//Dias trabajados por el operario.
export function diasTrabajadosTotales(fechaInicio, fechaFin) {
  const fechaIngreso = new Date(fechaInicio);
  const fechaEgreso = new Date(fechaFin);

  const milisegundosPorDia = 1000 * 60 * 60 * 24;
  const milisegundosTrabajados = fechaEgreso - fechaIngreso;
  const diasTrabajados =
    Math.floor(milisegundosTrabajados / milisegundosPorDia) + 1;

  return diasTrabajados;
}

//Meses trabajados.
export function calcularMes(fechaInicio, fechaFin) {
  const fechaIngreso = fechaInicio.split("-");
  const fechaEgreso = fechaFin.split("-");

  const anioIngreso = Number(fechaIngreso[0]);
  const mesIngreso = Number(fechaIngreso[1]);
  const anioEgreso = Number(fechaEgreso[0]);
  const mesEgreso = Number(fechaEgreso[1]);

  const mesesTotales =
    (anioEgreso - anioIngreso) * 12 + (mesEgreso - mesIngreso);

  return mesesTotales;
}

//Años proporcionales. si años >= 3 meses cuenta un año mas.
export function calcularAños(diasTrabajados) {
  const años = Math.floor(diasTrabajados / 365);

  if (diasTrabajados % 365 >= 90) {
    return años + 1;
  } else {
    return años;
  }
}

//Dias trabajados el ultimo mes.
export function diasUltMes(fechaFin) {
  const parteFecha = fechaFin.split("-");
  const anio = Number(parteFecha[0]);
  const mes = Number(parteFecha[1]) - 1;
  const dia = Number(parteFecha[2]);

  const fechaInicioMes = new Date(anio, mes, 1);
  const fechaEgreso = new Date(anio, mes, dia);

  const milisegundosPorDia = 1000 * 60 * 60 * 24;
  const milisegundosTrabajados = fechaEgreso - fechaInicioMes;
  const diasTrabajados =
    Math.floor(milisegundosTrabajados / milisegundosPorDia) + 1;

  return diasTrabajados;
}

//para saber cuanto le corresponde por el ultimo mes trabajado.
export function valorUltimoMes(diasTrabajadosUltMes, valorHora) {
  return diasTrabajadosUltMes * 8 * valorHora;
}

//Dias trabajados el ultimo añó.
export function diasTrabajadosUltAnio(fechaFin) {
  const parteFecha = fechaFin.split("-");
  const anio = Number(parteFecha[0]);
  const mes = Number(parteFecha[1]) - 1;
  const dia = Number(parteFecha[2]);

  //milisegundos desde el 1 de enero de 1970 hasta el 1 de enero del año de egreso.
  const fechaInicioAnio = new Date(anio, 0, 1);
  //milisegundos desde el 1 de enero de 1970 hasta la fecha de egreso.
  const fechaEgreso = new Date(anio, mes, dia);

  const milisegundosPorDia = 1000 * 60 * 60 * 24;
  const milisegundosTrabajados = fechaEgreso - fechaInicioAnio;
  const diasTrabajados = milisegundosTrabajados / milisegundosPorDia + 1;

  return diasTrabajados;
}

export function vacacionesSegunAntiguedad(antiguedad) {
  if (antiguedad < 5) {
    return 14;
  } else if (antiguedad >= 5 && antiguedad < 10) {
    return 21;
  } else if (antiguedad >= 10 && antiguedad < 20) {
    return 28;
  } else {
    return 35;
  }
}

//Pago de aguinaldo en base a los meses trabajados en el semestre.
export function calcularAguinaldoProporcional(fechaFin, mejorSueldo) {
  const parteFecha = fechaFin.split("-");
  const anio = Number(parteFecha[0]);
  const mes = Number(parteFecha[1]) - 1;
  const dia = Number(parteFecha[2]);

  //milisegundos desde el 1 de enero de 1970 hasta la fecha de egreso.
  const fechaEgreso = new Date(anio, mes, dia);

  const esPrimerSemestre = mes < 6;

  //1 de enero o 30 de junio.
  const fechaInicioSemestre = esPrimerSemestre
    ? new Date(anio, 0, 1)
    : new Date(anio, 6, 1); //Se restó 1 para llegar al 30 de junio.

  //30 de junio o 31 de diciembre
  const fechaFinSemestre = esPrimerSemestre
    ? new Date(anio, 5, 30)
    : new Date(anio, 11, 31);

  const milisegundosPorDia = 1000 * 60 * 60 * 24;

  //Sumamos 1 porque el día que lo despiden también se considera trabajado.
  const diasTrabajados =
    Math.floor((fechaEgreso - fechaInicioSemestre) / milisegundosPorDia) + 1;
  const diasTotalesSemestre =
    Math.floor((fechaFinSemestre - fechaInicioSemestre) / milisegundosPorDia) +
    1;

  const aguinaldoPorSemestre = mejorSueldo / 2;
  const proporcionalAguinaldo =
    (diasTrabajados / diasTotalesSemestre) * aguinaldoPorSemestre;

  return proporcionalAguinaldo;
}

//Pago de vacaciones segun los dias trabajados el ultimo año.
export function vacacionesProporcionales(
  diasSegAntiguedad,
  mayorSueldo,
  diasTrabajadosDelAnio,
  diasDelAnio,
) {
  const valorDiaVacaciones = mayorSueldo / 25;
  const vacacionesCorrespondientes =
    (diasTrabajadosDelAnio * diasSegAntiguedad) / diasDelAnio;

  return vacacionesCorrespondientes * valorDiaVacaciones;
}

export function vacacionesSAC(vacacionesProporcionales) {
  return vacacionesProporcionales / 12;
}

//Si le deben vacaciones de años anteriores.
export function vacacionesAdeudadas(diasQueLeDeben, mayorSueldo) {
  const valorDiaVacaciones = mayorSueldo / 25;
  return diasQueLeDeben * valorDiaVacaciones;
}

export function vacacionesAdeudadasSAC(deudaVacaciones) {
  return deudaVacaciones / 12;
}

// 1. Menos de 3 meses (Período de prueba)
// 2. Si ya pasó los 90 días, verificamos si tiene 5 años o menos.
// 3. Si no es menor a 90 días ni menor a 5 años, por descarte tiene más de 5 años
export function preAvisoCalculo(diasTrabajados, mayorSueldo, antiguedad) {
  if (diasTrabajados < 90) {
    return mayorSueldo / 2;
  } else if (antiguedad <= 5) {
    return mayorSueldo;
  } else {
    return mayorSueldo * 2;
  }
}

export function SACsobrePreaviso(mayorSueldo) {
  return mayorSueldo / 12;
}

export function IntegracionMesDespido(
  diasUltMes,
  mayorSueldo,
  diasDelMes = 30,
) {
  const diasNoTrabajados = diasDelMes - diasUltMes;

  const valorDiaNormal = mayorSueldo / diasDelMes;

  return diasNoTrabajados * valorDiaNormal;
}
export function integracionMesDespidoSAC(integracionMesDespido) {
  return integracionMesDespido / 12;
}

export function totalSinCausayCP(
  vacacionesPropo,
  SACvacaciones,
  SACaguinaldo,
  liquidxAños,
  intMesDespido,
  intMesDespidoSAC,
  preaviso,
  preavisoSAC,
  preAviso,
  vacacionesDeuda,
  vacacionesDeudaSAC,
) {
  if (!preAviso) {
    return (
      vacacionesPropo +
      SACvacaciones +
      SACaguinaldo +
      liquidxAños +
      intMesDespido +
      intMesDespidoSAC +
      preaviso +
      preavisoSAC +
      vacacionesDeuda +
      vacacionesDeudaSAC
    );
  } else {
    return (
      vacacionesPropo +
      SACvacaciones +
      SACaguinaldo +
      liquidxAños +
      intMesDespido +
      intMesDespidoSAC +
      vacacionesDeuda +
      vacacionesDeudaSAC
    );
  }
}

export function calcularIndemnizacionRapidaBodega(
  mayorSueldo,
  fechaInicio,
  fechaFin,
) {
  if (typeof mayorSueldo !== "number") {
    throw new TypeError("El sueldo debe ser un número.");
  }
  if (!Number.isFinite(mayorSueldo) || mayorSueldo <= 0) {
    throw new RangeError("El sueldo debe ser un número positivo y finito.");
  }

  const validarFecha = (fecha, nombre) => {
    if (typeof fecha !== "string") {
      throw new TypeError(
        `${nombre} debe ser una fecha con formato AAAA-MM-DD.`,
      );
    }

    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
    if (!partes) {
      throw new RangeError(
        `${nombre} debe ser una fecha válida con formato AAAA-MM-DD.`,
      );
    }

    const [, anio, mes, dia] = partes.map(Number);
    const fechaValidada = new Date(0);
    fechaValidada.setUTCHours(0, 0, 0, 0);
    fechaValidada.setUTCFullYear(anio, mes - 1, dia);

    if (
      fechaValidada.getUTCFullYear() !== anio ||
      fechaValidada.getUTCMonth() !== mes - 1 ||
      fechaValidada.getUTCDate() !== dia
    ) {
      throw new RangeError(
        `${nombre} debe ser una fecha válida con formato AAAA-MM-DD.`,
      );
    }
  };

  validarFecha(fechaInicio, "La fecha de inicio");
  validarFecha(fechaFin, "La fecha de fin");

  if (fechaInicio > fechaFin) {
    throw new RangeError(
      "La fecha de inicio no puede ser posterior a la fecha de fin.",
    );
  }

  const diasTrabajados = diasTrabajadosTotales(fechaInicio, fechaFin);
  const añosTrabajados = calcularAños(diasTrabajados);
  const indemnizacionAntiguedad = calcularAntiguedadIndem(
    añosTrabajados,
    mayorSueldo,
  );
  const SACaguinaldo = calcularAguinaldoProporcional(fechaFin, mayorSueldo);
  const diasTrabajadosDelAnio = diasTrabajadosUltAnio(fechaFin);
  const diasDelAnio = anioDiasTotales(fechaFin);
  const diasVacacionesPorAntiguedad = vacacionesSegunAntiguedad(añosTrabajados);
  const vacacionesProp = vacacionesProporcionales(
    diasVacacionesPorAntiguedad,
    mayorSueldo,
    diasTrabajadosDelAnio,
    diasDelAnio,
  );
  const SACvacaciones = vacacionesSAC(vacacionesProp);
  const diasTrabajadosUltimoMes = diasUltMes(fechaFin);
  const intMesDespido = IntegracionMesDespido(
    diasTrabajadosUltimoMes,
    mayorSueldo,
    30,
  );
  const intMesDespidoSAC = integracionMesDespidoSAC(intMesDespido);
  const total = totalSinCausayCP(
    vacacionesProp,
    SACvacaciones,
    SACaguinaldo,
    indemnizacionAntiguedad,
    intMesDespido,
    intMesDespidoSAC,
    0,
    0,
    true,
    0,
    0,
  );

  return {
    diasTrabajados,
    añosTrabajados,
    indemnizacionAntiguedad,
    SACaguinaldo,
    vacacionesProp,
    SACvacaciones,
    intMesDespido,
    intMesDespidoSAC,
    total,
  };
}

export function calcularIndemnizacionRapidaViña(
  sueldoComputable,
  fechaInicio,
  fechaFin,
) {
  if (typeof sueldoComputable !== "number") {
    throw new TypeError("El sueldo debe ser un número.");
  }
  if (!Number.isFinite(sueldoComputable) || sueldoComputable <= 0) {
    throw new RangeError("El sueldo debe ser un número positivo y finito.");
  }

  const MILISEGUNDOS_POR_DIA = 24 * 60 * 60 * 1000;

  const crearFechaUTC = (anio, mes, dia) => {
    const fecha = new Date(0);
    fecha.setUTCHours(0, 0, 0, 0);
    fecha.setUTCFullYear(anio, mes, dia);
    return fecha;
  };

  const validarFecha = (fecha, nombre) => {
    if (typeof fecha !== "string") {
      throw new TypeError(
        `${nombre} debe ser una fecha con formato AAAA-MM-DD.`,
      );
    }

    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
    if (!partes) {
      throw new RangeError(
        `${nombre} debe ser una fecha válida con formato AAAA-MM-DD.`,
      );
    }

    const [, anio, mes, dia] = partes.map(Number);
    const fechaValidada = crearFechaUTC(anio, mes - 1, dia);

    if (
      fechaValidada.getUTCFullYear() !== anio ||
      fechaValidada.getUTCMonth() !== mes - 1 ||
      fechaValidada.getUTCDate() !== dia
    ) {
      throw new RangeError(
        `${nombre} debe ser una fecha válida con formato AAAA-MM-DD.`,
      );
    }

    return { anio, mes, dia, fecha: fechaValidada };
  };

  const ingreso = validarFecha(fechaInicio, "La fecha de inicio");
  const egreso = validarFecha(fechaFin, "La fecha de fin");

  if (ingreso.fecha > egreso.fecha) {
    throw new RangeError(
      "La fecha de inicio no puede ser posterior a la fecha de fin.",
    );
  }

  const diasTrabajados =
    Math.floor((egreso.fecha - ingreso.fecha) / MILISEGUNDOS_POR_DIA) + 1;
  const añosTrabajados = calcularAños(diasTrabajados);
  const indemnizacionAntiguedad = calcularAntiguedadIndem(
    añosTrabajados,
    sueldoComputable,
  );

  const primerMesSemestre = egreso.mes <= 6 ? 0 : 6;
  const fechaInicioSemestre = crearFechaUTC(egreso.anio, primerMesSemestre, 1);
  const fechaFinSemestre = crearFechaUTC(egreso.anio, primerMesSemestre + 6, 0);
  const diasTrabajadosSemestre =
    Math.floor((egreso.fecha - fechaInicioSemestre) / MILISEGUNDOS_POR_DIA) + 1;
  const diasTotalesSemestre =
    Math.floor(
      (fechaFinSemestre - fechaInicioSemestre) / MILISEGUNDOS_POR_DIA,
    ) + 1;
  const SACaguinaldo =
    (sueldoComputable / 2) * (diasTrabajadosSemestre / diasTotalesSemestre);

  const fechaInicioAnio = crearFechaUTC(egreso.anio, 0, 1);
  const fechaFinAnio = crearFechaUTC(egreso.anio, 11, 31);
  const diasTrabajadosDelAnio =
    Math.floor((egreso.fecha - fechaInicioAnio) / MILISEGUNDOS_POR_DIA) + 1;
  const diasDelAnio =
    Math.floor((fechaFinAnio - fechaInicioAnio) / MILISEGUNDOS_POR_DIA) + 1;
  const diasVacacionesPorAntiguedad = vacacionesSegunAntiguedad(añosTrabajados);
  const vacacionesProp = vacacionesProporcionales(
    diasVacacionesPorAntiguedad,
    sueldoComputable,
    diasTrabajadosDelAnio,
    diasDelAnio,
  );
  const SACvacaciones = vacacionesSAC(vacacionesProp);

  const fechaFinMes = crearFechaUTC(egreso.anio, egreso.mes, 0);
  const diasRestantesDelMes = Math.max(
    0,
    Math.floor((fechaFinMes - egreso.fecha) / MILISEGUNDOS_POR_DIA),
  );
  const intMesDespido = diasRestantesDelMes * (sueldoComputable / 30);
  const intMesDespidoSAC = integracionMesDespidoSAC(intMesDespido);

  const preaviso = 0;
  const preavisoSAC = 0;
  const vacacionesDeuda = 0;
  const vacacionesDeudaSAC = 0;
  const total =
    indemnizacionAntiguedad +
    SACaguinaldo +
    vacacionesProp +
    SACvacaciones +
    intMesDespido +
    intMesDespidoSAC;

  return {
    diasTrabajados,
    añosTrabajados,
    indemnizacionAntiguedad,
    SACaguinaldo,
    vacacionesProp,
    SACvacaciones,
    intMesDespido,
    intMesDespidoSAC,
    preaviso,
    preavisoSAC,
    vacacionesDeuda,
    vacacionesDeudaSAC,
    total,
  };
}

export function totalConCausaOrenuncia(
  diasTrabajadosDelMes,
  SACsemestre,
  vacacionesNoGozadas,
  SACvacacionesNoGozadas,
  vacacionesDeudaNumero,
  vacacionesDeudaSAC,
) {
  return (
    diasTrabajadosDelMes +
    SACsemestre +
    vacacionesNoGozadas +
    SACvacacionesNoGozadas +
    vacacionesDeudaNumero +
    vacacionesDeudaSAC
  );
}

//---------------------Conversion a dolar, real y chilenos-------------------------------------------------

const CLAVES_COTIZACIONES = {
  dolarBlue: "sueldoBodega.cotizaciones.v1.dolarBlue",
  real: "sueldoBodega.cotizaciones.v1.real",
  pesoChileno: "sueldoBodega.cotizaciones.v1.pesoChileno",
};

function esValorCotizacionValido(valor) {
  return typeof valor === "number" && Number.isFinite(valor) && valor > 0;
}

function leerCotizacionGuardada(clave) {
  try {
    const almacenamiento = globalThis.localStorage;
    if (!almacenamiento) return null;

    const contenido = almacenamiento.getItem(clave);
    if (typeof contenido !== "string") return null;

    const cotizacion = JSON.parse(contenido);
    const fechaActualizacionValida =
      cotizacion?.fechaActualizacion === null ||
      (typeof cotizacion?.fechaActualizacion === "string" &&
        cotizacion.fechaActualizacion.length > 0);

    if (
      !cotizacion ||
      typeof cotizacion !== "object" ||
      cotizacion.version !== 1 ||
      !esValorCotizacionValido(cotizacion.venta) ||
      !fechaActualizacionValida ||
      typeof cotizacion.fechaAlmacenamiento !== "string" ||
      !Number.isFinite(Date.parse(cotizacion.fechaAlmacenamiento))
    ) {
      return null;
    }

    return cotizacion.venta;
  } catch {
    return null;
  }
}

function guardarCotizacion(clave, venta, fechaActualizacion) {
  try {
    const almacenamiento = globalThis.localStorage;
    if (!almacenamiento) return;

    almacenamiento.setItem(
      clave,
      JSON.stringify({
        version: 1,
        venta,
        fechaActualizacion:
          typeof fechaActualizacion === "string" &&
          fechaActualizacion.length > 0
            ? fechaActualizacion
            : null,
        fechaAlmacenamiento: new Date().toISOString(),
      }),
    );
  } catch {
    // La cotización de red sigue siendo utilizable aunque falle el almacenamiento.
  }
}

async function obtenerCotizacion(url, clave, nombre) {
  try {
    const respuesta = await fetch(url);
    if (!respuesta.ok) {
      throw new Error(`La API respondió con HTTP ${respuesta.status}.`);
    }

    const datos = await respuesta.json();
    if (!esValorCotizacionValido(datos?.venta)) {
      throw new Error("La API devolvió una cotización inválida.");
    }

    guardarCotizacion(clave, datos.venta, datos.fechaActualizacion);
    return datos.venta;
  } catch (error) {
    console.error(`Error al obtener la cotización de ${nombre}:`, error);
    return leerCotizacionGuardada(clave);
  }
}

export async function cotizacionDolar() {
  return obtenerCotizacion(
    "https://dolarapi.com/v1/dolares/blue",
    CLAVES_COTIZACIONES.dolarBlue,
    "dólar",
  );
}

export function convertirPesosADolares(montoEnPesos, cotizacionDolar) {
  if (cotizacionDolar) {
    return montoEnPesos / cotizacionDolar;
  } else {
    return null;
  }
}

export async function cotizacionReal() {
  return obtenerCotizacion(
    "https://dolarapi.com/v1/cotizaciones/brl",
    CLAVES_COTIZACIONES.real,
    "real",
  );
}

export function convertirPesosAReales(montoEnPesos, cotizacionReal) {
  if (cotizacionReal) {
    return montoEnPesos / cotizacionReal;
  } else {
    return null;
  }
}

export async function cotizacionChileno() {
  return obtenerCotizacion(
    "https://dolarapi.com/v1/cotizaciones/clp",
    CLAVES_COTIZACIONES.pesoChileno,
    "peso chileno",
  );
}

export function convertirAchilenos(montoEnPesos, cotizacionChileno) {
  if (cotizacionChileno) {
    return montoEnPesos / cotizacionChileno;
  } else {
    return null;
  }
}
