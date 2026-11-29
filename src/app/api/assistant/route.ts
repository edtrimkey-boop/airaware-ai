import { NextRequest, NextResponse } from "next/server";
import {
  GeminiConfigError,
  generateGroundedAnswer,
  isGeminiConfigured,
  streamGroundedAnswer,
} from "../../../lib/gemini";
import { assistantRequestSchema } from "../../../lib/validation";

export const dynamic = "force-dynamic";

function classifyAssistantError(error: unknown): {
  status: number;
  error: string;
  code?: string;
  details?: string;
} {
  if (error instanceof GeminiConfigError) {
    return {
      status: 503,
      error: error.message,
      code: "MISSING_API_KEY",
    };
  }

  const message =
    error instanceof Error
      ? error.message
      : "Failed to generate assistant response.";
  const lower = message.toLowerCase();
  const isRateLimit =
    lower.includes("429") || lower.includes("quota") || lower.includes("rate");
  const isHighDemand =
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("unavailable");
  const isInvalidKey =
    lower.includes("api_key_invalid") || lower.includes("invalid api key");

  let userFacingError =
    "Unable to generate a response from Gemini right now. Please try again shortly.";

  if (isRateLimit) {
    userFacingError =
      "Gemini API rate limit reached on the free tier. Please wait a moment and try again.";
  } else if (isHighDemand) {
    userFacingError =
      "Gemini models are temporarily experiencing high demand on Google AI Studio. Please try again in a few moments.";
  } else if (isInvalidKey) {
    userFacingError =
      "The configured GEMINI_API_KEY was rejected by Google AI Studio. Please verify the key in .env.local.";
  }

  return {
    status: isRateLimit ? 429 : isHighDemand ? 503 : 502,
    error: userFacingError,
    details: message,
  };
}

/**
 * Lightweight health check indicating whether a server-side Gemini key is present.
 */
export async function GET() {
  return NextResponse.json({ configured: isGeminiConfigured() });
}

const MAX_PAYLOAD_BYTES = 65_536;

export async function POST(request: NextRequest) {
  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Unable to read request body." },
      { status: 400 }
    );
  }

  if (rawText.length > MAX_PAYLOAD_BYTES) {
    return NextResponse.json(
      { error: "Request payload exceeds maximum allowed size." },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = assistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Invalid assistant request payload.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  if (parsed.data.stream) {
    const encoder = new TextEncoder();
    const generator = streamGroundedAnswer(parsed.data);

    // Pull the first event before creating the HTTP 200 stream so config/auth errors return proper HTTP status codes
    let firstResult: IteratorResult<
      { type: "delta"; text: string } | { type: "done"; model: string }
    >;
    try {
      firstResult = await generator.next();
    } catch (error) {
      const mapped = classifyAssistantError(error);
      return NextResponse.json(
        {
          error: mapped.error,
          ...(mapped.code ? { code: mapped.code } : {}),
          ...(mapped.details ? { details: mapped.details } : {}),
        },
        { status: mapped.status }
      );
    }

    const readable = new ReadableStream({
      async start(controller) {
        try {
          if (!firstResult.done) {
            controller.enqueue(
              encoder.encode(`${JSON.stringify(firstResult.value)}\n`)
            );
          }
          for await (const chunk of generator) {
            controller.enqueue(encoder.encode(`${JSON.stringify(chunk)}\n`));
          }
        } catch (error) {
          const mapped = classifyAssistantError(error);
          controller.enqueue(
            encoder.encode(
              `${JSON.stringify({ type: "error", error: mapped.error })}\n`
            )
          );
        } finally {
          controller.close();
        }
      },
    });

    return new NextResponse(readable, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  }

  try {
    const { answer, model } = await generateGroundedAnswer(parsed.data);
    return NextResponse.json({ answer, model }, { status: 200 });
  } catch (error) {
    const mapped = classifyAssistantError(error);
    return NextResponse.json(
      {
        error: mapped.error,
        ...(mapped.code ? { code: mapped.code } : {}),
        ...(mapped.details ? { details: mapped.details } : {}),
      },
      { status: mapped.status }
    );
  }
}
