# DocQA: Chat with your PDF (RAG demo)

Upload a PDF and ask questions about it. Every answer cites the page it came from, and the key sentence is highlighted in the source panel.

**Live demo:** _add your Vercel URL here_

## Features
- Retrieval-augmented generation (RAG) with page-level citations
- Embeddings run **in the browser** (Transformers.js, `all-MiniLM-L6-v2`), so uploaded PDFs are never sent to a server
- Works with **no API key**: answers are the exact cited passages
- Add an OpenAI or Anthropic key to get generated answers that cite their sources, with no code change
- Two sample documents for a one-click try

## Architecture
```mermaid
flowchart LR
  A[PDF] -->|unpdf| B[Page text]
  B --> C[Chunks, 700 chars with overlap]
  C -->|Transformers.js embeddings| D[(In-browser vector index)]
  Q[Question] -->|embed| E[Cosine search, top 4]
  D --> E
  E --> F[/api/answer/]
  F -->|key set| G[OpenAI or Claude: answer with citations]
  F -->|no key| H[Extractive answer: best cited sentence]
  G --> UI[Chat + source panel]
  H --> UI
```

## Run locally
```bash
npm install --ignore-scripts
npm run dev
```
Open http://localhost:3000.

## Enable generated answers (optional)
Copy `.env.example` to `.env.local` (or set the variable in Vercel) and set one key:
```
OPENAI_API_KEY=sk-...        # uses gpt-4o-mini by default (OPENAI_MODEL to change)
ANTHROPIC_API_KEY=sk-ant-... # uses claude-haiku-5-5 by default (ANTHROPIC_MODEL to change)
```

## Deploy (free)
1. Push this folder to a public GitHub repo.
2. In Vercel, import the repo (framework: Next.js). Set **Install Command** to `npm install --ignore-scripts`.
3. Deploy. Optionally add an API key under Settings, then Environment Variables.

## Production path
For multi-user or large document sets, move the index server-side: Postgres with pgvector (for example Supabase), OpenAI or Voyage embeddings, and per-user document storage. The chunking, retrieval and citation logic stays the same.

## Stack
Next.js 16, React 19, Tailwind CSS 4, Transformers.js, unpdf, OpenAI or Anthropic API (optional).
# rag-demo
