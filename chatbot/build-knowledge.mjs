// Assemble les textes de chatbot/sources/*.txt en un module TypeScript pour le serveur.
// À relancer après chaque modification d'un texte :  node chatbot/build-knowledge.mjs
// (Un module plutôt qu'une lecture de fichiers au démarrage : Vercel n'emporte pas toujours
// les fichiers lus à l'exécution dans la fonction serveur.)
// Les fichiers dont le nom commence par « _ » (aperçus) sont ignorés.
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, "sources");
const files = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".txt") && !f.startsWith("_"))
  .sort();
const text = files
  .map((f) => fs.readFileSync(path.join(dir, f), "utf-8").replace(/\r\n/g, "\n").trim())
  .join("\n\n---\n\n");
const out = path.join(here, "..", "server", "chatbot", "knowledge.generated.ts");
fs.writeFileSync(
  out,
  "// Fichier généré par chatbot/build-knowledge.mjs à partir de chatbot/sources/*.txt : ne pas modifier à la main.\n" +
    `export const STATIC_KNOWLEDGE = ${JSON.stringify(text)};\n`,
);
console.log(`${files.length} textes, ${text.length} caractères -> ${path.relative(process.cwd(), out)}`);
