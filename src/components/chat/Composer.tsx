import { useRef, useState } from "react";
import { ArrowUp, ImagePlus, Square, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  busy: boolean;
  simple: boolean;
  onSimple: (v: boolean) => void;
  onSend: (text: string, images: string[]) => void;
  onStop: () => void;
}

function readFile(f: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.addEventListener("load", () => {
      if (typeof r.result === "string") res(r.result);
      else rej(new Error("read failed"));
    });
    r.addEventListener("error", () => rej(new Error("read failed")));
    r.readAsDataURL(f);
  });
}

export function Composer({ busy, simple, onSimple, onSend, onStop }: Props) {
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = () => {
    if (busy || (!text.trim() && images.length === 0)) return;
    onSend(text.trim(), images);
    setText("");
    setImages([]);
  };

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const urls = await Promise.all([...files].filter((f) => f.type.startsWith("image/")).map(readFile));
    setImages((p) => [...p, ...urls].slice(0, 4));
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-5 md:px-8">
      <div className="rounded-2xl border border-border bg-card p-3 shadow-sm">
        {images.length > 0 && (
          <div className="mb-2 flex gap-2">
            {images.map((src, i) => (
              <div key={src.slice(-24) + String(i)} className="relative">
                <img src={src} alt="Attachment" className="size-16 rounded-lg border border-border object-cover" />
                <button onClick={() => setImages((p) => p.filter((_, j) => j !== i))} aria-label="Remove image" className="absolute -top-1.5 -right-1.5 rounded-full border border-border bg-background p-0.5">
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={2}
          placeholder="Message…"
          className="block max-h-48 w-full resize-none bg-transparent px-2 py-1 text-base outline-hidden placeholder:text-muted-foreground"
        />
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
            <button onClick={() => fileRef.current?.click()} aria-label="Upload image" className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
              <ImagePlus className="size-4" />
            </button>
            <button
              role="switch"
              aria-checked={simple}
              onClick={() => onSimple(!simple)}
              className={cn("flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm", simple ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:bg-accent")}
            >
              <span className={cn("size-2 rounded-full", simple ? "bg-background" : "bg-muted-foreground/50")} />
              Simple text
            </button>
          </div>
          {busy ? (
            <button onClick={onStop} aria-label="Stop" className="rounded-lg bg-primary p-2 text-primary-foreground"><Square className="size-4" /></button>
          ) : (
            <button onClick={submit} aria-label="Send" className="rounded-lg bg-primary p-2 text-primary-foreground disabled:opacity-40" disabled={!text.trim() && images.length === 0}>
              <ArrowUp className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
