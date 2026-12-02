const input = document.getElementById("slctTxt") as HTMLInputElement | null;
const boton = document.getElementById("btnContinuar") as HTMLButtonElement | null;

boton?.addEventListener("click", () => {
  const valor = input?.value ?? "";
  sessionStorage.setItem("txt", valor);
  window.location.href = "dibujo.html";
});