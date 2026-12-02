"use strict";
const btnPaso = document.getElementById("btnPasoAPaso");
const btnRapida = document.getElementById("btnEjecucionRapida");
let modoActual = "paso";
function seleccionarModo(nuevoModo) {
    if (!btnPaso || !btnRapida) {
        return;
    }
    modoActual = nuevoModo;
    if (modoActual === "paso") {
        btnPaso.style.backgroundColor = "#cccccc";
        btnRapida.style.backgroundColor = "";
    }
    else {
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
