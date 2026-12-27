// Bulle « Une question ? » : l'assistant du site (voir server/chatbot/index.ts).
// Placée au-dessus de la bulle WhatsApp (Elfsight), qui occupe le coin en bas à droite.
// La conversation reste dans la page : rien n'est enregistré dans le navigateur ni sur le serveur.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';

type Msg = { role: 'user' | 'assistant'; content: string };

const SUGGESTIONS = [
  'Quel outil pour dessiner une cuisine dans SketchUp ?',
  "Que contient l'abonnement Pro ?",
  'Quelle formation pour débuter SketchUp ?',
  'Les outils fonctionnent-ils sur Mac ?',
];

const WELCOME =
  "Bonjour ! Je réponds à vos questions sur les outils Izy (izystudio, izylandscape, izyrender, izypano, izy3d, izyproject) et sur nos formations.";

// Liens cliquables : adresses web, e-mails et pages du site (/outils/izystudio…).
const LINK_RE = /(https?:\/\/[^\s)]+[^\s).,;:!?])|([\w.+-]+@[\w-]+\.[\w.-]+\w)|((?:^|(?<=[\s(]))\/[a-z0-9][a-z0-9\-/#]*[a-z0-9/])/gi;

function withLinks(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    const [whole, url, email, pathLink] = m;
    const href = url ? url : email ? `mailto:${email}` : pathLink;
    out.push(
      <a
        key={i}
        href={href}
        className="text-blue-600 underline underline-offset-2 break-all"
        {...(url ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {whole}
      </a>,
    );
    last = i + whole.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
    else abortRef.current?.abort();
  }, [open]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    const history: Msg[] = [...messages, { role: 'user', content: question }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const setAnswer = (content: string) =>
      setMessages((prev) => [...prev.slice(0, -1), { role: 'assistant', content }]);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        setAnswer(data?.error || "Désolé, l'assistant ne répond pas pour le moment.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setAnswer(answer);
      }
      answer += decoder.decode();
      setAnswer(answer.trim() || "Désolé, je n'ai pas de réponse. Écrivez-nous à dautelle.sylvain@gmail.com.");
    } catch {
      if (!ctrl.signal.aborted) setAnswer("Désolé, la connexion a été coupée. Réessayez dans un instant.");
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Assistant Les Créateurs 3D"
          className="fixed z-[60] inset-x-3 bottom-[144px] sm:inset-x-auto sm:right-6 sm:w-[390px] flex flex-col max-h-[min(620px,calc(100vh-11rem))] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
            <div>
              <p className="font-bold text-sm">Une question ?</p>
              <p className="text-xs text-slate-300">Outils Izy et formations</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Fermer" className="p-1 rounded-lg hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 text-sm leading-relaxed">
            <div className="bg-slate-100 text-slate-800 rounded-2xl rounded-tl-sm px-3 py-2 max-w-[90%]">{WELCOME}</div>
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-left text-xs border border-slate-300 rounded-full px-3 py-1.5 text-slate-700 hover:border-slate-900 hover:text-slate-900"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) =>
              m.role === 'user' ? (
                <div key={i} className="ml-auto bg-blue-600 text-white rounded-2xl rounded-tr-sm px-3 py-2 max-w-[85%] whitespace-pre-wrap break-words">
                  {m.content}
                </div>
              ) : (
                <div key={i} className="bg-slate-100 text-slate-800 rounded-2xl rounded-tl-sm px-3 py-2 max-w-[90%] whitespace-pre-wrap break-words">
                  {m.content ? withLinks(m.content) : <span className="inline-flex gap-1 py-1" aria-label="Réponse en cours">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:300ms]" />
                  </span>}
                </div>
              ),
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-slate-200 p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                maxLength={1500}
                placeholder="Votre question…"
                className="flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-slate-900 max-h-28"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Envoyer"
                className="shrink-0 rounded-xl bg-slate-900 text-white p-2.5 disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-slate-500">
              Réponses rédigées par une IA (Claude), à vérifier sur les pages du site. Ne donnez pas de données personnelles.
            </p>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Fermer l'assistant" : 'Poser une question'}
        className="fixed z-[60] bottom-[84px] right-4 sm:right-6 flex items-center gap-2 rounded-full bg-slate-900 text-white shadow-xl px-4 py-3 hover:bg-slate-800"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        <span className="hidden sm:inline text-sm font-bold">{open ? 'Fermer' : 'Une question ?'}</span>
      </button>
    </>
  );
}
