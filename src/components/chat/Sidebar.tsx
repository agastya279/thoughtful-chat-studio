import { Code2, GraduationCap, Lightbulb, MessageSquare, FileText, Plus, Trash2, PanelLeftClose } from "lucide-react";
import { BOTS, type BotId, type Chat } from "@/lib/chat-store";
import { cn } from "@/lib/utils";

const ICONS: Record<BotId, typeof Code2> = {
  general: MessageSquare,
  coder: Code2,
  study: GraduationCap,
  brainstorm: Lightbulb,
  summarizer: FileText,
};

export function BotIcon({ id, className }: { id: BotId; className?: string }) {
  const I = ICONS[id];
  return <I className={className} />;
}

interface Props {
  chats: Chat[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: (bot: BotId) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function Sidebar({ chats, activeId, onSelect, onNew, onDelete, onClose }: Props) {
  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <span className="font-display text-xl tracking-tight">Atelier</span>
        <button onClick={onClose} aria-label="Collapse sidebar" className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
          <PanelLeftClose className="size-5" />
        </button>
      </div>
      <div className="px-3">
        <button onClick={() => onNew("general")} className="flex w-full items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-sm font-medium hover:bg-accent">
          <Plus className="size-4" /> New chat
        </button>
      </div>
      <p className="px-5 pt-6 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Task bots</p>
      <nav className="space-y-0.5 px-3">
        {BOTS.filter((b) => b.id !== "general").map((b) => (
          <button key={b.id} onClick={() => onNew(b.id)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent">
            <BotIcon id={b.id} className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{b.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{b.blurb}</span>
            </span>
          </button>
        ))}
      </nav>
      <p className="px-5 pt-6 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">History</p>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {chats.length === 0 && <p className="px-3 text-sm text-muted-foreground">No chats yet.</p>}
        {chats.map((c) => (
          <div key={c.id} className={cn("group flex items-center rounded-lg", c.id === activeId ? "bg-accent" : "hover:bg-accent/60")}>
            <button onClick={() => onSelect(c.id)} className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-sm">
              <BotIcon id={c.botId} className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="truncate">{c.title}</span>
            </button>
            <button onClick={() => onDelete(c.id)} aria-label="Delete chat" className="mr-1 rounded p-1.5 text-muted-foreground hover:text-destructive">
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}
