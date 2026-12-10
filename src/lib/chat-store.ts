export type BotId = "general" | "coder" | "study" | "brainstorm" | "summarizer";

export interface Bot {
  id: BotId;
  name: string;
  blurb: string;
  prompt: string;
}

export const BOTS: Bot[] = [
  { id: "general", name: "General", blurb: "Everyday assistant", prompt: "You are a helpful, concise assistant." },
  { id: "coder", name: "Coder", blurb: "Write and debug code", prompt: "You are an expert software engineer. Give correct, idiomatic code with brief explanations. Use fenced code blocks with language tags." },
  { id: "study", name: "Study Helper", blurb: "Learn step by step", prompt: "You are a patient tutor. Explain concepts step by step, check understanding, and use simple examples." },
  { id: "brainstorm", name: "Brainstormer", blurb: "Generate ideas", prompt: "You are a creative brainstorming partner. Offer many varied, concrete ideas, then highlight the strongest." },
  { id: "summarizer", name: "Summarizer", blurb: "Condense anything", prompt: "You summarize text clearly. Lead with a one-sentence summary, then key points as short bullets." },
];

export const MODELS = [
  "gpt-4o-mini",
  "gpt-4o",
  "gpt-4.1",
  "claude-sonnet-4-20250514",
  "gemini-2.5-flash",
  "deepseek-chat",
];

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  images?: string[];
}

export interface Chat {
  id: string;
  title: string;
  botId: BotId;
  messages: ChatMessage[];
  updatedAt: number;
}

function isChat(v: unknown): v is Chat {
  return typeof v === "object" && v !== null && "id" in v && "messages" in v && Array.isArray(v.messages);
}

const KEY = "atelier-chats-v1";

export function loadChats(): Chat[] {
  try {
    const raw = localStorage.getItem(KEY);
    const data: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data.filter(isChat) : [];
  } catch {
    return [];
  }
}

export function saveChats(chats: Chat[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(chats));
  } catch {
    // storage full (large images); ignore
  }
}

export function botById(id: BotId): Bot {
  return BOTS.find((b) => b.id === id) ?? BOTS[0]!;
}

export async function streamChat(
  body: unknown,
  onDelta: (t: string) => void,
  signal: AbortSignal,
) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(await res.text());
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      const l = line.trim();
      if (!l.startsWith("data:")) continue;
      const payload = l.slice(5).trim();
      if (payload === "[DONE]") return;
      try {
        const t = deltaText(JSON.parse(payload));
        if (t) onDelta(t);
      } catch {
        // partial line
      }
    }
  }
}

function deltaText(j: unknown): string | null {
  if (typeof j !== "object" || j === null || !("choices" in j) || !Array.isArray(j.choices)) return null;
  const c: unknown = j.choices[0];
  if (typeof c !== "object" || c === null || !("delta" in c)) return null;
  const d: unknown = c.delta;
  if (typeof d !== "object" || d === null || !("content" in d)) return null;
  return typeof d.content === "string" ? d.content : null;
}
