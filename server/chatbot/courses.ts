// Formations publiées, lues dans Firestore (collection « courses », la même que le catalogue du site),
// puis mises en texte pour la base de connaissances de l'assistant.
// Le texte est construit toujours dans le même ordre : tant que les formations ne changent pas,
// il reste identique octet pour octet, ce qui permet la mise en cache côté Claude.
import fs from "fs";
import path from "path";
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const CACHE_MS = 10 * 60 * 1000;
let cache: { text: string; at: number } | null = null;

function getDb() {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  const name = "chatbot-app";
  const app: FirebaseApp = getApps().some((a) => a.name === name) ? getApp(name) : initializeApp(config, name);
  return getFirestore(app, config.firestoreDatabaseId);
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const list = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function courseToText(c: Record<string, any>): string {
  const lines: string[] = [];
  lines.push(`### ${str(c.title)}`);
  if (str(c.slogan)) lines.push(str(c.slogan));
  const facts = [
    str(c.category) && `Catégorie : ${str(c.category)}`,
    str(c.level) && `Niveau : ${str(c.level)}`,
    str(c.duration) && `Durée : ${str(c.duration)}`,
    num(c.modulesCount) !== null && `${c.modulesCount} modules`,
    num(c.lessonsCount) !== null && `${c.lessonsCount} leçons`,
  ].filter(Boolean);
  if (facts.length) lines.push(facts.join(" · "));
  // Même règle que le catalogue (FormationsCatalogPage, calcul du prix) : une promotion n'existe que si
  // originalPrice > price, et elle s'arrête à promoDeadline ; ensuite le prix redevient originalPrice.
  const price = num(c.price);
  const orig = num(c.originalPrice);
  const hasPromoSetting = price !== null && orig !== null && orig > 0 && orig > price;
  const deadline = str(c.promoDeadline);
  const promoActive = hasPromoSetting && (!deadline || new Date(deadline).getTime() > Date.now());
  if (price !== null) {
    if (promoActive) {
      let p = `Prix affiché sur le site : ${price} € au lieu de ${orig} €`;
      if (str(c.promoLabel)) p += ` (${str(c.promoLabel).toLowerCase()})`;
      if (deadline) p += `, jusqu'au ${deadline.slice(0, 10)}`;
      lines.push(p + ".");
    } else {
      lines.push(`Prix affiché sur le site : ${hasPromoSetting ? orig : price} €.`);
    }
  }
  const instPrice = num(promoActive && num(c.installmentsPromoPrice) ? c.installmentsPromoPrice : c.installmentsPrice);
  if (c.installmentsEnabled && num(c.installmentsCount) && instPrice) {
    lines.push(`Paiement possible en ${c.installmentsCount} fois de ${instPrice} €.`);
  }
  if (str(c.description)) lines.push(`Description : ${str(c.description)}`);
  const outcomes = list(c.outcomes);
  if (outcomes.length) lines.push("Ce que vous saurez faire :\n" + outcomes.map((o) => `- ${o}`).join("\n"));
  const audience = list(c.audience);
  if (audience.length) lines.push("Pour qui :\n" + audience.map((o) => `- ${o}`).join("\n"));
  const includes = list(c.includes);
  if (includes.length) lines.push("Inclus :\n" + includes.map((o) => `- ${o}`).join("\n"));
  const modules = Array.isArray(c.modules) ? c.modules : [];
  if (modules.length) {
    lines.push(
      "Programme :\n" +
        modules
          .map((m: any) => `- ${str(m?.title)}${str(m?.duration) ? ` (${str(m.duration)})` : ""}${list(m?.lessons).length ? " : " + list(m.lessons).join(" ; ") : ""}`)
          .join("\n"),
    );
  }
  const faq = Array.isArray(c.faq) ? c.faq : [];
  const faqLines = faq.filter((f: any) => str(f?.q) && str(f?.r)).map((f: any) => `- ${str(f.q)} ${str(f.r)}`);
  if (faqLines.length) lines.push("Questions fréquentes :\n" + faqLines.join("\n"));
  return lines.join("\n");
}

/** Texte des formations publiées, ou une phrase d'indisponibilité si Firestore ne répond pas. */
export async function getCoursesKnowledge(): Promise<string> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.text;
  try {
    const snap = await getDocs(collection(getDb(), "courses"));
    const courses = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Record<string, any>)
      .filter((c) => c.published === true)
      .sort((a, b) => (num(a.order) ?? 999) - (num(b.order) ?? 999) || String(a.id).localeCompare(String(b.id)));
    const text =
      "# Formations des Créateurs 3D (catalogue du site : lescreateurs3d.com/#formations-catalog)\n\n" +
      (courses.length ? courses.map(courseToText).join("\n\n") : "Aucune formation n'est publiée en ce moment.");
    cache = { text, at: Date.now() };
    return text;
  } catch (err) {
    console.error("[Chatbot] Formations illisibles dans Firestore :", err);
    if (cache) return cache.text;
    return "# Formations des Créateurs 3D\n\nLa liste des formations n'a pas pu être chargée. Renvoyer le visiteur vers le catalogue : lescreateurs3d.com/#formations-catalog.";
  }
}
