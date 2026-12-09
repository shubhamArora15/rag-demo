// Client-side RAG: PDF parsing, chunking, embeddings and vector search all run in the browser.
export type Chunk = { id: number; doc: string; page: number; text: string; vec?: Float32Array };
export type Hit = Chunk & { score: number };

const CHUNK = 700;
const OVERLAP = 120;

let embedderPromise: Promise<any> | null = null;
function embedder() {
  if (!embedderPromise) {
    embedderPromise = import("@huggingface/transformers").then(({ pipeline }) =>
      pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2")
    );
  }
  return embedderPromise;
}

async function embed(texts: string[]): Promise<Float32Array[]> {
  const model = await embedder();
  const out = await model(texts, { pooling: "mean", normalize: true });
  const dim = out.dims[1];
  return texts.map((_, i) => out.data.slice(i * dim, (i + 1) * dim) as Float32Array);
}

export async function pdfPages(data: ArrayBuffer): Promise<string[]> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(data));
  const { text } = await extractText(pdf, { mergePages: false });
  return (text as string[]).map((t) => t.replace(/\s+/g, " ").trim());
}

export function chunkPages(doc: string, pages: string[], startId = 0): Chunk[] {
  const chunks: Chunk[] = [];
  pages.forEach((page, i) => {
    for (let s = 0; s < page.length; s += CHUNK - OVERLAP) {
      const text = page.slice(s, s + CHUNK).trim();
      if (text.length > 40) chunks.push({ id: startId + chunks.length, doc, page: i + 1, text });
      if (s + CHUNK >= page.length) break;
    }
  });
  return chunks;
}

export async function indexChunks(chunks: Chunk[], onProgress?: (done: number) => void) {
  for (let i = 0; i < chunks.length; i += 16) {
    const batch = chunks.slice(i, i + 16);
    const vecs = await embed(batch.map((c) => c.text));
    batch.forEach((c, j) => (c.vec = vecs[j]));
    onProgress?.(Math.min(i + 16, chunks.length));
  }
  return chunks;
}

export async function search(index: Chunk[], query: string, k = 4): Promise<Hit[]> {
  const [q] = await embed([query]);
  return index
    .map((c) => {
      let s = 0;
      for (let i = 0; i < q.length; i++) s += q[i] * c.vec![i];
      return { ...c, score: s };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// Best sentence in a passage for the question (used for highlighting and key-free answers).
export function bestSentence(text: string, query: string): string {
  const terms = query.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
  const sentences = text.match(/[^.!?]+[.!?]?/g) ?? [text];
  let best = sentences[0], bestScore = -1;
  for (const s of sentences) {
    const low = s.toLowerCase();
    const score = terms.filter((t) => low.includes(t)).length;
    if (score > bestScore) { best = s; bestScore = score; }
  }
  return best.trim();
}
