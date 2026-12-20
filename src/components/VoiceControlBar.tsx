"use client";

import { useEffect, useRef, useState } from "react";
import {
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Sparkles,
  Settings2,
} from "lucide-react";
import {
  matchVoiceCommand,
  pickBestVoice,
  sortEnglishVoices,
  type VoiceCommand,
} from "@/lib/voice";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export function VoiceControlBar({
  narrationText,
  onCommand,
  autoNarrateKey,
}: {
  narrationText: string;
  onCommand?: (cmd: VoiceCommand, rawTranscript: string) => void;
  autoNarrateKey?: string;
}) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [rate, setRate] = useState<number>(1.0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoNarrate, setAutoNarrate] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [lastHeard, setLastHeard] = useState<string>("");
  const [showSettings, setShowSettings] = useState(false);
  const [cloudProvider, setCloudProvider] = useState<string>("browser-natural");

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onCommandRef = useRef(onCommand);
  useEffect(() => {
    onCommandRef.current = onCommand;
  }, [onCommand]);

  useEffect(() => {
    fetch("/api/tts")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.provider) setCloudProvider(d.provider);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const all = synth.getVoices();
      const sorted = sortEnglishVoices(all);
      setVoices(sorted);
      const best = pickBestVoice(all);
      if (best) {
        setSelectedVoiceURI((prev) => prev || best.voiceURI);
      }
    };

    loadVoices();
    synth.onvoiceschanged = loadVoices;
    return () => {
      synth.onvoiceschanged = null;
      synth.cancel();
    };
  }, []);

  function stopSpeaking() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  async function speakText(text: string) {
    if (!text.trim()) return;
    stopSpeaking();

    // Try cloud neural TTS if configured server-side
    if (cloudProvider !== "browser-natural") {
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: text.slice(0, 1900) }),
        });
        const contentType = res.headers.get("content-type") || "";
        if (res.ok && contentType.includes("audio/")) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audio.playbackRate = rate;
          audioRef.current = audio;
          setIsSpeaking(true);
          audio.onended = () => {
            setIsSpeaking(false);
            URL.revokeObjectURL(url);
          };
          await audio.play();
          return;
        }
      } catch {
        // Gracefully fall back to browser voice
      }
    }

    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const utter = new SpeechSynthesisUtterance(text);
    const chosen =
      voices.find((v) => v.voiceURI === selectedVoiceURI) ??
      pickBestVoice(synth.getVoices());
    if (chosen) utter.voice = chosen;
    utter.rate = rate;
    utter.pitch = 1.0;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    synth.speak(utter);
  }

  // Optional auto-narrate when switching scenarios/modules
  useEffect(() => {
    if (autoNarrate && autoNarrateKey && narrationText) {
      const id = window.setTimeout(() => {
        void speakText(narrationText);
      }, 150);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoNarrateKey, autoNarrate]);

  function toggleListening() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setLastHeard("Voice input requires Chrome / Edge");
      return;
    }

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (event) => {
      const idx = event.results.length - 1;
      const transcript = event.results[idx]?.[0]?.transcript || "";
      setLastHeard(`"${transcript.trim()}"`);
      const cmd = matchVoiceCommand(transcript);
      if (cmd === "narrate") {
        void speakText(narrationText);
      } else if (cmd === "stop") {
        stopSpeaking();
      } else if (cmd && onCommandRef.current) {
        onCommandRef.current(cmd, transcript);
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
    setLastHeard("Listening for commands...");
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              isSpeaking ? stopSpeaking() : void speakText(narrationText)
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              isSpeaking
                ? "bg-rose-600 hover:bg-rose-500 text-white"
                : "bg-cyan-600 hover:bg-cyan-500 text-white"
            }`}
          >
            {isSpeaking ? (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                Stop Narration
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                Narrate Aloud
              </>
            )}
          </button>

          <button
            type="button"
            onClick={toggleListening}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
              isListening
                ? "bg-emerald-500/20 border-emerald-400 text-emerald-300 animate-pulse"
                : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
            }`}
          >
            {isListening ? (
              <>
                <Mic className="h-3.5 w-3.5" />
                Voice Active
              </>
            ) : (
              <>
                <MicOff className="h-3.5 w-3.5" />
                Voice Commands
              </>
            )}
          </button>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none pl-1">
            <input
              type="checkbox"
              checked={autoNarrate}
              onChange={(e) => setAutoNarrate(e.target.checked)}
              className="rounded border-slate-700 accent-emerald-500"
            />
            Auto-narrate
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Sparkles className="h-3 w-3 text-cyan-400" />
            {cloudProvider === "browser-natural"
              ? "Best Natural Voice"
              : `Neural TTS (${cloudProvider})`}
          </span>
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 cursor-pointer"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Voice
          </button>
        </div>
      </div>

      {(lastHeard || isListening) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 bg-slate-950/70 rounded-lg px-3 py-1.5 border border-slate-800">
          <span>
            <strong className="text-emerald-400">Mic:</strong> {lastHeard}
          </span>
          <span className="text-slate-500">
            Try: &ldquo;report phish&rdquo;, &ldquo;mark safe&rdquo;,
            &ldquo;inspect headers&rdquo;, &ldquo;next&rdquo;,
            &ldquo;read&rdquo;
          </span>
        </div>
      )}

      {showSettings && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">
              Preferred Fluent Voice
            </label>
            <select
              value={selectedVoiceURI}
              onChange={(e) => setSelectedVoiceURI(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
            >
              {voices.length === 0 && (
                <option value="">Default System Voice</option>
              )}
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">
              Narration Speed: {rate.toFixed(2)}x
            </label>
            <input
              type="range"
              min="0.75"
              max="1.4"
              step="0.05"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full accent-cyan-500"
            />
          </div>
        </div>
      )}
    </div>
  );
}
