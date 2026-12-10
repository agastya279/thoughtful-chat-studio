import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Moon, PanelLeftOpen, Sun } from "lucide-react";
import { Sidebar, BotIcon } from "@/components/chat/Sidebar";
import { Composer } from "@/components/chat/Composer";
import { MODELS, botById, loadChats, saveChats, streamChat, type BotId, type Chat, type ChatMessage } from "@/lib/chat-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Atelier — AI chat" },
      { name: "description", content: "A calm AI chat workspace with task bots for coding, study, ideas and summaries." },
      { property: "og:title", content: "Atelier — AI chat" },
      { property: "og:description", content: "A calm AI chat workspace with task bots." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SIMPLE_PROMPT = " Reply in plain, simple text only: short sentences, everyday words, no markdown, no headings, no bullet lists, no code blocks unless code is requested.";

function stamp() {
  return Date.now();
}

function Index() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draftBot, setDraftBot] = useState<BotId>("general");
  const [model, setModel] = useState(MODELS[0] ?? "gpt-4o-mini");
  const [simple, setSimple] = useState(false);
  const [open, setOpen] = useState(true);
  const [dark, setDark] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const loaded = useRef(false);

  useEffect(() => {
    setChats(loadChats());
    setDark(localStorage.getItem("atelier-theme") === "dark");
    setOpen(window.innerWidth >= 900);
    loaded.current = true;
  }, []);
  useEffect(() => { if (loaded.current) saveChats(chats); }, [chats]);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    if (loaded.current) localStorage.setItem("atelier-theme", dark ? "dark" : "light");
  }, [dark]);

  const active = chats.find((c) => c.id === activeId) ?? null;
  const bot = botById(active?.botId ?? draftBot);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [active?.messages]);

  const newChat = (b: BotId) => { setActiveId(null); setDraftBot(b); setError(null); };

  const send = async (text: string, images: string[]) => {
    setError(null);
    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", text, ...(images.length ? { images } : {}) };
    const asstId = crypto.randomUUID();
    let chat = active;
    if (!chat) {
      chat = { id: crypto.randomUUID(), title: text.slice(0, 48) || "Image chat", botId: draftBot, messages: [], updatedAt: stamp() };
    }
    const history = [...chat.messages, userMsg];
    const cid = chat.id;
    const next: Chat = { ...chat, messages: [...history, { id: asstId, role: "assistant", text: "" }], updatedAt: stamp() };
    setChats((p) => [next, ...p.filter((c) => c.id !== cid)]);
    setActiveId(cid);

    const b = botById(chat.botId);
    const messages = [
      { role: "system" as const, content: b.prompt + (simple ? SIMPLE_PROMPT : "") },
      ...history.map((m) =>
        m.images?.length
          ? { role: m.role, content: [{ type: "text" as const, text: m.text || "Describe this image." }, ...m.images.map((url) => ({ type: "image_url" as const, image_url: { url } }))] }
          : { role: m.role, content: m.text },
      ),
    ];
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBusy(true);
    try {
      await streamChat({ model, messages }, (d) => {
        setChats((p) => p.map((c) => c.id === cid ? { ...c, messages: c.messages.map((m) => m.id === asstId ? { ...m, text: m.text + d } : m) } : c));
      }, ctrl.signal);
    } catch (e) {
      if (!ctrl.signal.aborted) setError(e instanceof Error && e.message ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
      setChats((p) => p.map((c) => c.id === cid ? { ...c, messages: c.messages.filter((m) => m.role === "user" || m.text) } : c));
    }
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      {open && (
        <Sidebar
          chats={chats}
          activeId={activeId}
          onSelect={(id) => { setActiveId(id); setError(null); }}
          onNew={newChat}
          onDelete={(id) => { setChats((p) => p.filter((c) => c.id !== id)); if (id === activeId) setActiveId(null); }}
          onClose={() => setOpen(false)}
        />
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border px-4 py-3 md:px-6">
          {!open && (
            <button onClick={() => setOpen(true)} aria-label="Open sidebar" className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
              <PanelLeftOpen className="size-5" />
            </button>
          )}
          <div className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <BotIcon id={bot.id} className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{bot.name}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <label className="sr-only" htmlFor="model">Model</label>
            <select id="model" value={model} onChange={(e) => setModel(e.target.value)} className="rounded-lg border border-border bg-card px-3 py-2 text-sm outline-hidden focus:ring-2 focus:ring-ring">
              {MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <button onClick={() => setDark((d) => !d)} aria-label="Toggle theme" className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {!active || active.messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center px-6 text-center">
              <div className="mb-5 rounded-2xl border border-border bg-card p-4"><BotIcon id={bot.id} className="size-7" /></div>
              <h1 className="font-display text-4xl tracking-tight">{bot.id === "general" ? "What's on your mind?" : bot.name}</h1>
              <p className="mt-3 text-muted-foreground">{bot.blurb}. Pick a model above and start typing.</p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-8 px-4 py-10 md:px-8">
              {active.messages.map((m) => (
                <div key={m.id} className={m.role === "user" ? "flex justify-end" : ""}>
                  {m.role === "user" ? (
                    <div className="max-w-[85%] rounded-2xl border border-border bg-secondary px-4 py-3">
                      {m.images?.map((src, i) => <img key={String(i)} src={src} alt="Uploaded" className="mb-2 max-h-56 rounded-lg border border-border" />)}
                      <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                    </div>
                  ) : (
                    <div className="prose-chat leading-relaxed">
                      {m.text ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown> : <span className="animate-pulse text-muted-foreground">Thinking…</span>}
                    </div>
                  )}
                </div>
              ))}
              {error && <p className="rounded-lg border border-destructive/40 px-4 py-3 text-sm text-destructive">{error}</p>}
              <div ref={endRef} />
            </div>
          )}
        </div>
        <Composer busy={busy} simple={simple} onSimple={setSimple} onSend={(t, i) => void send(t, i)} onStop={() => abortRef.current?.abort()} />
      </main>
    </div>
  );
}
