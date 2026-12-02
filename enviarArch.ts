const input = document.getElementById("slctTxt") as HTMLInputElement | null;
const boton = document.getElementById("btnContinuar") as HTMLButtonElement | null;

boton?.addEventListener("click", async () => {
  const archivo = input?.files?.[0];
  if (!archivo) return;

  const contenidoTxt = await archivo.text();
  sessionStorage.setItem("txt", contenidoTxt);
  window.location.href = "dibujo.html";
});