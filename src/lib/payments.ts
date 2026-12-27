// Paiement des extensions SketchUp IzyStudio : Stripe Managed Payments (Stripe est le revendeur officiel, « Vendu via Link »).
// Le bouton d'achat ouvre <serveur d'achat>/acheter/<pack> : le serveur crée la page de paiement Stripe du pack,
// puis la clé de licence arrive par e-mail et sur la page de remerciement.
// MISE EN VENTE : passer PAYMENT_OPEN à true une fois le serveur d'achat déployé avec les clés Stripe.
// Fermé le 27/12/2026 : la nouvelle offre (LAUNCH_PRICES) est affichée, tous les boutons d'achat disent « Prochainement ».
export const PAYMENT_OPEN = false;

const BUY_URL = 'https://izystudio-achat-vr4lcvecyq-ew.a.run.app/acheter/';

export type PackKey = 'suite' | 'configurators' | 'modeling' | 'media' | 'control' | 'landscape';

// Prix hors taxes, identiques à ceux des produits Stripe. La TVA du pays de l'acheteur est ajoutée au paiement.
export const PRICES_HT: Record<PackKey, number> = {
  suite: 99,
  configurators: 69,
  modeling: 39,
  media: 39,
  control: 19,
  landscape: 79,
};

// Offre annoncée pour janvier 2027 : prix de lancement HT, puis prix normal HT à partir du 1er février.
export const LAUNCH_END = '31 janvier 2027';
export const LAUNCH_PRICES: Record<'izystudio' | 'izylandscape' | 'izyrender' | 'pack3' | 'complete', { now: number; then?: number }> = {
  izystudio: { now: 99, then: 149 },
  izylandscape: { now: 79 },
  izyrender: { now: 129, then: 179 },
  pack3: { now: 199, then: 299 },
  complete: { now: 238, then: 318 },
};

// Packs présentés sur la page mais pas encore vendus (produit Stripe et serveur d'achat à créer) : leur bouton annonce
// l'ouverture au lieu de mener à /acheter/<pack>. Retirer le pack de cette liste quand le serveur d'achat le vend.
export const COMING_SOON: PackKey[] = ['landscape'];

export const PAYMENT_AVAILABLE: boolean = PAYMENT_OPEN;

export function buyUrl(key: PackKey): string {
  return BUY_URL + key;
}

export function formatPrice(amount: number, currency = 'EUR'): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
