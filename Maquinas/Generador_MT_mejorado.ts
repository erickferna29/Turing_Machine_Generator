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
    "font-size": 11,
    "font-family": "sans-serif",
    "font-weight": 600,
    fill: "#111111",
    // El contorno blanco funciona como fondo y mantiene legible la etiqueta.
    stroke: "#ffffff",
    "stroke-width": 5,
    "stroke-linejoin": "round",
    "paint-order": "stroke",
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

// Distribución en una cuadrícula amplia: garantiza separación entre estados.
// El lienzo aumenta con la cantidad de estados en lugar de comprimirlos.
function calcularPosiciones(estados: string[], ancho: number, alto: number): Map<string, Punto> {
  const posiciones = new Map<string, Punto>();
  if (estados.length === 0) return posiciones;

  const columnas = Math.min(5, Math.max(2, Math.ceil(Math.sqrt(estados.length))));
  const filas = Math.ceil(estados.length / columnas);
  const separacionX = 230;
  const separacionY = 190;
  const margenX = 105;
  const margenY = 115;
  const anchoNecesario = margenX * 2 + Math.max(0, columnas - 1) * separacionX;
  const altoNecesario = margenY * 2 + Math.max(0, filas - 1) * separacionY;
  const anchoFinal = Math.max(ancho, anchoNecesario);
  const altoFinal = Math.max(alto, altoNecesario);
  const inicioX = Math.max(margenX, (anchoFinal - (columnas - 1) * separacionX) / 2);
  const inicioY = Math.max(margenY, (altoFinal - (filas - 1) * separacionY) / 2);

  estados.forEach((estado, indice) => {
    const fila = Math.floor(indice / columnas);
    const col = indice % columnas;
    posiciones.set(estado, {
      x: inicioX + col * separacionX,
      y: inicioY + fila * separacionY,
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
  if (!puntoInicial) return;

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

  const estados = Array.from(posiciones.keys());
  const indiceEstado = new Map(estados.map((estado, i) => [estado, i]));
  const altoLinea = 13;

  for (const [clave, lista] of agrupadas.entries()) {
    const [origen, destino] = clave.split("__");
    const p1 = posiciones.get(origen);
    const p2 = posiciones.get(destino);
    if (!p1 || !p2) continue;
    const etiquetas = lista.map(t => `${t.leer};${t.escribir},${t.mover}`);

    if (origen === destino) {
      const x1 = p1.x - 10;
      const x2 = p1.x + 10;
      const y = p1.y - radioEstado;
      const ruta = `M ${x1} ${y} C ${p1.x - 48} ${p1.y - 88}, ${p1.x + 48} ${p1.y - 88}, ${x2} ${y}`;
      svg.appendChild(crearElementoSvg("path", {
        d: ruta, fill: "none", stroke: "#333333", "stroke-width": 1.6,
        "marker-end": "url(#flecha)"
      }));
      agregarTextoMultilinea(svg, etiquetas, p1.x, p1.y - 91 - (etiquetas.length - 1) * altoLinea, altoLinea);
      continue;
    }

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const distancia = Math.hypot(dx, dy) || 1;
    const ux = dx / distancia;
    const uy = dy / distancia;
    const nx = -uy;
    const ny = ux;
    const inicioX = p1.x + ux * radioEstado;
    const inicioY = p1.y + uy * radioEstado;
    const finX = p2.x - ux * (radioEstado + 5);
    const finY = p2.y - uy * (radioEstado + 5);

    // Curvatura determinista: las aristas de regreso usan el lado contrario.
    const iOrigen = indiceEstado.get(origen) ?? 0;
    const iDestino = indiceEstado.get(destino) ?? 0;
    const sentido = iOrigen < iDestino ? 1 : -1;
    const curvatura = sentido * (24 + ((iOrigen + iDestino) % 3) * 13);
    const medioX = (inicioX + finX) / 2 + nx * curvatura;
    const medioY = (inicioY + finY) / 2 + ny * curvatura;
    const ruta = `M ${inicioX} ${inicioY} Q ${medioX} ${medioY} ${finX} ${finY}`;

    svg.appendChild(crearElementoSvg("path", {
      d: ruta, fill: "none", stroke: "#333333", "stroke-width": 1.6,
      "marker-end": "url(#flecha)"
    }));

    // Punto medio real de la curva cuadrática, desplazado para separar el texto.
    const etiquetaX = 0.25 * inicioX + 0.5 * medioX + 0.25 * finX + nx * 13;
    const etiquetaY = 0.25 * inicioY + 0.5 * medioY + 0.25 * finY + ny * 13;
    agregarTextoMultilinea(
      svg,
      etiquetas,
      etiquetaX,
      etiquetaY - ((etiquetas.length - 1) * altoLinea) / 2,
      altoLinea
    );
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
  if (!cajaJflap) return;

  const especificacion = parsearTextoMaquina(textoCrudo);
  cajaJflap.innerHTML = "";
  cajaJflap.style.overflow = "auto";

  const anchoBase = Math.max(cajaJflap.clientWidth || 860, 680);
  const altoBase = Math.max(cajaJflap.clientHeight || 520, 460);
  const radioEstado = 23;
  const posiciones = calcularPosiciones(especificacion.estados, anchoBase, altoBase);

  const maxX = Math.max(...Array.from(posiciones.values()).map(p => p.x), anchoBase - 40);
  const maxY = Math.max(...Array.from(posiciones.values()).map(p => p.y), altoBase - 40);
  const ancho = Math.max(anchoBase, maxX + 125);
  const alto = Math.max(altoBase, maxY + 125);

  const svg = crearElementoSvg("svg", {
    viewBox: `0 0 ${ancho} ${alto}`,
    width: ancho,
    height: alto,
    role: "img",
    "aria-label": "Diagrama de máquina de Turing",
  });
  svg.style.display = "block";
  svg.style.maxWidth = "none";

  svg.appendChild(crearMarcadorFlecha());
  dibujarFlechaInicial(svg, posiciones, especificacion.estadoInicial, radioEstado);
  dibujarTransiciones(svg, especificacion.transiciones, posiciones, radioEstado);
  dibujarEstados(svg, especificacion.estados, especificacion.estadosFinales, posiciones, radioEstado);
  cajaJflap.appendChild(svg);
}

const textoGuardado = sessionStorage.getItem("txt");
if (textoGuardado) {
  dibujarMaquina(textoGuardado);
}