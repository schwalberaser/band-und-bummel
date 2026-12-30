// public/qr-sticker.js
// Kleine Drucksteuerung für die QR-Aufkleber-Vorlage (externe Datei wegen CSP).

const printButton = document.getElementById("btn-print-stickers");
if (printButton) {
  printButton.addEventListener("click", () => window.print());
}
