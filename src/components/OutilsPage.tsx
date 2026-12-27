import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Maximize2, Minimize2, Play } from 'lucide-react';
import { buyUrl, formatPrice, LAUNCH_END, LAUNCH_PRICES, PAYMENT_AVAILABLE, COMING_SOON, type PackKey } from '../lib/payments';

interface OutilsPageProps {
  onGoBack: () => void;
}

// Le logo izyrender d'origine est bleu-vert : on le passe en bleu franc (#2f6bff), comme dans l'animation.
const RENDER_BLUE: CSSProperties = { filter: 'hue-rotate(34deg) saturate(1.5)' };

// Prix et offres pas encore en vente : le bouton l'annonce au lieu de mener à un paiement.
const SOON = 'Prochainement';

// Prix normal annoncé en toutes lettres : pas de prix barré.
const launchNote = (then?: number) =>
  then ? `Prix de lancement jusqu'au ${LAUNCH_END}, puis ${formatPrice(then)} HT` : undefined;

type Tool = {
  name: string;
  logo: string;
  logoStyle?: CSSProperties;
  verb: string;
  color: string;
  ink: string;
  pitch: string;
  detail: string;
  note?: string;
  price?: string;
  priceNote?: string;
  cta: { label: string; href?: string };
  /** Produit vendu par le serveur d'achat ; absent = pas encore en vente. */
  buy?: PackKey;
  demo?: { label: string; href: string };
  /** Page de détail sur le site (Nos logiciels / Extensions). */
  more?: string;
};

const DESIGN_TOOLS: Tool[] = [
  {
    name: 'izystudio',
    logo: '/logos/izystudio.webp',
    verb: 'Concevoir',
    color: '#8b22f0',
    ink: '#6d28d9',
    pitch: 'Fenêtres, escaliers, cuisines, dressings en quelques clics.',
    detail: 'Murs, menuiseries, escaliers, meubles, moulures et textures, directement dans SketchUp.',
    price: formatPrice(LAUNCH_PRICES.izystudio.now),
    priceNote: launchNote(LAUNCH_PRICES.izystudio.then),
    cta: { label: 'Voir les détails', href: '/outils/izystudio' },
    buy: 'suite',
  },
  {
    name: 'izylandscape',
    logo: '/logos/izylandscape.webp',
    verb: 'Paysager',
    color: '#16a34a',
    ink: '#15803d',
    pitch: "Jardin, terrasse, plantations : tout l'extérieur.",
    detail: 'Terrains, pentes, murets et végétation, directement autour de votre maison.',
    price: formatPrice(LAUNCH_PRICES.izylandscape.now),
    cta: { label: 'Voir les détails', href: '/outils/izylandscape' },
    buy: 'landscape',
  },
  {
    name: 'izyrender',
    logo: '/logos/izyrender.webp',
    logoStyle: RENDER_BLUE,
    verb: 'Visualiser',
    color: '#2f6bff',
    ink: '#1d4ed8',
    pitch: 'Des images, des vidéos et des présentations PDF.',
    detail: 'Sans réglage. Vos rendus alimentent vos visites 360° et votre maquette 3D, et vos présentations PDF se montent automatiquement.',
    note: "Aussi inclus dans l'abonnement Pro",
    price: formatPrice(LAUNCH_PRICES.izyrender.now),
    priceNote: launchNote(LAUNCH_PRICES.izyrender.then),
    cta: { label: 'Voir les détails', href: '/outils/izyrender' },
    // Pas encore de produit izyrender sur le serveur d'achat.
  },
];

const ONLINE_TOOLS: Tool[] = [
  {
    name: 'izypano',
    logo: '/logos/izypano.webp',
    verb: 'Immerger',
    color: '#00bfc8',
    ink: '#0e7f81',
    pitch: "Votre client visite l'intérieur à 360°.",
    detail: 'De pièce en pièce, sur ordinateur et téléphone. Générée depuis SketchUp.',
    cta: { label: 'Voir izypano', href: 'https://www.izypano.com' },
    more: '/#logiciels-izypano',
    demo: { label: 'Essayer la démo', href: '#demos' },
  },
  {
    name: 'izy3d',
    logo: '/logos/izy3d.webp',
    verb: 'Explorer',
    color: '#ff5a64',
    ink: '#c2413f',
    pitch: 'Il fait tourner la maquette 3D, sans rien installer.',
    detail: 'Annotations sur la 3D et réalité augmentée sur place.',
    cta: { label: 'Voir izy3d', href: 'https://3d.izyshare.com' },
    more: '/#logiciels-izy3d',
    demo: { label: 'Essayer la démo', href: '#demos' },
  },
  {
    name: 'izyproject',
    logo: '/logos/izyproject.webp',
    verb: 'Présenter',
    color: '#e9b521',
    ink: '#8a6d0b',
    pitch: 'Tout le projet sur une seule page.',
    detail: "Rendus, visite, 3D, plans et échanges avec le client, partagés d'un seul lien.",
    cta: { label: 'Voir izyproject', href: 'https://project.izyshare.com/' },
    more: '/#logiciels-izyproject',
  },
];

const FAQ = [
  {
    q: "Je garde mes outils SketchUp si j'arrête l'abonnement ?",
    a: 'Oui. izystudio, izylandscape et izyrender achetés sont à vous pour toujours.',
  },
  {
    q: 'Faut-il un abonnement pour utiliser les outils SketchUp ?',
    a: "Non. Ils s'achètent une fois et fonctionnent sans abonnement.",
  },
  {
    q: 'izyrender est-il obligatoire pour publier une visite ?',
    a: "Non. L'export de base suffit. izyrender rend la visite réaliste ; il est inclus dans le Pro.",
  },
  {
    q: 'Mes clients doivent-ils payer ou installer quelque chose ?',
    a: 'Non. Ils ouvrent un simple lien, sur ordinateur ou téléphone.',
  },
];

const SECTIONS = [
  { id: 'concevoir', label: 'Concevoir', hint: 'SketchUp', color: '#6d28d9' },
  { id: 'presenter', label: 'Présenter', hint: 'en ligne', color: '#0e7f81' },
  { id: 'formules', label: 'Formules', hint: '', color: '#0f172a' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const isExternal = (href: string) => href.startsWith('http');

// Un produit est achetable s'il existe sur le serveur d'achat et n'est pas annoncé « bientôt ».
const isOnSale = (key?: PackKey): key is PackKey => !!key && PAYMENT_AVAILABLE && !COMING_SOON.includes(key);


export default function OutilsPage({ onGoBack }: OutilsPageProps) {
  // Section visible à l'écran, pour surligner le bon onglet de la barre collante.
  const [active, setActive] = useState<SectionId | null>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id as SectionId);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative bg-slate-50">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] max-w-full h-[500px] bg-gradient-to-r from-blue-300 via-violet-200 to-orange-200 opacity-20 blur-[130px] rounded-full pointer-events-none" />

      {/* 1. Titre + animation */}
      <div className="relative max-w-7xl mx-auto px-6 pt-12 md:pt-16">
        <button
          onClick={onGoBack}
          className="group inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-slate-600 hover:text-slate-900 bg-white rounded-full border border-slate-200 shadow-sm transition-all hover:shadow-md mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Retour à l'accueil
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-4xl mx-auto mb-10"
        >
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-700 text-sm font-extrabold mb-6 border border-indigo-100 shadow-sm">
            Développés par Les Créateurs 3D
          </span>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 mb-6 leading-[1.05]">
            Nos outils,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-violet-600 to-orange-500">
              de l'esquisse au client
            </span>
          </h1>
          <p className="text-lg md:text-xl text-slate-600 leading-relaxed font-semibold max-w-2xl mx-auto">
            Modélisez plus vite dans SketchUp, puis envoyez à votre client une visite 360°, une maquette 3D et une page
            projet, d'un seul lien.
          </p>
        </motion.div>

        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="mx-auto max-w-7xl"
          aria-label="Animation de présentation des outils Izy"
        >
          <div className="aspect-video overflow-hidden rounded-[2rem] bg-[#0b0d12] shadow-2xl ring-1 ring-slate-900/10">
            <iframe
              src="/izy-animation.html?embed"
              title="De l'esquisse au client : les outils Izy en animation"
              loading="lazy"
              className="h-full w-full border-0"
            />
          </div>
          <p className="mt-4 text-center text-sm font-semibold text-slate-500">
            Les images d'izyrender deviennent vos visites 360° et votre maquette 3D, publiées en un clic.
          </p>
        </motion.section>

        <div className="mb-16" />
      </div>

      {/* Barre collante */}
      <div className="sticky top-20 z-40 border-y border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl justify-center gap-1 sm:gap-2 px-4 py-3">
          {SECTIONS.map((s) => {
            const on = active === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => scrollTo(s.id)}
                className="cursor-pointer rounded-full px-3 sm:px-5 py-2 text-sm font-extrabold transition-all"
                style={on ? { backgroundColor: s.color, color: 'white' } : { color: '#475569' }}
              >
                {s.label}
                {s.hint && <span className="hidden sm:inline font-semibold opacity-75"> · {s.hint}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Concevoir */}
      <section id="concevoir" className="scroll-mt-36 max-w-7xl mx-auto px-6 pt-16 md:pt-20">
        <SectionTitle where="Dans SketchUp" ink="#6d28d9" title="Concevoir" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {DESIGN_TOOLS.map((t) => (
            <ToolCard key={t.name} tool={t} />
          ))}
        </div>
      </section>

      {/* 5. Présenter */}
      <section id="presenter" className="scroll-mt-36 max-w-7xl mx-auto px-6 pt-16 md:pt-20">
        <SectionTitle where="En ligne" ink="#0e7f81" title="Présenter au client" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {ONLINE_TOOLS.map((t) => (
            <ToolCard key={t.name} tool={t} />
          ))}
        </div>

        {/* Démos interactives, comme sur la page Nos logiciels */}
        <div id="demos" className="scroll-mt-36 mt-12">
          <p className="mb-2 text-2xl md:text-3xl font-extrabold text-slate-900">Essayez comme votre client</p>
          <p className="mb-6 text-base font-semibold text-slate-600">
            Deux vrais projets en ligne : faites glisser pour regarder autour, ou tourner la maquette.
          </p>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <DemoFrame
              title="Visite 360° izypano"
              url="https://pano.izyshare.com/view/f6ddbc0ad8cc4661"
              color="#00bfc8"
              allow="gyroscope; accelerometer; fullscreen"
            />
            <DemoFrame
              title="Maquette 3D izy3d"
              url="https://3d.izyshare.com/view/ecfa8d06-74e5-4564-8fec-f793e3d0fa53"
              color="#ff5a64"
              allow="fullscreen"
            />
          </div>
        </div>

        {/* Avant / après izyrender */}
        <div className="mt-8 grid grid-cols-1 items-center gap-8 rounded-[2rem] border border-slate-200 bg-white p-6 md:grid-cols-[1fr_1.4fr] md:p-8">
          <div className="flex flex-col gap-3">
            <span className="text-base font-extrabold text-[#1d4ed8]">Même projet, même vue</span>
            <p className="text-2xl md:text-3xl font-extrabold leading-tight text-slate-900">La différence, c'est izyrender.</p>
            <p className="text-base font-semibold leading-relaxed text-slate-600">
              L'export SketchUp suffit pour publier. Avec izyrender, votre client découvre un projet réaliste, sans aucun
              réglage. Faites glisser le curseur pour comparer. Inclus dans l'abonnement Pro.
            </p>
          </div>
          <BeforeAfter />
        </div>
      </section>

      {/* 6. Formules */}
      <section id="formules" className="scroll-mt-36 max-w-7xl mx-auto px-6 pt-20 md:pt-24">
        <div className="mb-10 text-center">
          <h2 className="mb-3 text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900">Les formules</h2>
          <p className="text-lg font-semibold text-slate-600">
            Les outils SketchUp s'achètent une fois. Les outils en ligne se commencent gratuitement.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3 max-w-6xl mx-auto">
          {/* Conception */}
          <ConceptionPlan />

          {/* Pro */}
          <PlanCard className="border-2 border-[#0e7f81]">
            <PlanHead ink="#0e7f81" family="Communication" name="Pro" />
            <span className="text-4xl font-extrabold leading-none">
              99 €<span className="text-base font-bold text-slate-500"> HT / an</span>
            </span>
            <span className="-mt-1 text-sm font-bold text-slate-500">ou 12,50 € HT par mois</span>
            <Features items={['izypano, izy3d, izyproject sans limites', 'À votre marque']} ink="#0e7f81" />
            <span className="flex items-start gap-2 text-[15px] font-extrabold text-[#1d4ed8]">
              <Check className="mt-0.5 h-4 w-4 shrink-0 stroke-[3]" /> izyrender inclus
            </span>
            <span className="text-xs font-semibold text-slate-500">izyrender reste actif tant que l'abonnement l'est.</span>
            <span className="mt-auto rounded-2xl bg-slate-100 py-3.5 text-center text-[15px] font-extrabold text-slate-500">
              {SOON}
            </span>
            <a
              href="https://www.izypano.com"
              target="_blank"
              rel="noopener noreferrer"
              className="-mt-1 rounded-xl border border-slate-200 py-2 text-center text-sm font-extrabold text-slate-700 transition-all hover:bg-slate-50"
            >
              Commencer gratuitement
              <span className="block text-xs font-semibold text-slate-500">Version limitée, sans izyrender</span>
            </a>
          </PlanCard>

          {/* Pack complet */}
          <PlanCard className="relative overflow-hidden bg-slate-900 text-white border-slate-900">
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-600 via-violet-600 to-orange-500" />
            <span className="self-start rounded-full bg-gradient-to-r from-blue-600 via-violet-600 to-orange-500 px-3 py-1 text-xs font-extrabold">
              Le plus complet
            </span>
            <span className="text-xl font-extrabold">Pack complet</span>
            <span className="text-4xl font-extrabold leading-none">
              {formatPrice(LAUNCH_PRICES.complete.now)}
              <span className="text-base font-bold text-slate-400"> HT la 1re année</span>
            </span>
            <span className="-mt-1 text-sm font-bold text-slate-300">{launchNote(LAUNCH_PRICES.complete.then)}</span>
            <Features
              items={['Les 3 outils SketchUp, à vie', '1 an de Pro inclus', '−20 % sur le Pack des 3 et le Pro réunis', 'Ensuite, Pro au prix normal']}
              ink="#c4b5fd"
              dark
            />
            <span className="text-xs font-bold text-slate-200">
              Vos 3 outils SketchUp sont à vous, même si vous arrêtez l'abonnement.
            </span>
            <span className="mt-auto rounded-2xl bg-white/10 py-3.5 text-center text-[15px] font-extrabold text-slate-200">
              {SOON}
            </span>
          </PlanCard>
        </div>
      </section>

      {/* 8. Questions */}
      <section className="max-w-3xl mx-auto px-6 pt-16 pb-24">
        <h2 className="mb-6 text-center text-2xl md:text-3xl font-extrabold text-slate-900">Questions fréquentes</h2>
        <div className="flex flex-col gap-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-slate-200 bg-white px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-extrabold text-slate-900">
                {f.q}
                <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-[15px] font-semibold leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------- Morceaux de page ---------- */

function SectionTitle({ where, ink, title }: { where: string; ink: string; title: string }) {
  return (
    <div className="mb-8">
      <span className="text-sm font-extrabold" style={{ color: ink }}>
        {where}
      </span>
      <h2 className="mt-1 text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900">{title}</h2>
    </div>
  );
}

function ToolCard({ tool }: { tool: Tool }) {
  const external = tool.cta.href ? isExternal(tool.cta.href) : false;
  return (
    <article className="flex flex-col overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-sm">
      <div
        className="flex h-32 items-center justify-center bg-slate-900"
        style={{ borderBottom: `4px solid ${tool.color}` }}
      >
        <img src={tool.logo} alt={tool.name} className="h-9 w-auto" style={tool.logoStyle} loading="lazy" />
      </div>
      <div className="flex flex-grow flex-col gap-3 p-6">
        <span className="text-base font-extrabold" style={{ color: tool.ink }}>
          {tool.verb}
        </span>
        <p className="text-lg font-extrabold leading-snug text-slate-900">{tool.pitch}</p>
        <p className="text-[15px] font-semibold leading-relaxed text-slate-600">{tool.detail}</p>
        {tool.note && (
          <span className="text-sm font-extrabold" style={{ color: tool.ink }}>
            {tool.note}
          </span>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          {tool.price && (
            <span className="text-xl font-extrabold text-slate-900">
              {tool.price}
              <span className="text-xs font-bold text-slate-500"> HT, une fois</span>
              {tool.priceNote && <span className="mt-1 block text-xs font-semibold text-slate-500">{tool.priceNote}</span>}
            </span>
          )}
          <div className="flex flex-wrap gap-2">
            {tool.price !== undefined || tool.buy ? (
              <>
                {isOnSale(tool.buy) ? (
                  <a
                    href={buyUrl(tool.buy)}
                    className="rounded-full px-4 py-2.5 text-sm font-extrabold text-white transition-all hover:opacity-90 active:scale-95"
                    style={{ backgroundColor: tool.ink }}
                  >
                    Acheter
                  </a>
                ) : (
                  <span className="rounded-full bg-slate-100 px-4 py-2.5 text-sm font-extrabold text-slate-500">{SOON}</span>
                )}
                {tool.cta.href && (
                  <a
                    href={tool.cta.href}
                    className="rounded-full border border-slate-200 px-4 py-2.5 text-sm font-extrabold text-slate-800 transition-all hover:bg-slate-50"
                  >
                    {tool.cta.label}
                  </a>
                )}
              </>
            ) : tool.cta.href ? (
              <a
                href={tool.cta.href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="rounded-full px-4 py-2.5 text-sm font-extrabold text-white transition-all hover:opacity-90 active:scale-95"
                style={{ backgroundColor: tool.ink }}
              >
                {tool.cta.label}
              </a>
            ) : (
              <span className="rounded-full bg-slate-100 px-4 py-2.5 text-sm font-extrabold text-slate-500">
                {tool.cta.label}
              </span>
            )}
            {tool.demo && (
              <a
                href={tool.demo.href}
                onClick={(e) => {
                  if (tool.demo!.href.startsWith('#')) {
                    e.preventDefault();
                    scrollTo(tool.demo!.href.slice(1));
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2.5 text-sm font-extrabold text-slate-800 transition-all hover:bg-slate-50"
              >
                <Play className="h-3.5 w-3.5 fill-current text-red-500" />
                {tool.demo.label}
              </a>
            )}
            {tool.more && (
              <a
                href={tool.more}
                className="rounded-full border border-slate-200 px-4 py-2.5 text-sm font-extrabold text-slate-800 transition-all hover:bg-slate-50"
              >
                Voir les détails
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function DemoFrame({ title, url, color, allow }: { title: string; url: string; color: string; allow: string }) {
  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-950 shadow-xl">
      <div className="flex items-center gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <span className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-400/80" />
        </span>
        <span className="truncate rounded-md bg-slate-800 px-3 py-1 font-mono text-[11px] text-slate-400">{url.replace('https://', '')}</span>
        <span className="ml-auto shrink-0 text-xs font-extrabold" style={{ color }}>
          {title}
        </span>
      </div>
      <iframe
        src={url}
        title={title}
        allow={allow}
        allowFullScreen
        className="block h-[320px] w-full border-0 sm:h-[400px]"
      />
    </div>
  );
}

function BeforeAfter() {
  // Même séjour : export SketchUp à gauche, rendu izyrender à droite (curseur glissant).
  // Plein écran : le comparatif couvre la fenêtre, et passe en vrai plein écran si le navigateur l'accepte.
  const boxRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    if (!full) return;
    const box = boxRef.current;
    box?.requestFullscreen?.().catch(() => {});
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false);
    const onChange = () => !document.fullscreenElement && setFull(false);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onChange);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [full]);

  return (
    <div
      ref={boxRef}
      className={
        full
          ? 'fixed inset-0 z-[2147483647] flex items-center justify-center bg-black p-2 sm:p-6'
          : 'relative'
      }
    >
      <div
        className={`relative overflow-hidden bg-[#0b0d12] ${
          full ? 'aspect-[1403/789] w-full max-w-[calc((100vh-3rem)*1403/789)]' : 'aspect-[1403/789] rounded-2xl shadow-lg'
        }`}
      >
        <iframe
          src="/izyrender-avant-apres.html"
          title="Comparer l'export SketchUp et le rendu izyrender"
          loading="lazy"
          className="h-full w-full border-0"
        />
        <button
          type="button"
          onClick={() => setFull((f) => !f)}
          aria-label={full ? 'Quitter le plein écran' : 'Afficher le comparatif en plein écran'}
          title={full ? 'Quitter le plein écran' : 'Plein écran'}
          className="absolute right-3 top-3 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-black/55 text-white transition-colors hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-white"
        >
          {full ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}

function Pill({ bg, ink, children }: { bg: string; ink: string; children: string }) {
  return (
    <span className="rounded-full px-3 py-1.5 text-xs font-extrabold" style={{ backgroundColor: bg, color: ink }}>
      {children}
    </span>
  );
}

function PlanCard({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={`flex flex-col gap-3.5 rounded-[1.75rem] border p-7 ${
        className.includes('bg-') ? '' : 'border-slate-200 bg-white'
      } ${className}`}
    >
      {children}
    </div>
  );
}

function PlanHead({ ink, family, name }: { ink: string; family: string; name: string }) {
  return (
    <>
      <span className="text-sm font-extrabold" style={{ color: ink }}>
        {family}
      </span>
      <span className="text-xl font-extrabold text-slate-900">{name}</span>
    </>
  );
}

function ConceptionPlan() {
  return (
    <PlanCard>
      <PlanHead ink="#6d28d9" family="Conception" name="Outils SketchUp" />
      <span className="text-sm font-bold text-slate-500">Achat unique, à vie</span>
      <div className="flex flex-col gap-3 font-bold">
        <BuyRow label="izystudio" price={formatPrice(LAUNCH_PRICES.izystudio.now)} pack="suite" />
        <BuyRow label="izylandscape" price={formatPrice(LAUNCH_PRICES.izylandscape.now)} pack="landscape" />
        <BuyRow label="izyrender" price={formatPrice(LAUNCH_PRICES.izyrender.now)} />
        <div className="border-t border-dashed border-slate-200 pt-3 text-[#6d28d9]">
          <BuyRow label="Pack des 3" price={formatPrice(LAUNCH_PRICES.pack3.now)} />
        </div>
      </div>
      <span className="text-xs font-semibold text-slate-500">
        Prix de lancement jusqu'au {LAUNCH_END}, puis {formatPrice(LAUNCH_PRICES.izystudio.then!)} pour izystudio,{' '}
        {formatPrice(LAUNCH_PRICES.izyrender.then!)} pour izyrender et {formatPrice(LAUNCH_PRICES.pack3.then!)} pour le Pack des 3.
      </span>
      <span className="mt-auto text-xs font-semibold text-slate-500">
        Prix HT. Une clé pour 2 ordinateurs. Remboursement sous 14 jours.
      </span>
    </PlanCard>
  );
}

function BuyRow({ label, price, pack }: { label: string; price: string; pack?: PackKey }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="flex-1 whitespace-nowrap">{label}</span>
      <span className={`w-11 text-right whitespace-nowrap `}>{price}</span>
      <SmallBuy pack={pack} />
    </div>
  );
}

function SmallBuy({ pack }: { pack?: PackKey }) {
  return isOnSale(pack) ? (
    <a
      href={buyUrl(pack)}
      className="shrink-0 rounded-full bg-[#6d28d9] px-3 py-1.5 text-xs font-extrabold text-white transition-all hover:bg-[#5b21b6] active:scale-95"
    >
      Acheter
    </a>
  ) : (
    <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-500">{SOON}</span>
  );
}

function Features({ items, ink, extra, dark }: { items: string[]; ink: string; extra?: string; dark?: boolean }) {
  return (
    <ul className={`flex flex-col gap-2 text-[15px] font-semibold ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
      {items.map((i) => (
        <li key={i} className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 stroke-[3]" style={{ color: ink }} />
          {i}
        </li>
      ))}
      {extra && <li className="pl-6 text-slate-400">{extra}</li>}
    </ul>
  );
}
