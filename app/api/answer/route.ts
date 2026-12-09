// Generates an answer from retrieved passages. Works with OpenAI or Anthropic if a key is set;
// Respects OPENAI_BASE_URL / ANTHROPIC_BASE_URL (e.g. Netlify AI Gateway). On any failure or no key it returns { mode: "extractive" } and the client shows the cited passages directly.
type Source = { n: number; doc: string; page: number; text: string };

const SYSTEM =
  "Answer the question using ONLY the numbered sources. Cite every claim like [1] or [2]. " +
  "If the sources do not contain the answer, say you could not find it in the document. Be concise.";

export async function POST(req: Request) {
  const { question, sources } = (await req.json()) as { question: string; sources: Source[] };
  const context = sources.map((s) => `[${s.n}] (${s.doc}, page ${s.page}) ${s.text}`).join("\n\n");
  const user = `Sources:\n${context}\n\nQuestion: ${question}`;

  try {
    if (process.env.OPENAI_API_KEY) {
      const r = await fetch(`${process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          temperature: 0.1,
          messages: [{ role: "system", content: SYSTEM }, { role: "user", content: user }],
        }),
      });
      const j = await r.json();
      const answer = j.choices?.[0]?.message?.content;
      if (answer) return Response.json({ mode: "openai", answer });
    }
    if (process.env.ANTHROPIC_API_KEY) {
      const r = await fetch(`${process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com"}/v1/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
          max_tokens: 600,
          system: SYSTEM,
          messages: [{ role: "user", content: user }],
        }),
      });
      const j = await r.json();
      const answer = j.content?.[0]?.text;
      if (answer) return Response.json({ mode: "anthropic", answer });
    }
  } catch {
    // fall through to extractive mode
  }
  return Response.json({ mode: "extractive" });
}
