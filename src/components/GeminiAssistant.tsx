"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  Loader2,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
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
}: GeminiAssistantProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeModel, setActiveModel] = useState<string | null>(null);
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(
    null
  );

  const scrollRef = useRef<HTMLDivElement>(null);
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
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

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
        }),
      });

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
    <section
      id="assistant"
      aria-labelledby="assistant-heading"
      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:sticky lg:top-20"
    >
      {/* Compact Navy Header */}
      <div className="border-b border-slate-800 bg-[#071426] px-5 py-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare
              className="h-4 w-4 text-cyan-400"
              aria-hidden="true"
            />
            <h2 id="assistant-heading" className="text-sm font-bold">
              AirAware Assistant
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                aria-label="Clear conversation"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[10px] font-medium text-slate-200">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  serverConfigured === false
                    ? "bg-amber-400"
                    : serverConfigured === true
                      ? "bg-emerald-400"
                      : "bg-cyan-400"
                }`}
                aria-hidden="true"
              />
              {activeModel ?? scaleMeta.name}
            </span>
          </div>
        </div>
        <p className="mt-1 text-[11px] text-slate-300">
          Grounded exclusively in {location.name}&apos;s live forecast ({scaleMeta.name}).
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 p-4 sm:p-5">
        {serverConfigured === false && (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-900"
          >
            <strong>Setup note:</strong> Server key{" "}
            <code className="font-mono font-semibold">GEMINI_API_KEY</code> is
            not detected yet. If you added it on Vercel, click{" "}
            <strong>Redeploy</strong> on your deployment.
          </div>
        )}

        {/* Conversation Transcript */}
        <div
          ref={scrollRef}
          aria-live="polite"
          className="h-72 space-y-3 overflow-y-auto rounded-xl border border-slate-200/80 bg-[#F6F8FB] p-3.5 sm:h-80"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-between">
              <div className="space-y-1.5 pt-2">
                <p className="text-xs font-semibold text-slate-800">
                  Ask about {location.name}&apos;s air quality
                </p>
                <p className="text-xs leading-relaxed text-slate-500">
                  Answers use only the real Open-Meteo readings and forecast loaded on this page. Missing readings are reported transparently.
                </p>
              </div>

              <div className="space-y-1.5 pt-3">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Suggested questions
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

          {loading && (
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
            className="flex flex-col gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
          >
            <div className="flex items-start gap-2">
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <span className="leading-relaxed font-medium">{error}</span>
            </div>
            {error.includes("GEMINI_API_KEY") && (
              <div className="rounded-lg border border-rose-200 bg-white p-2.5 text-[11px] text-slate-700">
                Ensure <code className="font-mono font-semibold">GEMINI_API_KEY</code> is checked for{" "}
                <strong>Production</strong> in Vercel Environment Variables, then click{" "}
                <strong>Redeploy</strong> on your deployment.
              </div>
            )}
          </div>
        )}

        {/* Input bar */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <label htmlFor="assistant-question-input" className="sr-only">
            Ask AirAware Assistant
          </label>
          <input
            id="assistant-question-input"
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
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 disabled:bg-slate-100"
          />
          <button
            type="submit"
            aria-label="Send question"
            disabled={!summary || loading || input.trim().length < 2}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#071426] text-white transition hover:bg-cyan-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        {/* Disclaimer */}
        <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
          <ShieldAlert
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <p>
            Informational only (modeled Open-Meteo/CAMS forecast, not direct measurement or medical diagnosis). Seek urgent care for severe breathing symptoms or chest pain.
          </p>
        </div>
      </div>
    </section>
  );
}
