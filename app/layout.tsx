import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "DocQA: Chat with your PDF (RAG demo)",
  description: "Ask questions about a PDF and get answers with page citations.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
