import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const ttsSchema = z.object({
  text: z.string().min(1).max(2000),
});

/**
 * Optional neural TTS endpoint.
 * If OPENAI_API_KEY or ELEVENLABS_API_KEY is configured in the environment,
 * it synthesizes fluent neural audio server-side. Otherwise it returns
 * { available: false } so the client seamlessly uses the best browser voice.
 */
export async function GET() {
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  const hasElevenLabs = Boolean(process.env.ELEVENLABS_API_KEY);
  return NextResponse.json({
    available: hasOpenAI || hasElevenLabs,
    provider: hasElevenLabs
      ? "elevenlabs"
      : hasOpenAI
        ? "openai"
        : "browser-natural",
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = ttsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid text" }, { status: 400 });
  }

  const elevenKey = process.env.ELEVENLABS_API_KEY;
  const openAiKey = process.env.OPENAI_API_KEY;

  if (elevenKey) {
    const voiceId = process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM";
    const resp = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": elevenKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: parsed.data.text,
          model_id: "eleven_turbo_v2_5",
        }),
      }
    );
    if (!resp.ok) {
      return NextResponse.json(
        { available: false, fallback: "browser-natural" },
        { status: 502 }
      );
    }
    const audio = await resp.arrayBuffer();
    return new NextResponse(audio, {
      headers: { "Content-Type": "audio/mpeg" },
    });
  }

  if (openAiKey) {
    const resp = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini-tts",
        voice: process.env.OPENAI_TTS_VOICE || "coral",
        input: parsed.data.text,
      }),
    });
    if (!resp.ok) {
      return NextResponse.json(
        { available: false, fallback: "browser-natural" },
        { status: 502 }
      );
    }
    const audio = await resp.arrayBuffer();
    return new NextResponse(audio, {
      headers: { "Content-Type": "audio/mpeg" },
    });
  }

  return NextResponse.json({
    available: false,
    fallback: "browser-natural",
    message:
      "Using best built-in natural browser voice. Set OPENAI_API_KEY or ELEVENLABS_API_KEY to enable cloud neural narration.",
  });
}
