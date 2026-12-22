// La copia de geo-nucleo no se edita a mano: debe ser idéntica a la versión declarada aquí.
const { createHash } = require("node:crypto"), { readFileSync } = require("node:fs"), { join } = require("node:path");
const VERSION = "0.2.0", HUELLA = "2153559c20354b2c8c0e94d3f199d6f55e9c6e741f7e3c906968eb46a0f6bee3";
const ruta = join(__dirname, "../vendor/nucleo/nucleo.js");
const huella = createHash("sha256").update(readFileSync(ruta, "utf8").replace(/\r\n/g, "\n")).digest("hex");
if (require(ruta).VERSION !== VERSION || huella !== HUELLA) { console.error("vendor/nucleo/nucleo.js no es geo-nucleo " + VERSION); process.exit(1); }
console.log("geo-nucleo " + VERSION + " OK");
