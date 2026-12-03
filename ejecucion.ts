import type { MaquinaParseada, Transicion } from "./analisis.js";

export interface Configuracion {
  celdas: string[];
  cabezal: number;
  estado: string;
  pasos: number;
}

export interface ResultadoEjecucion {
  celdas: string[];
  posicionCabezal: number;
  estadoFinal: string;
  aceptada: boolean;
  pasos: number;
  motivo: "final" | "sin-transicion" | "limite";
}

const cacheTablas = new WeakMap<MaquinaParseada, Map<string, Transicion>>();

function tablaDe(m: MaquinaParseada): Map<string, Transicion> {
  let tabla = cacheTablas.get(m);
  if (!tabla) {
    tabla = new Map(m.transiciones.map((t) => [`${t.origen}::${t.leer}`, t]));
    cacheTablas.set(m, tabla);
  }
  return tabla;
}

export function validarEntrada(m: MaquinaParseada, entrada: string): void {
  if (m.alfabetoEntrada.length === 0) return;
  for (const c of entrada) {
    if (!m.alfabetoEntrada.includes(c)) {
      throw new Error(`El símbolo "${c}" no pertenece al alfabeto de entrada Σ.`);
    }
  }
}

export function crearConfiguracion(m: MaquinaParseada, entrada: string): Configuracion {
  validarEntrada(m, entrada);
  return { celdas: [...entrada, m.simboloBlanco], cabezal: 0, estado: m.estadoInicial, pasos: 0 };
}


export function paradaDe(m: MaquinaParseada, cfg: Configuracion): "final" | "sin-transicion" | null {
  if (m.estadosFinales.includes(cfg.estado)) return "final";
  if (!tablaDe(m).has(`${cfg.estado}::${cfg.celdas[cfg.cabezal]}`)) return "sin-transicion";
  return null;
}


export function darPaso(m: MaquinaParseada, cfg: Configuracion): Transicion | null {
  if (paradaDe(m, cfg)) return null;

  const t = tablaDe(m).get(`${cfg.estado}::${cfg.celdas[cfg.cabezal]}`)!;
  cfg.celdas[cfg.cabezal] = t.escribir;
  cfg.estado = t.destino;
  cfg.pasos++;

  if (t.mover === "R") {
    cfg.cabezal++;
    if (cfg.cabezal === cfg.celdas.length) cfg.celdas.push(m.simboloBlanco);
  } else if (t.mover === "L") {
    if (cfg.cabezal === 0) cfg.celdas.unshift(m.simboloBlanco);
    else cfg.cabezal--;
  }
  return t;
}

export function ejecutarRapido(
  m: MaquinaParseada,
  entrada: string,
  limitePasos = 10000
): ResultadoEjecucion {
  const cfg = crearConfiguracion(m, entrada);
  let motivo: ResultadoEjecucion["motivo"];

  while (true) {
    const parada = paradaDe(m, cfg);
    if (parada) { motivo = parada; break; }
    if (cfg.pasos >= limitePasos) { motivo = "limite"; break; }
    darPaso(m, cfg);
  }

  const blanco = m.simboloBlanco;
  const cinta = cfg.celdas;
  let cabezal = cfg.cabezal;
  while (cinta.length > 1 && cabezal > 1 && cinta[0] === blanco && cinta[1] === blanco) {
    cinta.shift(); cabezal--;
  }
  while (cinta.length > 1 && cabezal < cinta.length - 2 &&
         cinta[cinta.length - 1] === blanco && cinta[cinta.length - 2] === blanco) {
    cinta.pop();
  }

  return {
    celdas: cinta,
    posicionCabezal: cabezal,
    estadoFinal: cfg.estado,
    aceptada: m.estadosFinales.includes(cfg.estado),
    pasos: cfg.pasos,
    motivo,
  };
}