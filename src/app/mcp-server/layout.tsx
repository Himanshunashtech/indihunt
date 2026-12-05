import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Official IndiHunt MCP Server — Connect AI Tools to IndiHunt",
  description:
    "Connect Claude, ChatGPT, Codex, Cursor, VS Code, and Gemini CLI to IndiHunt via Streamable HTTP MCP. Search products, compare alternatives, and explore top launches.",
  alternates: {
    canonical: "https://indihunt.in/mcp-server",
  },
  openGraph: {
    title: "Official IndiHunt MCP Server",
    description:
      "Connect Claude, ChatGPT, Cursor, VS Code, and other AI tools to IndiHunt via https://indihunt.in/mcp.",
    url: "https://indihunt.in/mcp-server",
    siteName: "IndiHunt",
    type: "website",
  },
};

export default function McpServerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
