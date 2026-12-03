export class ImpresoraCinta {
    contenedor;
    constructor(idContenedor) {
        const elemento = document.getElementById(idContenedor);
        if (!elemento) {
            throw new Error(`No se encontro el contenedor con id "${idContenedor}".`);
        }
        this.contenedor = elemento;
    }
    imprimir(datos) {
        const blanco = datos.simboloBlanco ?? "%";
        const celdasVisibles = datos.celdas.length > 0 ? datos.celdas : [blanco];
        const indice = Math.max(0, Math.min(datos.posicionCabezal, celdasVisibles.length - 1));
        this.contenedor.innerHTML = "";
        const envoltorio = document.createElement("div");
        envoltorio.style.display = "flex";
        envoltorio.style.justifyContent = "center";
        envoltorio.style.alignItems = "flex-start";
        envoltorio.style.gap = "6px";
        envoltorio.style.padding = "8px 12px";
        envoltorio.style.overflowX = "auto";
        envoltorio.style.width = "100%";
        envoltorio.style.boxSizing = "border-box";
        envoltorio.style.fontFamily = "monospace";
        celdasVisibles.forEach((simbolo, i) => {
            const columna = document.createElement("div");
            columna.style.display = "flex";
            columna.style.flexDirection = "column";
            columna.style.alignItems = "center";
            columna.style.minWidth = "44px";
            const indicador = document.createElement("div");
            indicador.style.height = "28px";
            indicador.style.display = "flex";
            indicador.style.flexDirection = "column";
            indicador.style.alignItems = "center";
            indicador.style.justifyContent = "flex-end";
            indicador.style.fontSize = "11px";
            indicador.style.fontWeight = "bold";
            indicador.style.color = "#15803d";
            if (i === indice) {
                if (datos.estadoActual) {
                    const textoEstado = document.createElement("span");
                    textoEstado.textContent = datos.estadoActual;
                    indicador.appendChild(textoEstado);
                }
                const flecha = document.createElement("span");
                flecha.textContent = "▼";
                indicador.appendChild(flecha);
            }
            const celda = document.createElement("div");
            celda.textContent = simbolo;
            celda.style.width = "44px";
            celda.style.height = "44px";
            celda.style.display = "flex";
            celda.style.alignItems = "center";
            celda.style.justifyContent = "center";
            celda.style.fontSize = "18px";
            celda.style.fontWeight = "bold";
            celda.style.borderRadius = "4px";
            celda.style.backgroundColor = i === indice ? "#bbf7d0" : "#ffffff";
            celda.style.border =
                i === indice ? "2px solid #15803d" : "1.5px solid #222222";
            celda.style.color = "#111111";
            columna.appendChild(indicador);
            columna.appendChild(celda);
            envoltorio.appendChild(columna);
        });
        this.contenedor.appendChild(envoltorio);
    }
}
