"use client";
import { useRef, useState } from "react";
import { bestSentence, chunkPages, indexChunks, pdfPages, search, type Chunk, type Hit } from "@/lib/rag";

const SAMPLES = [
  { name: "Cloud Service Agreement", file: "/samples/cloud-service-agreement.pdf", q: "What is the uptime commitment and what credit do I get if it is missed?" },
  { name: "Employee Handbook", file: "/samples/employee-handbook.pdf", q: "How many paid leave days do employees get?" },
];

type Msg = { role: "user" | "bot"; text: string; hits?: Hit[]; q?: string };

function Highlight({ text, q }: { text: string; q: string }) {
  const s = bestSentence(text, q);
  const i = text.indexOf(s);
  if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark>{s}</mark>{text.slice(i + s.length)}</>;
}

export default function Home() {
  const [index, setIndex] = useState<Chunk[]>([]);
  const [docName, setDocName] = useState("");
  const [status, setStatus] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState<{ hits: Hit[]; q: string; sel: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load(name: string, data: ArrayBuffer, suggestion?: string) {
    setBusy(true); setMsgs([]); setActive(null); setDocName(name);
    try {
      setStatus("Reading PDF…");
      const pages = await pdfPages(data);
      const chunks = chunkPages(name, pages);
      if (!chunks.length) throw new Error("No text found. Scanned PDFs need OCR first.");
      setStatus("Loading embedding model (first time only)…");
      await indexChunks(chunks, (d) => setStatus(`Embedding passages ${d}/${chunks.length}…`));
      setIndex(chunks);
      setStatus(`Ready: ${pages.length} pages, ${chunks.length} passages indexed in your browser.`);
      if (suggestion) setInput(suggestion);
    } catch (e: any) {
      setStatus("Error: " + e.message); setIndex([]);
    }
    setBusy(false);
  }

  async function loadSample(s: (typeof SAMPLES)[number]) {
    const buf = await (await fetch(s.file)).arrayBuffer();
    load(s.name, buf, s.q);
  }

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    const q = input.trim();
    if (!q || !index.length || busy) return;
    setInput(""); setBusy(true);
    setMsgs((m) => [...m, { role: "user", text: q }]);
    const hits = await search(index, q, 4);
    const sources = hits.map((h, i) => ({ n: i + 1, doc: h.doc, page: h.page, text: h.text }));
    let text = "";
    try {
      const r = await (await fetch("/api/answer", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, sources }),
      })).json();
      if (r.mode !== "extractive") text = r.answer;
    } catch {}
    if (!text) text = `Most relevant passage [1], page ${hits[0].page}: “${bestSentence(hits[0].text, q)}”`;
    setMsgs((m) => [...m, { role: "bot", text, hits, q }]);
    setActive({ hits, q, sel: 0 });
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-7xl p-4 md:p-6">
      <header className="mb-4">
        <h1 className="text-2xl font-bold">DocQA: chat with your PDF</h1>
        <p className="text-sm text-slate-600">
          Retrieval-augmented generation demo. Every answer cites the page it came from. Your PDF is processed in your browser and is not uploaded or stored.
        </p>
      </header>

      <section className="mb-4 flex flex-wrap items-center gap-2">
        {SAMPLES.map((s) => (
          <button key={s.file} disabled={busy} onClick={() => loadSample(s)}
            className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm hover:border-blue-500 disabled:opacity-50">
            Try: {s.name}
          </button>
        ))}
        <button disabled={busy} onClick={() => fileRef.current?.click()}
          className="rounded-full bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          Upload your PDF
        </button>
        <input ref={fileRef} type="file" accept="application/pdf" hidden
          onChange={async (e) => { const f = e.target.files?.[0]; if (f) load(f.name, await f.arrayBuffer()); e.target.value = ""; }} />
        <span className="text-sm text-slate-600">{status}</span>
      </section>

      <div className="grid gap-4 md:grid-cols-5">
        <section className="flex h-[70vh] flex-col rounded-xl border border-slate-200 bg-white md:col-span-3">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {!msgs.length && (
              <p className="text-sm text-slate-500">
                {docName ? `Ask anything about “${docName}”.` : "Pick a sample document or upload a PDF to start."}
              </p>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "text-right" : ""}>
                <div className={`inline-block max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-left text-sm ${
                  m.role === "user" ? "bg-blue-600 text-white" : "bg-slate-100"}`}>
                  {m.text}
                  {m.hits && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {m.hits.map((h, j) => (
                        <button key={j} onClick={() => setActive({ hits: m.hits!, q: m.q!, sel: j })}
                          className="rounded bg-white px-2 py-0.5 text-xs text-blue-700 ring-1 ring-blue-200 hover:bg-blue-50">
                          [{j + 1}] p.{h.page}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && msgs.length > 0 && <p className="text-sm text-slate-400">Thinking…</p>}
          </div>
          <form onSubmit={ask} className="flex gap-2 border-t border-slate-200 p-3">
            <input value={input} onChange={(e) => setInput(e.target.value)} disabled={!index.length}
              placeholder={index.length ? "Ask a question about the document…" : "Load a document first"}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" />
            <button disabled={busy || !index.length}
              className="rounded-lg bg-blue-600 px-4 text-sm font-medium text-white disabled:opacity-50">Ask</button>
          </form>
        </section>

        <aside className="h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 md:col-span-2">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">Sources</h2>
          {!active && <p className="text-sm text-slate-500">Cited passages appear here, with the key sentence highlighted.</p>}
          {active?.hits.map((h, j) => (
            <div key={j} onClick={() => setActive({ ...active, sel: j })}
              className={`mb-3 cursor-pointer rounded-lg border p-3 text-sm ${
                j === active.sel ? "border-blue-500 bg-blue-50" : "border-slate-200"}`}>
              <div className="mb-1 text-xs font-medium text-slate-500">
                [{j + 1}] {h.doc} · page {h.page} · match {(h.score * 100).toFixed(0)}%
              </div>
              <p className="leading-relaxed"><Highlight text={h.text} q={active.q} /></p>
            </div>
          ))}
        </aside>
      </div>

      <footer className="mt-4 text-xs text-slate-500">
        Stack: Next.js, Transformers.js (all-MiniLM-L6-v2 embeddings in the browser), cosine vector search, optional OpenAI/Claude for answer generation.
      </footer>
    </main>
  );
}
