"use strict";
const input = document.getElementById("slctTxt");
const boton = document.getElementById("btnContinuar");
boton?.addEventListener("click", () => {
    const valor = input?.value ?? "";
    sessionStorage.setItem("txt", valor);
    window.location.href = "dibujo.html";
});
