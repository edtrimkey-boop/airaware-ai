"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  Loader2,
  Maximize2,
  MessageSquare,
  Minimize2,
  RotateCcw,
  ShieldAlert,
  X,
} from "lucide-react";
import { SCALE_METADATA } from "@/lib/aqi";
import type {
  AirQualitySummary,
  AqiScale,
  AssistantMessage,
  GeoLocation,
} from "@/lib/types";

interface GeminiAssistantProps {
  location: GeoLocation;
  summary: AirQualitySummary | null;
  scale: AqiScale;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const STARTER_QUESTIONS = [
  "Is it safe for children to play outside today?",
  "Best time to open windows for fresh air?",
  "What does the 5-day smog outlook look like?",
  "How to reduce indoor cooking smoke tonight?",
];

/**
 * Safely renders inline **bold** segments without using dangerouslySetInnerHTML.
 */
function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-slate-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function FormattedAssistantText({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-slate-800">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }
        if (/^[-*•]\s+/.test(line)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-700" />
              <span>{renderInlineFormatting(line.replace(/^[-*•]\s+/, ""))}</span>
            </div>
          );
        }
        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="shrink-0 font-mono text-[11px] font-semibold text-cyan-800">
                {numMatch[1]}
              </span>
              <span>{renderInlineFormatting(numMatch[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export function GeminiAssistant({
  location,
  summary,
  scale,
  isOpen,
  onOpenChange,
}: GeminiAssistantProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeModel, setActiveModel] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(
    null
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scaleMeta = SCALE_METADATA[scale];

  useEffect(() => {
    let active = true;
    fetch("/api/assistant")
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        if (active && typeof data.configured === "boolean") {
          setServerConfigured(data.configured);
        }
      })
      .catch(() => {
        // Ignore silent status check errors
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, isOpen]);

  const askAssistant = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || !summary || loading) return;

    setError(null);
    const nextHistory: AssistantMessage[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          scale,
          location,
          summary,
          history: messages.slice(-6),
          stream: true,
        }),
      });

      const contentType = res.headers.get("content-type") ?? "";

      if (res.ok && contentType.includes("application/x-ndjson") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const cleaned = line.trim();
            if (!cleaned) continue;
            const event = JSON.parse(cleaned) as
              | { type: "delta"; text: string }
              | { type: "done"; model: string }
              | { type: "error"; error: string };

            if (event.type === "delta") {
              const deltaText = event.text;
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  const copy = [...prev];
                  copy[copy.length - 1] = {
                    role: "assistant",
                    content: last.content + deltaText,
                  };
                  return copy;
                }
                return [...prev, { role: "assistant", content: deltaText }];
              });
            } else if (event.type === "done") {
              setServerConfigured(true);
              setActiveModel(event.model);
            } else if (event.type === "error") {
              setError(event.error);
            }
          }
        }
      } else {
        const data = (await res.json()) as {
          answer?: string;
          model?: string;
          error?: string;
        };

        if (!res.ok || !data.answer) {
          setError(data.error ?? "Assistant request failed.");
        } else {
          setServerConfigured(true);
          setActiveModel(data.model ?? null);
          setMessages((prev) => [
            ...prev,
            { role: "assistant", content: data.answer! },
          ]);
        }
      }
    } catch {
      setError("Network error while contacting AirAware Assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askAssistant(input);
  };

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col items-end md:bottom-6 md:right-6">
      {/* Floating Dialog Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="floating-assistant-heading"
          className={`mb-3 flex flex-col overflow-hidden rounded-2xl border border-slate-300/90 bg-white shadow-2xl transition-all ${
            expanded
              ? "h-[min(82vh,680px)] w-[calc(100vw-2rem)] sm:w-[520px]"
              : "h-[min(74vh,560px)] w-[calc(100vw-2rem)] sm:w-[410px]"
          }`}
        >
          {/* Compact Navy Header */}
          <div className="shrink-0 border-b border-slate-800 bg-[#071426] px-4 py-3 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <MessageSquare
                  className="h-4 w-4 shrink-0 text-cyan-400"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2
                    id="floating-assistant-heading"
                    className="truncate text-sm font-bold"
                  >
                    AirAware Assistant
                  </h2>
                  <p className="truncate text-[11px] text-slate-300">
                    {location.name} · {activeModel ?? scaleMeta.name}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setError(null);
                    }}
                    aria-label="Reset conversation"
                    title="Reset conversation"
                    className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  aria-label={expanded ? "Shrink assistant" : "Expand assistant"}
                  title={expanded ? "Compact view" : "Expand view"}
                  className="hidden rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:inline-flex"
                >
                  {expanded ? (
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close assistant"
                  title="Close (Esc)"
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {serverConfigured === false && (
            <div
              role="status"
              className="shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-2 text-[11px] text-amber-900"
            >
              <strong>Setup note:</strong> Server key{" "}
              <code className="font-mono font-semibold">GEMINI_API_KEY</code> is
              not detected yet. Redeploy in Vercel after adding it.
            </div>
          )}

          {/* Scrollable Conversation Area */}
          <div
            ref={scrollRef}
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto bg-[#F6F8FB] p-3.5"
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col justify-between">
                <div className="space-y-1.5 pt-1">
                  <p className="text-xs font-semibold text-slate-800">
                    Grounded in live forecast data for {location.name}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-500">
                    Ask about outdoor timing, children&apos;s play, ventilation, or pollutant trends. Missing readings are never invented.
                  </p>
                </div>

                <div className="space-y-1.5 pt-3">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Quick prompts
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {STARTER_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={!summary || loading}
                        onClick={() => void askAssistant(q)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-cyan-400 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:opacity-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={`${msg.role}-${idx}`}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3.5 py-2.5 ${
                      msg.role === "user"
                        ? "bg-[#071426] text-xs leading-relaxed text-white"
                        : "border border-slate-200/90 bg-white shadow-2xs"
                    }`}
                  >
                    {msg.role === "user" ? (
                      msg.content
                    ) : (
                      <FormattedAssistantText content={msg.content} />
                    )}
                  </div>
                </div>
              ))
            )}

            {loading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex items-center gap-2 px-1 text-xs text-slate-500">
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-cyan-700"
                  aria-hidden="true"
                />
                <span>Analyzing {location.name}&apos;s forecast...</span>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="shrink-0 border-t border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
            >
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600"
                  aria-hidden="true"
                />
                <span className="leading-relaxed font-medium">{error}</span>
              </div>
            </div>
          )}

          {/* Input + Disclaimer Footer */}
          <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white p-3">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <label htmlFor="floating-assistant-input" className="sr-only">
                Ask AirAware Assistant
              </label>
              <input
                ref={inputRef}
                id="floating-assistant-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={!summary || loading}
                maxLength={800}
                placeholder={
                  summary
                    ? `Ask about ${location.name}...`
                    : "Loading forecast..."
                }
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 disabled:bg-slate-100"
              />
              <button
                type="submit"
                aria-label="Send question"
                disabled={!summary || loading || input.trim().length < 2}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#071426] text-white transition hover:bg-cyan-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="flex items-start gap-1.5 text-[10px] leading-snug text-slate-500">
              <ShieldAlert
                className="mt-0.5 h-3 w-3 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <p>
                Modeled Open-Meteo/CAMS guidance only; not medical diagnosis. Seek urgent care for severe breathing distress or chest pain.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Floating Launcher Pill */}
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={
          isOpen ? "Minimize AirAware Assistant" : "Open AirAware Assistant"
        }
        onClick={() => onOpenChange(!isOpen)}
        className="group inline-flex items-center gap-2.5 rounded-full border border-slate-700/90 bg-[#071426] px-4 py-3 text-xs font-semibold text-white shadow-xl transition hover:-translate-y-0.5 hover:border-cyan-400/70 hover:bg-[#0B1E36] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        <span className="relative flex h-2 w-2">
          <span
            className={`inline-flex h-2 w-2 rounded-full ${
              serverConfigured === false ? "bg-amber-400" : "bg-cyan-400"
            }`}
          />
        </span>
        <MessageSquare
          className="h-4 w-4 text-cyan-400 transition-transform group-hover:scale-105"
          aria-hidden="true"
        />
        <span>{isOpen ? "Hide Assistant" : "Ask AirAware AI"}</span>
      </button>
    </div>
  );
}
