type ModoEjecucion = "paso" | "rapida";
type DireccionMovimiento = "L" | "R" | "S";

interface Transicion {
  origen: string;
  leer: string;
  destino: string;
  escribir: string;
  mover: DireccionMovimiento;
}

interface EspecificacionMaquina {
  estados: string[];
  estadoInicial: string;
  estadosFinales: string[];
  transiciones: Transicion[];
}

interface Punto {
  x: number;
  y: number;
}

const btnPaso = document.getElementById("btnPasoAPaso") as HTMLButtonElement | null;
const btnRapida = document.getElementById("btnEjecucionRapida") as HTMLButtonElement | null;
const cajaJflap = document.getElementById("cajaJflap") as HTMLDivElement | null;

let modoActual: ModoEjecucion = "paso";

function seleccionarModo(nuevoModo: ModoEjecucion): void {
  if (!btnPaso || !btnRapida) {
    return;
  }

  modoActual = nuevoModo;

  if (modoActual === "paso") {
    btnPaso.style.backgroundColor = "#cccccc";
    btnRapida.style.backgroundColor = "";
  } else {
    btnRapida.style.backgroundColor = "#cccccc";
    btnPaso.style.backgroundColor = "";
  }
}

seleccionarModo("paso");

btnPaso?.addEventListener("click", () => {
  if (modoActual === "paso") {
    return;
  }
  seleccionarModo("paso");
});

btnRapida?.addEventListener("click", () => {
  if (modoActual === "rapida") {
    return;
  }
  seleccionarModo("rapida");
});

function parsearTextoMaquina(textoCrudo: string): EspecificacionMaquina {
  const lineas = textoCrudo
    .split(/\r?\n/)
    .map((linea) => linea.trim())
    .filter(Boolean);

  let estados: string[] = [];
  let estadoInicial = "q0";
  let estadosFinales: string[] = [];
  const transiciones: Transicion[] = [];

  for (const linea of lineas) {
    if (linea.startsWith("Q=")) {
      estados = linea
        .replace(/^Q=\s*\{|\}$/g, "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (linea.startsWith("q0=")) {
      estadoInicial = linea.split("=")[1].trim();
    } else if (linea.startsWith("F=")) {
      estadosFinales = linea
        .replace(/^F=\s*\{|\}$/g, "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (linea.startsWith("δ")) {
      const coincidencia = linea.match(
        /δ\s*\(\s*([^,]+)\s*,\s*([^)]+)\s*\)\s*=\s*\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([LRS])\s*\)/i
      );

      if (coincidencia) {
        const [, origen, leer, destino, escribir, moverCrudo] = coincidencia;
        transiciones.push({
          origen: origen.trim(),
          leer: leer.trim(),
          destino: destino.trim(),
          escribir: escribir.trim(),
          mover: moverCrudo.toUpperCase() as DireccionMovimiento,
        });
      }
    }
  }

  const conjuntoEstados = new Set<string>(estados);
  if (estadoInicial) conjuntoEstados.add(estadoInicial);
  estadosFinales.forEach((f) => conjuntoEstados.add(f));
  transiciones.forEach((t) => {
    conjuntoEstados.add(t.origen);
    conjuntoEstados.add(t.destino);
  });

  return {
    estados: Array.from(conjuntoEstados),
    estadoInicial,
    estadosFinales,
    transiciones,
  };
}

function crearElementoSvg(tag: string, atributos: Record<string, string | number>): SVGElement {
  const elemento = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [clave, valor] of Object.entries(atributos)) {
    elemento.setAttribute(clave, String(valor));
  }
  return elemento;
}

function crearMarcadorFlecha(): SVGDefsElement {
  const defs = crearElementoSvg("defs", {}) as SVGDefsElement;
  const marcador = crearElementoSvg("marker", {
    id: "flecha",
    markerWidth: 8,
    markerHeight: 8,
    refX: 7,
    refY: 4,
    orient: "auto",
  });

  marcador.appendChild(
    crearElementoSvg("path", {
      d: "M 0 0 L 8 4 L 0 8 z",
      fill: "#222222",
    })
  );

  defs.appendChild(marcador);
  return defs;
}

function agregarTextoMultilinea(
  svg: SVGElement,
  lineas: string[],
  x: number,
  yInicial: number,
  altoLinea = 12,
  alineacion: "start" | "middle" | "end" = "middle"
): void {
  const texto = crearElementoSvg("text", {
    x,
    y: yInicial,
    "text-anchor": alineacion,
    "font-size": 10.5,
    "font-family": "sans-serif",
    fill: "#111111",
  });

  lineas.forEach((linea, indice) => {
    const tspan = crearElementoSvg("tspan", {
      x,
      dy: indice === 0 ? 0 : altoLinea,
    });
    tspan.textContent = linea;
    texto.appendChild(tspan);
  });

  svg.appendChild(texto);
}

function calcularPosiciones(
  estados: string[],
  ancho: number,
  alto: number
): Map<string, Punto> {

  const posiciones = new Map<string, Punto>();
  const total = estados.length;

  if (total === 0) return posiciones;

  // Distribución equilibrada de estados
  const columnas = total === 1
    ? 1
    : Math.min(5, Math.max(2, Math.ceil(total / 2)));

  const filas = Math.ceil(total / columnas);

  // Márgenes de seguridad
  const margenX = 90;
  const margenY = 100;

  const usableW = Math.max(ancho - margenX * 2, 100);
  const usableH = Math.max(alto - margenY * 2, 80);

  estados.forEach((estado, indice) => {

    const fila = Math.floor(indice / columnas);
    const col = indice % columnas;

    // Centrar también las filas incompletas
    const inicioFila = fila * columnas;
    const estadosEnFila = Math.min(
      columnas,
      total - inicioFila
    );

    const pasoX = columnas > 1
      ? usableW / (columnas - 1)
      : 0;

    const anchoFila = (estadosEnFila - 1) * pasoX;
    const inicioX = (ancho - anchoFila) / 2;

    const x = inicioX + col * pasoX;

    const y = filas === 1
      ? alto / 2
      : margenY + (fila / (filas - 1)) * usableH;

    posiciones.set(estado, { x, y });
  });

  return posiciones;
}

function dibujarFlechaInicial(
  svg: SVGElement,
  posiciones: Map<string, Punto>,
  estadoInicial: string,
  radioEstado: number
): void {
  const puntoInicial = posiciones.get(estadoInicial);
  if (!puntoInicial) {
    return;
  }
  svg.appendChild(
    crearElementoSvg("line", {
      x1: puntoInicial.x - radioEstado - 28,
      y1: puntoInicial.y,
      x2: puntoInicial.x - radioEstado - 2,
      y2: puntoInicial.y,
      stroke: "#222222",
      "stroke-width": 2,
      "marker-end": "url(#flecha)",
    })
  );
}


function dibujarTransiciones(
  svg: SVGElement,
  transiciones: Transicion[],
  posiciones: Map<string, Punto>,
  radioEstado: number
): void {
  const agrupadas = new Map<string, Transicion[]>();

  for (const transicion of transiciones) {
    const clave = `${transicion.origen}__${transicion.destino}`;
    const lista = agrupadas.get(clave) ?? [];

    lista.push(transicion);
    agrupadas.set(clave, lista);
  }

  const altoLinea = 12;

  for (const [clave, lista] of agrupadas.entries()) {
    const [origen, destino] = clave.split("__");

    const p1 = posiciones.get(origen);
    const p2 = posiciones.get(destino);

    if (!p1 || !p2){ 
      continue
    };

    const lineasEtiqueta = lista.map((t) => `${t.leer};${t.escribir},${t.mover}`);

    if (origen === destino) {
      const xLoop1 = p1.x - 8;
      const yLoop1 = p1.y - radioEstado;

      const xLoop2 = p1.x + 8;
      const yLoop2 = p1.y - radioEstado;

      const rutaBucle = `M ${xLoop1} ${yLoop1} 
      C ${p1.x - 22} ${p1.y - 48}, 
        ${p1.x + 22} ${p1.y - 48}, 
        ${xLoop2} ${yLoop2}`;

      svg.appendChild(
        crearElementoSvg("path", {
          d: rutaBucle,
          fill: "none",
          stroke: "#333333",
          "stroke-width": 1.5,
          "marker-end": "url(#flecha)",
        })
      );

      const yTextoBucle =p1.y - 44 - (lineasEtiqueta.length - 1) * altoLinea;

      agregarTextoMultilinea(svg,lineasEtiqueta,p1.x,yTextoBucle,altoLinea,"middle");

      continue;
    }

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;

    const distancia = Math.hypot(dx, dy) || 1;

    const ux = dx / distancia;
    const uy = dy / distancia;

    const xInicio = p1.x + ux * radioEstado;
    const yInicio = p1.y + uy * radioEstado;

    const xFin = p2.x - ux * (radioEstado + 4);
    const yFin = p2.y - uy * (radioEstado + 4);

    const xMedio = (xInicio + xFin) / 2;
    const yMedio = (yInicio + yFin) / 2;

    const nx = -uy;
    const ny = ux;

    const hayRegreso = agrupadas.has(`${destino}__${origen}`);

    const magnitudCurvatura = Math.min(
      150,
      Math.max(55, distancia * 0.16)
    );

    const curvatura = -magnitudCurvatura;

    const xControl = xMedio + nx * curvatura;
    const yControl = yMedio + ny * curvatura;

    const rutaFlecha =`M ${xInicio} ${yInicio} ` + `Q ${xControl} ${yControl} `+`${xFin} ${yFin}`;

    svg.appendChild(
      crearElementoSvg("path", {
        d: rutaFlecha,
        fill: "none",
        stroke: "#333333",
        "stroke-width": 1.5,
        "marker-end": "url(#flecha)",
      })
    );

    const xCurvaMedio = 0.25 * xInicio + 0.5 * xControl + 0.25 * xFin;
    const yCurvaMedio = 0.25 * yInicio + 0.5 * yControl + 0.25 * yFin;
    const separacion = hayRegreso ? 24 : 20;
    const signoCurva = Math.sign(curvatura);
    const xTexto = xCurvaMedio + nx * signoCurva * separacion;

    const yTexto = yCurvaMedio + ny * signoCurva * separacion -((lineasEtiqueta.length - 1) * altoLinea) / 2;

    agregarTextoMultilinea(svg,lineasEtiqueta,xTexto,yTexto,altoLinea,"middle");
  }
}


function dibujarEstados(
  svg: SVGElement,
  estados: string[],
  estadosFinales: string[],
  posiciones: Map<string, Punto>,
  radioEstado: number
): void {
  const finalesSet = new Set(estadosFinales);

  for (const estado of estados) {
    const punto = posiciones.get(estado);
    if (!punto) continue;

    svg.appendChild(
      crearElementoSvg("circle", {
        cx: punto.x,
        cy: punto.y,
        r: radioEstado,
        fill: "#f9eba7",
        stroke: "#222222",
        "stroke-width": 2,
        "data-estado": estado,
      })
    );
    if (finalesSet.has(estado)) {
      svg.appendChild(
        crearElementoSvg("circle", {
          cx: punto.x,
          cy: punto.y,
          r: radioEstado - 4,
          fill: "none",
          stroke: "#222222",
          "stroke-width": 1.6,
        })
      );
    }

    const etiquetaEstado = crearElementoSvg("text", {
      x: punto.x,
      y: punto.y + 4,
      "text-anchor": "middle",
      "font-size": 11.5,
      "font-weight": "bold",
      "font-family": "sans-serif",
      fill: "#111111",
    });
    etiquetaEstado.textContent = estado;
    svg.appendChild(etiquetaEstado);
  }
}

function dibujarMaquina(textoCrudo: string): void {

  if (!cajaJflap){ 
    return;
  }

  const especificacion = parsearTextoMaquina(textoCrudo);

  cajaJflap.innerHTML = "";

  const ancho = Math.max(cajaJflap.clientWidth, 680);
  const alto = Math.max(cajaJflap.clientHeight, 520);

  const radioEstado = 22;

  const svg = crearElementoSvg("svg", {
    viewBox: `0 0 ${ancho} ${alto}`,
    width: "100%",
    height: "100%",
  });

  svg.style.display = "block";

  svg.appendChild(crearMarcadorFlecha());

  const posiciones = calcularPosiciones(
    especificacion.estados,
    ancho,
    alto
  );

  dibujarFlechaInicial(
    svg,
    posiciones,
    especificacion.estadoInicial,
    radioEstado
  );

  dibujarTransiciones(
    svg,
    especificacion.transiciones,
    posiciones,
    radioEstado
  );

  dibujarEstados(
    svg,
    especificacion.estados,
    especificacion.estadosFinales,
    posiciones,
    radioEstado
  );

  cajaJflap.appendChild(svg);
}

const textoGuardado = sessionStorage.getItem("txt");
if (textoGuardado) {
  dibujarMaquina(textoGuardado);

}

import { ImpresoraCinta } from "./cinta.js";
import { parsearTextoMaquina as parsearMaquinaCompleta } from "./analisis.js";
import type { MaquinaParseada } from "./analisis.js";
import {
  ejecutarRapido,
  crearConfiguracion,
  darPaso,
  paradaDe,
  type Configuracion,
} from "./ejecucion.js";

const impresoraCinta = new ImpresoraCinta("cajaCinta");
const cajaCinta = document.getElementById("cajaCinta") as HTMLDivElement;

const inputEntrada = document.querySelector(".textEntrada") as HTMLInputElement | null;
const btnContinuar = document.querySelector(".btnContinuar") as HTMLButtonElement | null;

let maquina: MaquinaParseada | null = null;
try {
  if (textoGuardado) maquina = parsearMaquinaCompleta(textoGuardado);
} catch (e) {
  alert((e as Error).message);
}


function resaltarEstado(estado: string | null): void {
  cajaJflap?.querySelectorAll("circle[data-estado]").forEach((c) => {
    c.classList.toggle("estado-activo", c.getAttribute("data-estado") === estado);
  });
}

function mostrarMensaje(texto: string, ok = true): void {
  const p = document.createElement("p");
  p.textContent = texto;
  p.classList.add("mensaje-cinta", ok ? "mensaje-ok" : "mensaje-error");
  cajaCinta.appendChild(p);
}

function mostrarResultado(aceptada: boolean): void {
  mostrarMensaje(aceptada ? "Cadena ACEPTADA" : "Cadena RECHAZADA", aceptada);
}

function pintarConfiguracion(m: MaquinaParseada, cfg: Configuracion): void {
  impresoraCinta.imprimir({
    celdas: cfg.celdas,
    posicionCabezal: cfg.cabezal,
    estadoActual: cfg.estado,
    simboloBlanco: m.simboloBlanco,
  });
  resaltarEstado(cfg.estado);
}

//paso a paso
let configPaso: Configuracion | null = null;
let entradaPaso = "";

function continuarPasoAPaso(m: MaquinaParseada, entrada: string): void {
  if (!configPaso || entrada !== entradaPaso) {
    configPaso = crearConfiguracion(m, entrada);
    entradaPaso = entrada;
    pintarConfiguracion(m, configPaso);
    return;
  }

  darPaso(m, configPaso);
  pintarConfiguracion(m, configPaso);

  const parada = paradaDe(m, configPaso);
  if (parada) {
    mostrarResultado(parada === "final");
    configPaso = null;
  }
}

btnContinuar?.addEventListener("click", () => {
  if (!maquina) {
    alert("No hay una máquina cargada.");
    return;
  }

  const entrada = (inputEntrada?.value ?? "").trim();

  try {
    if (modoActual === "paso") {
      continuarPasoAPaso(maquina, entrada);
      return;
    }

    configPaso = null;
    const r = ejecutarRapido(maquina, entrada);

    impresoraCinta.imprimir({
      celdas: r.celdas,
      posicionCabezal: r.posicionCabezal,
      estadoActual: r.estadoFinal,
      simboloBlanco: maquina.simboloBlanco,
    });
    resaltarEstado(r.estadoFinal);

    if (r.motivo === "limite") {
      mostrarMensaje("La máquina no se detuvo (posible ciclo infinito).", false);
    } else {
      mostrarResultado(r.aceptada);
    }
  } catch (e) {
    configPaso = null;
    alert((e as Error).message);
  }
});