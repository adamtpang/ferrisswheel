"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useJar } from "@/components/tool-pages";
import { addNote, deleteNote, fmtDate, pull, toMarkdown } from "@/lib/jar";
import { tool } from "@/lib/tools";

const label = "text-caption font-bold uppercase tracking-label";

// One jar per device: drop good things in as they happen, pull one out at random on a bad day.
export default function JarPage() {
  const t = tool("jar");
  const notes = useJar();
  const [draft, setDraft] = useState("");
  const [shown, setShown] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (notes === null) return null;
  const pulled = notes.find((n) => n.id === shown) ?? null;

  const drop = () => {
    if (addNote(draft)) setDraft("");
  };
  const md = toMarkdown(notes);
  const copy = async () => {
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `good-things-jar-${new Date().toISOString().slice(0, 10)}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-caption font-bold uppercase tracking-label text-muted-foreground">{t.when}</p>
        <h1 className="text-display font-semibold tracking-tight">{t.title}</h1>
        <p className="text-lead text-muted-foreground">{t.blurb}</p>
      </header>

      <section className="space-y-3 rounded-lg bg-card p-5">
        <Label htmlFor="note">Something good that happened</Label>
        <Textarea
          id="note"
          rows={3}
          placeholder="A stranger held the door and we laughed about the rain"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              drop();
            }
          }}
        />
        <Button onClick={drop} disabled={!draft.trim()}>
          Drop it in
        </Button>
      </section>

      <section className="space-y-4" aria-label="Pull one out">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={label}>Bad day?</h2>
          <p className="text-meta text-muted-foreground" aria-live="polite">
            {notes.length} in the jar
          </p>
        </div>
        {pulled && (
          <figure className="space-y-2 rounded-lg bg-primary p-6 text-primary-foreground animate-in fade-in-0 zoom-in-95 duration-300 motion-reduce:animate-none" key={pulled.id}>
            <blockquote className="text-lead font-semibold">{pulled.text}</blockquote>
            <figcaption className="text-meta opacity-80">{fmtDate(pulled.at)}</figcaption>
          </figure>
        )}
        <Button size="lg" variant={pulled ? "outline" : "default"} className="w-full sm:w-auto" disabled={!notes.length} onClick={() => setShown(pull(notes, shown ?? undefined)?.id ?? null)}>
          {pulled ? "Pull another" : "Pull one out"}
        </Button>
        {!notes.length && <p className="text-meta text-muted-foreground">Empty for now. Drop in the next good thing.</p>}
      </section>

      {notes.length > 0 && (
        <details className="group space-y-3">
          <summary className={`${label} cursor-pointer list-none text-muted-foreground hover:text-foreground`}>
            <span className="inline-block transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden>
              ›
            </span>{" "}
            See everything in the jar
          </summary>
          <ul className="mt-3 divide-y divide-border rounded-lg bg-card" aria-label="Everything in the jar">
            {notes.map((n) => (
              <li key={n.id} className="flex items-start gap-3 py-3 pl-5 pr-2">
                <div className="min-w-0 flex-1">
                  <p className="break-words">{n.text}</p>
                  <p className="text-caption text-muted-foreground">{fmtDate(n.at)}</p>
                </div>
                <button
                  type="button"
                  className="size-11 shrink-0 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  aria-label={`Remove: ${n.text}`}
                  onClick={() => {
                    if (window.confirm("Take this note out of the jar?")) deleteNote(n.id);
                  }}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <div className="space-y-2 pt-3">
            <p className={label}>Save as Markdown</p>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button variant="outline" onClick={copy}>{copied ? "Copied" : "Copy"}</Button>
              <Button variant="outline" onClick={download}>Download</Button>
            </div>
          </div>
        </details>
      )}
    </div>
  );
}
