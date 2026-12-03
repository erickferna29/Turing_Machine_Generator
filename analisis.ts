export type Direccion = "L" | "R" | "S";

export interface Transicion {
  origen: string;
  leer: string;
  destino: string;
  escribir: string;
  mover: Direccion;
}

export interface MaquinaParseada {
  titulo?: string;
  estados: string[];
  alfabetoEntrada: string[];
  alfabetoCinta: string[];
  estadoInicial: string;
  simboloBlanco: string;
  estadosFinales: string[];
  transiciones: Transicion[];
  advertencias: string[];
}

function extraerConjunto(linea: string): string[] {
  const coincidencia = linea.match(/\{([^}]*)\}/);
  if (!coincidencia) return [];

  return coincidencia[1]
    .split(",")
    .map((elemento) => elemento.trim())
    .filter((elemento) => elemento.length > 0);
}

function normalizarDireccion(rawDir: string): Direccion {
  const dir = rawDir.trim().toUpperCase();

  if (dir === "L" || dir === "I" || dir === "IZQUIERDA" || dir === "LEFT") {
    return "L";
  }
  if (dir === "R" || dir === "D" || dir === "DERECHA" || dir === "RIGHT") {
    return "R";
  }
  if (
    dir === "S" ||
    dir === "N" ||
    dir === "STAY" ||
    dir === "QUIETO" ||
    dir === "STOP"
  ) {
    return "S";
  }

  throw new Error(
    `Dirección invalida "${rawDir}". Usa L (izquierda), R (derecha) o S (quieto).`
  );
}

function extraerTitulo(contenido: string): string | undefined {
  const bloqueHash = contenido.match(/###\s*([^#]+?)\s*###/);
  if (bloqueHash?.[1]) {
    return bloqueHash[1].trim();
  }

  const lineas = contenido.split(/\r?\n/).map((l) => l.trim());
  for (const linea of lineas) {
    const matchFormal = linea.match(/^formalizacion\s*:?\s*(.+)$/i);
    if (matchFormal?.[1]) {
      return matchFormal[1].trim();
    }
  }

  return undefined;
}

function parsearLineaTransicion(
  fragmento: string,
  clavesVistas: Set<string>,
  transiciones: Transicion[]
): boolean {
  const limpio = fragmento.trim();
  if (!limpio) return false;

  const coincidencia = limpio.match(
    /^(?:δ|delta)\s*\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)\s*(?:=|->|→|=>)\s*\(\s*([^,]+?)\s*,\s*([^,]+?)\s*,\s*([^)]+?)\s*\)$/i
  );

  if (!coincidencia) {
    return false;
  }

  const origen = coincidencia[1].trim();
  const leer = coincidencia[2].trim();
  const destino = coincidencia[3].trim();
  const escribir = coincidencia[4].trim();
  const mover = normalizarDireccion(coincidencia[5]);

  const clave = `${origen}::${leer}`;
  if (clavesVistas.has(clave)) {
    throw new Error(
      `La maquina no es determinista: existe mas de una transicion para (${origen}, ${leer}).`
    );
  }
  clavesVistas.add(clave);

  transiciones.push({
    origen,
    leer,
    destino,
    escribir,
    mover,
  });

  return true;
}

export function parsearTextoMaquina(textoCrudo: string): MaquinaParseada {
  const titulo = extraerTitulo(textoCrudo);

  const lineas = textoCrudo
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => {
      if (!l) return false;
      if (l.startsWith("###") || l.startsWith("//")) return false;
      if (/^formalizacion\s*:?$/i.test(l)) return false;
      return true;
    });

  let estadosDeclarados: string[] = [];
  let alfabetoEntrada: string[] = [];
  let alfabetoCinta: string[] = [];
  let estadoInicial = "";
  let simboloBlanco = "";
  let estadosFinales: string[] = [];
  const transiciones: Transicion[] = [];
  const advertencias: string[] = [];
  const clavesVistas = new Set<string>();

  for (const linea of lineas) {
    // Si tiene # es un comentario, se ignora
    if (/^#\s+/.test(linea)) {
      continue;
    }

    if (/^Q\s*=/i.test(linea)) {
      estadosDeclarados = extraerConjunto(linea);
    } else if (/^(?:Σ|Sigma)\s*=/i.test(linea)) {
      alfabetoEntrada = extraerConjunto(linea);
    } else if (/^(?:T|Γ|Gamma)\s*=/i.test(linea)) {
      alfabetoCinta = extraerConjunto(linea);
    } else if (/^q0\s*=/i.test(linea)) {
      estadoInicial = linea.slice(linea.indexOf("=") + 1).trim();
    } else if (/^B\s*=/i.test(linea)) {
      simboloBlanco = linea.slice(linea.indexOf("=") + 1).trim();
    } else if (/^F\s*=/i.test(linea)) {
      estadosFinales = extraerConjunto(linea);
    } else if (/^(?:δ|delta)/i.test(linea)) {
      const partes = linea.split(";");
      for (const parte of partes) {
        const ok = parsearLineaTransicion(parte, clavesVistas, transiciones);
        if (!ok && parte.trim().length > 0) {
          throw new Error(`Formato de transición inválido: "${parte.trim()}"`);
        }
      }
    }
  }

  if (!simboloBlanco) {
    const candidatosBlanco = ["%", "⊔", "␣", "B", "_"];
    const encontrado = candidatosBlanco.find((s) => alfabetoCinta.includes(s));
    simboloBlanco = encontrado ?? "%";
    advertencias.push(
      `No se declaro "B=" explicitamente; se usara "${simboloBlanco}" como simbolo blanco.`
    );
  }

  if (!estadoInicial && estadosDeclarados.length > 0) {
    estadoInicial = estadosDeclarados[0];
    advertencias.push(
      `No se declaro "q0=" explicitamente; se usara "${estadoInicial}" como estado inicial.`
    );
  }

  if (!estadoInicial) {
    throw new Error("No se pudo determinar el estado inicial (q0).");
  }

  const conjuntoEstados = new Set<string>(estadosDeclarados);
  conjuntoEstados.add(estadoInicial);

  for (const f of estadosFinales) {
    if (!conjuntoEstados.has(f)) {
      advertencias.push(
        `El estado final "${f}" no figuraba en Q; se agreg0 automaticamente.`
      );
      conjuntoEstados.add(f);
    }
  }

  for (const t of transiciones) {
    if (!conjuntoEstados.has(t.origen)) {
      advertencias.push(
        `El estado "${t.origen}" en una transicion no figuraba en Q; se agrego.`
      );
      conjuntoEstados.add(t.origen);
    }
    if (!conjuntoEstados.has(t.destino)) {
      advertencias.push(
        `El estado "${t.destino}" en una transicion no figuraba en Q; se agrego.`
      );
      conjuntoEstados.add(t.destino);
    }
  }

  const estados = Array.from(conjuntoEstados);
  if (estados.length === 0) {
    throw new Error("La maquina no tiene estados definidos (Q).");
  }

  const conjuntoCinta = new Set<string>(alfabetoCinta);
  for (const s of alfabetoEntrada) {
    conjuntoCinta.add(s);
  }
  conjuntoCinta.add(simboloBlanco);

  for (const t of transiciones) {
    if (alfabetoCinta.length > 0 && !alfabetoCinta.includes(t.leer)) {
      advertencias.push(
        `Símbolo leído "${t.leer}" no listado en T/Γ; se añadio al alfabeto de cinta.`
      );
    }
    if (alfabetoCinta.length > 0 && !alfabetoCinta.includes(t.escribir)) {
      advertencias.push(
        `Símbolo escrito "${t.escribir}" no listado en T/Γ; se añadio al alfabeto de cinta.`
      );
    }
    conjuntoCinta.add(t.leer);
    conjuntoCinta.add(t.escribir);
  }

  return {
    titulo,
    estados,
    alfabetoEntrada,
    alfabetoCinta: Array.from(conjuntoCinta),
    estadoInicial,
    simboloBlanco,
    estadosFinales,
    transiciones,
    advertencias,
  };
}