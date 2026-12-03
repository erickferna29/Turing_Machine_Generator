const cacheTablas = new WeakMap();
function tablaDe(m) {
    let tabla = cacheTablas.get(m);
    if (!tabla) {
        tabla = new Map(m.transiciones.map((t) => [`${t.origen}::${t.leer}`, t]));
        cacheTablas.set(m, tabla);
    }
    return tabla;
}
export function validarEntrada(m, entrada) {
    if (m.alfabetoEntrada.length === 0)
        return;
    for (const c of entrada) {
        if (!m.alfabetoEntrada.includes(c)) {
            throw new Error(`El símbolo "${c}" no pertenece al alfabeto de entrada Σ.`);
        }
    }
}
export function crearConfiguracion(m, entrada) {
    validarEntrada(m, entrada);
    return { celdas: [...entrada, m.simboloBlanco], cabezal: 0, estado: m.estadoInicial, pasos: 0 };
}
export function paradaDe(m, cfg) {
    if (m.estadosFinales.includes(cfg.estado))
        return "final";
    if (!tablaDe(m).has(`${cfg.estado}::${cfg.celdas[cfg.cabezal]}`))
        return "sin-transicion";
    return null;
}
export function darPaso(m, cfg) {
    if (paradaDe(m, cfg))
        return null;
    const t = tablaDe(m).get(`${cfg.estado}::${cfg.celdas[cfg.cabezal]}`);
    cfg.celdas[cfg.cabezal] = t.escribir;
    cfg.estado = t.destino;
    cfg.pasos++;
    if (t.mover === "R") {
        cfg.cabezal++;
        if (cfg.cabezal === cfg.celdas.length)
            cfg.celdas.push(m.simboloBlanco);
    }
    else if (t.mover === "L") {
        if (cfg.cabezal === 0)
            cfg.celdas.unshift(m.simboloBlanco);
        else
            cfg.cabezal--;
    }
    return t;
}
export function ejecutarRapido(m, entrada, limitePasos = 10000) {
    const cfg = crearConfiguracion(m, entrada);
    let motivo;
    while (true) {
        const parada = paradaDe(m, cfg);
        if (parada) {
            motivo = parada;
            break;
        }
        if (cfg.pasos >= limitePasos) {
            motivo = "limite";
            break;
        }
        darPaso(m, cfg);
    }
    const blanco = m.simboloBlanco;
    const cinta = cfg.celdas;
    let cabezal = cfg.cabezal;
    while (cinta.length > 1 && cabezal > 1 && cinta[0] === blanco && cinta[1] === blanco) {
        cinta.shift();
        cabezal--;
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
