"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type ResponseLevel = "short" | "medium" | "detailed";
type NotebookMode = "category" | "general";
type KnowledgeMode = "notes_only" | "notes_plus_web";
type ExportFormat = "txt" | "mp4";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export default function HomePage() {
  const [userId, setUserId] = useState<number>(1);
  const [categoryId, setCategoryId] = useState<number>(1);
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [lastTranscript, setLastTranscript] = useState("");
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [wakeKeyword, setWakeKeyword] = useState("assistant");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("txt");
  const [exporting, setExporting] = useState(false);

  const [aiEnabled, setAiEnabled] = useState(true);
  const [responseLevel, setResponseLevel] = useState<ResponseLevel>("medium");
  const [notebookMode, setNotebookMode] = useState<NotebookMode>("category");
  const [knowledgeMode, setKnowledgeMode] = useState<KnowledgeMode>("notes_only");
  useEffect(() => {
    const run = async () => {
      const res = await fetch(`${API_BASE}/api/dev/bootstrap`, { method: "POST" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.user_id) {
        setUserId(data.user_id);
        localStorage.setItem("userId", String(data.user_id));
      }
      if (data.category_id) {
        setCategoryId(data.category_id);
        localStorage.setItem("categoryId", String(data.category_id));
      }
    };
    run();
  }, []);

  useEffect(() => {
    const storedUserId = localStorage.getItem("userId");
    const storedCategoryId = localStorage.getItem("categoryId");
    const storedWakeKeyword = localStorage.getItem("wakeKeyword");
    const storedAiEnabled = localStorage.getItem("aiEnabled");
    const storedAutoSpeak = localStorage.getItem("autoSpeak");
    const storedResponseLevel = localStorage.getItem("responseLevel");
    const storedNotebookMode = localStorage.getItem("notebookMode");
    const storedKnowledgeMode = localStorage.getItem("knowledgeMode");
    const storedExportFormat = localStorage.getItem("exportFormat");

    if (storedUserId) setUserId(Number(storedUserId));
    if (storedCategoryId) setCategoryId(Number(storedCategoryId));
    if (storedWakeKeyword) setWakeKeyword(storedWakeKeyword);
    if (storedAiEnabled) setAiEnabled(storedAiEnabled === "true");
    if (storedAutoSpeak) setAutoSpeak(storedAutoSpeak === "true");
    if (storedResponseLevel) setResponseLevel(storedResponseLevel as ResponseLevel);
    if (storedNotebookMode) setNotebookMode(storedNotebookMode as NotebookMode);
    if (storedKnowledgeMode) setKnowledgeMode(storedKnowledgeMode as KnowledgeMode);
    if (storedExportFormat) setExportFormat(storedExportFormat as ExportFormat);

    const savedTheme = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initialDark = savedTheme ? savedTheme === "dark" : prefersDark;
    document.documentElement.classList.toggle("dark", initialDark);
  }, []);

  const ask = async () => {
    if (!aiEnabled) {
      setError("AI mode is off. Turn it on in settings.");
      return;
    }
    setLoading(true);
    setError("");
    setAnswer("");
    try {
      const res = await fetch(`${API_BASE}/api/ai/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          text,
          selected_category_id: notebookMode === "category" ? categoryId : null,
          response_level: responseLevel,
          notebook_mode: notebookMode,
          knowledge_mode: knowledgeMode
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Request failed.");
      } else {
        setAnswer(data.answer);
      }
    } finally {
      setLoading(false);
    }
  };

  const speak = (message: string) => {
    if (!autoSpeak || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "en-US";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const askFromInput = async (inputText: string) => {
    setText(inputText);
    setLoading(true);
    setError("");
    setAnswer("");
    try {
      const res = await fetch(`${API_BASE}/api/ai/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          text: inputText,
          selected_category_id: notebookMode === "category" ? categoryId : null,
          response_level: responseLevel,
          notebook_mode: notebookMode,
          knowledge_mode: knowledgeMode
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Request failed.");
      } else {
        setAnswer(data.answer);
        speak(data.answer);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceStart = () => {
    if (!aiEnabled) {
      setError("AI mode is off. Turn it on in settings.");
      return;
    }
    const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionApi) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognitionApi();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListening(true);
    setError("");

    recognition.onresult = async (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0][0].transcript.trim();
      setLastTranscript(transcript);

      const lower = transcript.toLowerCase();
      const keyword = wakeKeyword.trim().toLowerCase();
      const hasKeywordPrefix = keyword && (lower.startsWith(`${keyword} `) || lower === keyword);
      const cleaned = hasKeywordPrefix ? transcript.replace(new RegExp(`^${keyword}\\s*`, "i"), "").trim() : transcript;
      const finalInput = cleaned || "Please help me with my notes.";
      await askFromInput(finalInput);
    };

    recognition.onerror = () => {
      setListening(false);
      setError("Could not capture voice. Please try again.");
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  };

  const quickPrompts = [
    "Summarize my selected category notes",
    "Give me 3 key actions from my notes",
    "What are the main ideas in my notes?"
  ];

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wrapLines = (ctx: CanvasRenderingContext2D, textValue: string, maxWidth: number): string[] => {
    const words = textValue.split(" ");
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines.slice(0, 14);
  };

  const createMp4FromText = (content: string) =>
    new Promise<Blob>((resolve, reject) => {
      if (typeof MediaRecorder === "undefined") {
        reject(new Error("MediaRecorder is unavailable."));
        return;
      }
      const mimeType = "video/mp4";
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        reject(new Error("MP4 export is not supported in this browser."));
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1080;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Cannot initialize canvas."));
        return;
      }

      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#F9FAFB";
      ctx.font = "bold 52px sans-serif";
      ctx.fillText("AI Response", 80, 130);
      ctx.font = "36px sans-serif";
      const lines = wrapLines(ctx, content, 920);
      lines.forEach((line, i) => ctx.fillText(line, 80, 230 + i * 56));

      const stream = canvas.captureStream(1);
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = () => reject(new Error("Failed to record mp4."));
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      recorder.start();
      setTimeout(() => {
        recorder.stop();
      }, 2500);
    });

  const exportResponse = async () => {
    if (!answer.trim()) return;
    setExporting(true);
    setError("");
    try {
      if (exportFormat === "txt") {
        const blob = new Blob([answer], { type: "text/plain;charset=utf-8" });
        downloadBlob(blob, "ai-response.txt");
      } else {
        const blob = await createMp4FromText(answer);
        downloadBlob(blob, "ai-response.mp4");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Export failed.";
      setError(message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-5 dark:bg-zinc-950">
      <div className="mx-auto w-full max-w-sm space-y-4">
        <header className="rounded-3xl bg-white p-4 text-center shadow-sm dark:bg-zinc-900">
          <h1 className="text-2xl font-semibold tracking-tight">Voice Notebook</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-300">Speak keyword, get instant response</p>
          <Link
            href="/settings"
            className="mx-auto mt-3 inline-block rounded-full bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            Open Settings
          </Link>
        </header>

        <section className="rounded-3xl bg-white p-5 shadow-sm dark:bg-zinc-900">
          <div className="flex justify-center">
            <button
              className="h-40 w-40 rounded-full bg-zinc-900 text-white shadow-lg transition hover:scale-[1.02] disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
              onClick={handleVoiceStart}
              disabled={loading || listening}
            >
              <span className="block text-4xl">{listening ? "..." : "🎤"}</span>
              <span className="mt-2 block text-sm font-medium">{listening ? "Listening" : "Tap to speak"}</span>
            </button>
          </div>
          <p className="mt-4 text-center text-xs text-zinc-500 dark:text-zinc-300">
            Wake word optional: <span className="font-semibold">{wakeKeyword}</span>
          </p>
          {lastTranscript ? (
            <p className="mt-3 rounded-2xl bg-zinc-100 px-3 py-2 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              Heard: {lastTranscript}
            </p>
          ) : null}
          <textarea
            className="mt-3 min-h-24 w-full rounded-2xl border border-zinc-200 bg-zinc-50 p-3 text-sm outline-none transition focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800"
            placeholder="Ask about your notes..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            className="mt-3 w-full rounded-2xl bg-blue-600 p-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
            onClick={ask}
            disabled={loading || !text.trim()}
          >
            {loading ? "Loading..." : "Send"}
          </button>
          <button
            className="mt-2 w-full rounded-2xl border border-zinc-300 p-2.5 text-sm font-medium text-zinc-700 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-200"
            onClick={exportResponse}
            disabled={!answer || exporting}
          >
            {exporting ? "Exporting..." : `Export as ${exportFormat.toUpperCase()}`}
          </button>
          <div className="mt-3 flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                className="rounded-full bg-zinc-100 px-3 py-1.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                onClick={() => askFromInput(prompt)}
                disabled={loading}
              >
                {prompt}
              </button>
            ))}
          </div>
        </section>

        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        {answer ? (
          <p className="whitespace-pre-wrap rounded-3xl bg-white p-4 text-sm shadow-sm dark:bg-zinc-900">
            {answer}
          </p>
        ) : null}
      </div>
    </main>
  );
}
