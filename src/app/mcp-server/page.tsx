"use client";

import React, { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { Copy, Check, Terminal, Sparkles, Code2, ExternalLink } from "lucide-react";

const MCP_URL = "https://mcp.indihunt.in";

const RESEARCH_PROMPTS = [
  "Find startups in AI agents that launched last month on IndiHunt.",
  "Find alternatives to Zapier and compare their upvotes and pricing on IndiHunt.",
  "Tell me about Sheet Music to MIDI on IndiHunt: who makes it, whether it's free, and what reviewers say.",
];

const DISCOVER_PROMPTS = [
  "What AI developer tools launched this week on IndiHunt?",
  "What were the top 5 products on IndiHunt last month?",
  "What are the highest-rated open source tools on IndiHunt?",
];

interface ClientGuide {
  id: string;
  name: string;
  steps: string[];
  codeLabel: string;
  code: string;
  testPrompt: string;
}

const CLIENT_DB_LOGOS: Record<string, string> = {
  "claude-code": "https://www.anthropic.com/images/icons/apple-touch-icon.png",
  claude: "https://assets-proxy.anthropic.com/claude-ai/v2/assets/v1/c129d018a-0ZbJsTbu.png",
  codex: "https://chatgpt.com/cdn/assets/favicon-180x180-od45eci6.webp",
  chatgpt: "https://openai.com/apple-icon.png?apple-icon.3o0tf8iy4mx7y.png",
  "gemini-cli": "https://www.gstatic.com/lamda/images/gemini_sparkle_4g_512_lt_f94943af3be039176192d.png",
  vscode: "https://jfrliyluipjnffjrztfv.supabase.co/storage/v1/object/public/products/logo_a2df2dde-f01d-416d-bbba-5af9b6a69e12_1787844031887_Screenshot%202026-08-27%20204951.png",
  cursor: "https://cursor.com/marketing-static/icon-192x192-light.png",
};

function ClientLogo({ id, name, className = "w-8 h-8" }: { id: string; name?: string; className?: string }) {
  const logoUrl = CLIENT_DB_LOGOS[id];
  if (logoUrl) {
    return (
      <span className={`${className} rounded-xl bg-white border border-border overflow-hidden flex items-center justify-center shrink-0 p-1 shadow-2xs`}>
        <img
          src={logoUrl}
          alt={name || id}
          className="w-full h-full object-contain rounded-lg"
        />
      </span>
    );
  }
  return (
    <span className={`${className} rounded-xl bg-muted border border-border text-foreground flex items-center justify-center font-mono text-xs font-bold shrink-0`}>
      {"{}"}
    </span>
  );
}

const CLIENT_GUIDES: ClientGuide[] = [
  {
    id: "claude-code",
    name: "Claude Code",
    steps: [
      "Run the command below in your terminal to register IndiHunt MCP.",
      "Restart or start a new Claude Code session to load the 5 IndiHunt tools.",
    ],
    codeLabel: "Terminal Command",
    code: `claude mcp add --transport http indihunt ${MCP_URL}`,
    testPrompt: "What are the top 5 AI products on IndiHunt this month?",
  },
  {
    id: "codex",
    name: "Codex",
    steps: [
      "Run the Codex CLI command below to add IndiHunt as an HTTP MCP server.",
    ],
    codeLabel: "Terminal Command",
    code: `codex mcp add indihunt --url ${MCP_URL}`,
    testPrompt: "Search IndiHunt for open source developer tools.",
  },
  {
    id: "gemini-cli",
    name: "Gemini CLI",
    steps: [
      "Add IndiHunt MCP to Gemini CLI using the command below.",
    ],
    codeLabel: "Terminal Command",
    code: `gemini mcp add --transport http indihunt ${MCP_URL}`,
    testPrompt: "List all categories available on IndiHunt.",
  },
  {
    id: "vscode",
    name: "VS Code",
    steps: [
      "Open Command Palette (Ctrl/Cmd + Shift + P) → MCP: Add Server → HTTP.",
      "Or add the configuration below to your .vscode/mcp.json file.",
    ],
    codeLabel: ".vscode/mcp.json",
    code: JSON.stringify(
      {
        servers: {
          indihunt: {
            type: "http",
            url: MCP_URL,
          },
        },
      },
      null,
      2
    ),
    testPrompt: "Find alternatives to Notion on IndiHunt.",
  },
  {
    id: "cursor",
    name: "Cursor",
    steps: [
      "Open Cursor Settings → MCP → Add new global MCP server.",
      "Paste the JSON configuration below into ~/.cursor/mcp.json.",
    ],
    codeLabel: "~/.cursor/mcp.json",
    code: JSON.stringify(
      {
        mcpServers: {
          indihunt: {
            url: MCP_URL,
          },
        },
      },
      null,
      2
    ),
    testPrompt: "What developer tools are trending on IndiHunt?",
  },
  {
    id: "claude",
    name: "Claude",
    steps: [
      "Open Claude → Customize → Connectors → Add → Custom → Web.",
      "Name it IndiHunt and paste the Server URL below (no API key required).",
    ],
    codeLabel: "Server URL",
    code: MCP_URL,
    testPrompt: "What are the top AI agents on IndiHunt right now?",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    steps: [
      "Open ChatGPT Settings → Apps & Connectors → Create.",
      "Enter Name: IndiHunt, MCP Server URL: https://mcp.indihunt.in, and Authentication: None.",
    ],
    codeLabel: "Server URL",
    code: MCP_URL,
    testPrompt: "Search IndiHunt for free SaaS analytics tools.",
  },
  {
    id: "other",
    name: "Other / JSON",
    steps: [
      "Any MCP-compatible client supporting Streamable HTTP (JSON-RPC 2.0) can connect directly.",
    ],
    codeLabel: "MCP Config JSON",
    code: JSON.stringify(
      {
        mcpServers: {
          indihunt: {
            transport: "streamable-http",
            url: MCP_URL,
          },
        },
      },
      null,
      2
    ),
    testPrompt: "Call tools/list on IndiHunt MCP.",
  },
];

export default function McpServerPage() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string>("claude-code");

  const activeClient = CLIENT_GUIDES.find((c) => c.id === selectedClientId) || CLIENT_GUIDES[0];

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {}
  };

  return (
    <div className="min-h-screen bg-background text-foreground pt-[60px] sm:pt-[84px]">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-16">
        {/* ─── HERO ─── */}
        <section className="text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/25 bg-orange-500/10 px-3.5 py-1 text-xs font-semibold text-[#ff5733]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Model Context Protocol (MCP)</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground">
              Official IndiHunt MCP Server
            </h1>
            <p className="text-lg sm:text-xl font-medium text-muted-foreground">
              Discover and Research from Your AI Tools
            </p>
            <p className="max-w-2xl mx-auto text-sm sm:text-base text-muted-foreground leading-relaxed">
              Connect Claude, ChatGPT, Codex, Cursor, VS Code, and Gemini CLI to IndiHunt.
              Research new products, compare alternatives, and explore top launches directly
              from the AI assistants you already use.
            </p>
          </div>

          {/* Copy URL Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <div className="flex items-center justify-between gap-3 w-full sm:w-auto min-w-[300px] sm:min-w-[380px] rounded-2xl border border-border bg-card p-1.5 pl-4 shadow-xs">
              <code className="font-mono text-xs sm:text-sm text-foreground truncate">
                {MCP_URL}
              </code>
              <button
                type="button"
                onClick={() => copyText(MCP_URL, "hero-url")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5733] hover:bg-[#e64a19] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors shrink-0 cursor-pointer"
              >
                {copiedKey === "hero-url" ? (
                  <>
                    <Check className="w-4 h-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy URL
                  </>
                )}
              </button>
            </div>

            <a
              href="#install"
              className="inline-flex items-center justify-center rounded-2xl border border-border bg-card hover:bg-muted px-5 py-3 text-sm font-semibold text-foreground transition-colors w-full sm:w-auto"
            >
              Install guide
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>Streamable HTTP</span>
            <span>·</span>
            <span>Open Access</span>
            <span>·</span>
            <span>No API key</span>
            <span>·</span>
            <Link
              href="/llm.txt"
              target="_blank"
              className="underline underline-offset-4 hover:text-foreground inline-flex items-center gap-1"
            >
              View llm.txt <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </section>

        {/* ─── WHAT YOU CAN DO ─── */}
        <section className="space-y-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">What you can do</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Ask in plain language. Your AI assistant picks the right IndiHunt MCP tool automatically.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">Research and compare</h3>
              <p className="text-sm text-muted-foreground">
                Find startups among recent launches, read product profiles with makers, pricing, reviews, and alternatives.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RESEARCH_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => copyText(prompt, `res-${i}`)}
                  className="group flex items-start justify-between gap-3 rounded-2xl border border-border bg-card hover:border-orange-500/40 p-4 text-left transition-all cursor-pointer"
                >
                  <span className="text-sm text-foreground leading-relaxed">{prompt}</span>
                  {copiedKey === `res-${i}` ? (
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Copy className="w-4 h-4 text-muted-foreground group-hover:text-foreground shrink-0 mt-0.5" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">Discover what&apos;s new</h3>
              <p className="text-sm text-muted-foreground">
                Search launches, browse categories, and see what topped the leaderboard today, this week, or this month.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DISCOVER_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => copyText(prompt, `disc-${i}`)}
                  className="group flex items-start justify-between gap-3 rounded-2xl border border-border bg-card hover:border-orange-500/40 p-4 text-left transition-all cursor-pointer"
                >
                  <span className="text-sm text-foreground leading-relaxed">{prompt}</span>
                  {copiedKey === `disc-${i}` ? (
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <Copy className="w-4 h-4 text-muted-foreground group-hover:text-foreground shrink-0 mt-0.5" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ─── INSTALL ─── */}
        <section id="install" className="space-y-6 scroll-mt-24">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Install</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Pick your AI tool below to connect to IndiHunt MCP in seconds.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CLIENT_GUIDES.map((client) => {
              const active = client.id === selectedClientId;
              return (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => setSelectedClientId(client.id)}
                  className={`flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 transition-all cursor-pointer ${
                    active
                      ? "border-[#ff5733] bg-orange-500/[0.06] shadow-xs"
                      : "border-border bg-card hover:border-foreground/25"
                  }`}
                >
                  <ClientLogo id={client.id} name={client.name} className="w-9 h-9" />
                  <span className="text-xs sm:text-sm font-semibold text-foreground">
                    {client.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Client Guide Card */}
          <div className="rounded-3xl border border-border bg-card p-6 space-y-5">
            <div className="flex items-center gap-3">
              <ClientLogo id={activeClient.id} name={activeClient.name} className="w-8 h-8" />
              <h3 className="text-lg font-bold text-foreground">{activeClient.name}</h3>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {activeClient.codeLabel}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(activeClient.code, `code-${activeClient.id}`)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ff5733] hover:underline cursor-pointer"
                >
                  {copiedKey === `code-${activeClient.id}` ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-2xl border border-border bg-muted/50 p-4 font-mono text-xs sm:text-sm text-foreground">
                <code>{activeClient.code}</code>
              </pre>
            </div>

            <ol className="space-y-2 text-sm text-muted-foreground list-decimal list-inside">
              {activeClient.steps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>

            <div className="pt-2 border-t border-border text-xs sm:text-sm text-muted-foreground">
              <strong className="text-foreground">Check it works:</strong> ask{" "}
              <span className="italic">&ldquo;{activeClient.testPrompt}&rdquo;</span>
            </div>
          </div>
        </section>

        {/* ─── AVAILABLE TOOLS ─── */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Code2 className="w-5 h-5 text-[#ff5733]" />
            <h2 className="text-xl font-bold tracking-tight text-foreground">Available MCP Tools</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { name: "search_products", desc: "Search IndiHunt software by keyword, category, pricing type, or open-source status." },
              { name: "get_product", desc: "Fetch full product details, pricing, maker info, and reviews by slug." },
              { name: "get_top_products", desc: "Get top-ranked launches for today, this week, month, year, or all-time." },
              { name: "get_product_alternatives", desc: "Find competing and alternative tools in the same category." },
              { name: "compare_products", desc: "Compare 2 to 4 products side by side (pricing, upvotes, tags, open source)." },
              { name: "get_maker_profile", desc: "Get public profile, karma, streak, and launched products for any maker." },
              { name: "list_categories", desc: "List all official IndiHunt software categories and URLs." },
              { name: "whoami", desc: "Check the signed-in IndiHunt account and your managed launches (requires Bearer token)." },
              { name: "preview_or_submit_launch", desc: "Preview a new launch draft and submit only after explicit confirmation." },
              { name: "update_my_launch", desc: "Preview tagline, description, or schedule updates and apply after confirmation." },
            ].map((tool) => (
              <div key={tool.name} className="rounded-2xl border border-border bg-card p-4 space-y-1">
                <div className="flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-[#ff5733]" />
                  <code className="font-mono text-sm font-semibold text-foreground">{tool.name}</code>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground">{tool.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── QUESTIONS / FAQ ─── */}
        <section className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Questions</h2>
            <p className="text-sm text-muted-foreground">
              Everything you need to know about connecting AI assistants to IndiHunt.
            </p>
          </div>
          <div className="divide-y divide-border rounded-3xl border border-border bg-card">
            {[
              {
                q: "What is the IndiHunt MCP server?",
                a: "The IndiHunt MCP server connects AI tools like Claude, ChatGPT, and Cursor to IndiHunt through the Model Context Protocol. Your assistant can search and compare products, read reviews, check daily/weekly/monthly/yearly leaderboards, and prepare and submit your launch.",
              },
              {
                q: "Can I launch my product from my AI assistant?",
                a: "Yes. When signed in with your IndiHunt access token, your assistant can start a draft, validate required details, and preview the launch. After you explicitly confirm, it submits the launch. You can also edit a submitted launch or reschedule it to another day.",
              },
              {
                q: "Will my assistant submit or change anything without asking?",
                a: "No. Submitting, editing, and rescheduling each default to preview mode and return the exact proposed change first. The server instructs your assistant to show you that preview and wait for your confirmation before applying any change.",
              },
              {
                q: "What product data can my assistant see?",
                a: "Product profiles with makers, categories, pricing type, open-source status, upvotes, and recent user reviews; alternatives; side-by-side product comparisons; maker profiles; and leaderboards for any day, week, month, or year.",
              },
              {
                q: "What can it access in my account?",
                a: "Only your profile and the drafts or launches you own as a maker (enforced by your personal Bearer token and Row-Level Security). Public product search, reviews, comparisons, and leaderboards use public IndiHunt catalog data.",
              },
            ].map((item) => (
              <div key={item.q} className="p-6 space-y-2">
                <h3 className="text-base font-semibold text-foreground">{item.q}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
