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
  altoLinea = 13,
  alineacion: "start" | "middle" | "end" = "middle"
): void {
  const texto = crearElementoSvg("text", {
    x,
    y: yInicial,
    "text-anchor": alineacion,
    "font-size": 11,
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

function calcularPosiciones(estados: string[], ancho: number, alto: number): Map<string, Punto> {
  const posiciones = new Map<string, Punto>();
  const centroX = ancho / 2;
  const centroY = alto / 4;
  const radioDistribucion = Math.max(85, Math.min(ancho, alto) * 0.32);
  const total = Math.max(estados.length, 1);

  estados.forEach((estado, indice) => {
    const angulo = (2 * Math.PI * indice) / total - Math.PI;
    posiciones.set(estado, {
      x: centroX + radioDistribucion * Math.cos(angulo),
      y: centroY + radioDistribucion * Math.sin(angulo),
    });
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

  const altoLinea = 13;

  for (const [clave, lista] of agrupadas.entries()) {
    const [origen, destino] = clave.split("__");
    const p1 = posiciones.get(origen);
    const p2 = posiciones.get(destino);
    if (!p1 || !p2) continue;

    const lineasEtiqueta = lista.map((t) => `${t.leer};${t.escribir},${t.mover}`);

    if (origen === destino) {
      // Bucle sobre el mismo estado
      const xLoop1 = p1.x - 12;
      const yLoop1 = p1.y - radioEstado;
      const xLoop2 = p1.x + 12;
      const yLoop2 = p1.y - radioEstado;
      const rutaBucle = `M ${xLoop1} ${yLoop1} C ${p1.x - 36} ${p1.y - 72}, ${p1.x + 36} ${p1.y - 72}, ${xLoop2} ${yLoop2}`;

      svg.appendChild(
        crearElementoSvg("path", {
          d: rutaBucle,
          fill: "none",
          stroke: "#333333",
          "stroke-width": 1.6,
          "marker-end": "url(#flecha)",
        })
      );

      const yTextoBucle = p1.y - 76 - (lineasEtiqueta.length - 1) * altoLinea;
      agregarTextoMultilinea(svg, lineasEtiqueta, p1.x, yTextoBucle, altoLinea, "middle");
    } else {
      // Línea recta entre dos estados distintos
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const distancia = Math.hypot(dx, dy) || 1;
      const ux = dx / distancia;
      const uy = dy / distancia;

      const xInicio = p1.x + ux * radioEstado;
      const yInicio = p1.y + uy * radioEstado;
      const xFin = p2.x - ux * (radioEstado + 4);
      const yFin = p2.y - uy * (radioEstado + 4);

      svg.appendChild(
        crearElementoSvg("line", {
          x1: xInicio,
          y1: yInicio,
          x2: xFin,
          y2: yFin,
          stroke: "#333333",
          "stroke-width": 1.6,
          "marker-end": "url(#flecha)",
        })
      );

      const xMedio = (xInicio + xFin) / 2;
      const yMedio = (yInicio + yFin) / 2;
      const esVertical = Math.abs(dx) < 15;

      const xTexto = esVertical ? xMedio - 14 : xMedio - uy * 14;
      const yTexto = esVertical
        ? yMedio - ((lineasEtiqueta.length - 1) * altoLinea) / 2
        : yMedio + ux * 14 - 4 - ((lineasEtiqueta.length - 1) * altoLinea) / 2;

      agregarTextoMultilinea(
        svg,
        lineasEtiqueta,
        xTexto,
        yTexto,
        altoLinea,
        esVertical ? "end" : "middle"
      );
    }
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
        fill: "#fff9db",
        stroke: "#222222",
        "stroke-width": 2,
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
      "font-size": 12,
      "font-weight": "bold",
      "font-family": "sans-serif",
      fill: "#111111",
    });
    etiquetaEstado.textContent = estado;
    svg.appendChild(etiquetaEstado);
  }
}

function dibujarMaquina(textoCrudo: string): void {
  if (!cajaJflap) {
    return;
  }

  const especificacion = parsearTextoMaquina(textoCrudo);
  cajaJflap.innerHTML = "";

  const ancho = Math.max(cajaJflap.clientWidth || 760, 500);
  const alto = Math.max(cajaJflap.clientHeight || 340, 260);
  const radioEstado = 24;

  const svg = crearElementoSvg("svg", {
    viewBox: `0 0 ${ancho} ${alto}`,
    width: "100%",
    height: "100%",
  });

  svg.appendChild(crearMarcadorFlecha());

  const posiciones = calcularPosiciones(especificacion.estados, ancho, alto);
  dibujarFlechaInicial(svg, posiciones, especificacion.estadoInicial, radioEstado);
  dibujarTransiciones(svg, especificacion.transiciones, posiciones, radioEstado);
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