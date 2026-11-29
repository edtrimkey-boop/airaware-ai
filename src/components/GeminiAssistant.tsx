"use client";

import { useState } from "react";
import {
  AlertCircle,
  Bot,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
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
  "Is it safe for children or older adults to spend time outside today?",
  "When is the best window to open windows for fresh air?",
  "What does the 5-day outlook look like for winter smog?",
  "How can we reduce indoor PM2.5 and cooking smoke tonight?",
];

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

  const scaleMeta = SCALE_METADATA[scale];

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
        setActiveModel(data.model ?? null);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.answer! },
        ]);
      }
    } catch {
      setError("Network error while contacting the AirAware AI Assistant.");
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
      className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Navy header bar */}
      <div className="bg-[#071426] px-6 py-5 text-white sm:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Grounded Gemini AI Assistant</span>
            </div>
            <h2 id="assistant-heading" className="mt-1 text-xl font-bold">
              Ask About {location.name}&apos;s Air &amp; Daily Plans
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-medium text-cyan-200">
              Grounded in {scaleMeta.name}
            </span>
            {activeModel && (
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300">
                {activeModel}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4 p-6 sm:p-8">
        {/* Starter prompts */}
        <div className="flex flex-wrap gap-2">
          {STARTER_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={!summary || loading}
              onClick={() => void askAssistant(q)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:border-cyan-400 hover:bg-cyan-50/60 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Conversation transcript */}
        <div
          aria-live="polite"
          className="max-h-96 min-h-[180px] space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Bot className="h-8 w-8 text-cyan-700" aria-hidden="true" />
              <p className="mt-2 max-w-md text-sm font-medium text-slate-700">
                Ask any practical question about {location.name}&apos;s current readings, 24-hour smog curve, or indoor protection.
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Responses use only the live Open-Meteo forecast loaded above—never invented measurements.
              </p>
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
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-[#071426] text-white"
                      : "border border-slate-200 bg-white text-slate-800 shadow-xs"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-700" aria-hidden="true" />
              <span>Analyzing {location.name}&apos;s forecast data...</span>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span className="leading-relaxed font-medium">{error}</span>
            </div>
            {error.includes("GEMINI_API_KEY") && (
              <div className="mt-1 rounded-lg border border-rose-300/80 bg-white/80 p-3 text-[11px] text-slate-700">
                <p className="font-semibold text-slate-900">How to fix in Vercel:</p>
                <ol className="mt-1 list-decimal list-inside space-y-1">
                  <li>In your Vercel Dashboard, go to <strong>Settings &rarr; Environment Variables</strong>.</li>
                  <li>Confirm the key name is <code className="font-mono font-semibold text-rose-700">GEMINI_API_KEY</code> and that the <strong>Production</strong> environment box is checked.</li>
                  <li><strong>Crucial step:</strong> Environment variables are only injected into builds. Go to your project&apos;s <strong>Deployments</strong> tab, click the <strong>&hellip;</strong> menu on your current deployment, and click <strong>Redeploy</strong>.</li>
                </ol>
              </div>
            )}
          </div>
        )}

        {/* Input form */}
        <form onSubmit={handleSubmit} className="flex gap-2">
          <label htmlFor="assistant-question-input" className="sr-only">
            Ask AirAware AI a question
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
                ? `Ask about ${location.name}'s air quality, commute, or ventilation...`
                : "Waiting for forecast data..."
            }
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 disabled:bg-slate-100"
          />
          <button
            type="submit"
            disabled={!summary || loading || input.trim().length < 2}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>

        {/* Medical / emergency disclaimer */}
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <p>
            <strong>Medical &amp; Data Disclaimer:</strong> AirAware AI provides informational guidance based on regional Open-Meteo / CAMS air-quality forecasts and does not measure air directly or provide medical diagnosis. If anyone experiences severe shortness of breath, chest pain, or an acute asthma attack, seek emergency medical care immediately.
          </p>
        </div>
      </div>
    </section>
  );
}
