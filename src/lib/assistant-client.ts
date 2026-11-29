import type {
  AirQualitySummary,
  AqiScale,
  AssistantMessage,
  GeoLocation,
} from "./types";

export type AssistantStreamEvent =
  | { type: "delta"; text: string }
  | { type: "done"; model: string }
  | { type: "error"; error: string };

interface AskAssistantParams {
  question: string;
  scale: AqiScale;
  location: GeoLocation;
  summary: AirQualitySummary;
  history: AssistantMessage[];
  onDelta: (text: string) => void;
  onDone: (model: string) => void;
  onError: (message: string) => void;
}

function parseNdjsonLine(
  line: string,
  callbacks: Pick<AskAssistantParams, "onDelta" | "onDone" | "onError">
) {
  const cleaned = line.trim();
  if (!cleaned) return;
  try {
    const event = JSON.parse(cleaned) as AssistantStreamEvent;
    if (event.type === "delta") callbacks.onDelta(event.text);
    else if (event.type === "done") callbacks.onDone(event.model);
    else if (event.type === "error") callbacks.onError(event.error);
  } catch {
    // Ignore malformed partial lines
  }
}

/**
 * Queries `/api/assistant` with NDJSON streaming and falls back cleanly to JSON.
 */
export async function streamAssistantQuestion(
  params: AskAssistantParams
): Promise<void> {
  const res = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question: params.question,
      scale: params.scale,
      location: params.location,
      summary: params.summary,
      history: params.history,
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
      for (const line of lines) parseNdjsonLine(line, params);
    }
    parseNdjsonLine(buffer, params);
    return;
  }

  const data = (await res.json()) as {
    answer?: string;
    model?: string;
    error?: string;
  };
  if (!res.ok || !data.answer) {
    params.onError(data.error ?? "Assistant request failed.");
    return;
  }

  params.onDelta(data.answer);
  params.onDone(data.model ?? "gemini-flash");
}
