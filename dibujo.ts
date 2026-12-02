type ModoEjecucion = "paso" | "rapida";

const btnPaso = document.getElementById("btnPasoAPaso") as HTMLButtonElement | null;
const btnRapida = document.getElementById("btnEjecucionRapida") as HTMLButtonElement | null;

let modoActual: ModoEjecucion = "paso";

function seleccionarModo(nuevoModo: ModoEjecucion): void {
  if (!btnPaso || !btnRapida){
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
  if (modoActual === "paso"){
     return; 
  }
  seleccionarModo("paso");
});

btnRapida?.addEventListener("click", () => {
  if (modoActual === "rapida"){
     return; 
  }
  seleccionarModo("rapida");
});