import { NextRequest, NextResponse } from "next/server";
import { GeminiConfigError, generateGroundedAnswer } from "@/lib/gemini";
import { assistantRequestSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const rawKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GEMINI_KEY;
  const configured = Boolean(rawKey?.trim().replace(/^["']|["']$/g, ""));
  return NextResponse.json({ configured });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const parsed = assistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid assistant request payload.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const { answer, model } = await generateGroundedAnswer(parsed.data);
    return NextResponse.json({ answer, model }, { status: 200 });
  } catch (error) {
    if (error instanceof GeminiConfigError) {
      return NextResponse.json(
        {
          error: error.message,
          code: "MISSING_API_KEY",
        },
        { status: 503 }
      );
    }

    const message =
      error instanceof Error ? error.message : "Failed to generate assistant response.";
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

    return NextResponse.json(
      {
        error: userFacingError,
        details: message,
      },
      { status: isRateLimit ? 429 : isHighDemand ? 503 : 502 }
    );
  }
}
