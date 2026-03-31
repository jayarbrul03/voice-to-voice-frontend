"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type ResponseLevel = "short" | "medium" | "detailed";
type NotebookMode = "category" | "general";
type KnowledgeMode = "notes_only" | "notes_plus_web";
type ExportFormat = "txt" | "mp4";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export default function SettingsPage() {
  const [userId, setUserId] = useState<number>(1);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [wakeKeyword, setWakeKeyword] = useState("assistant");
  const [responseLevel, setResponseLevel] = useState<ResponseLevel>("medium");
  const [notebookMode, setNotebookMode] = useState<NotebookMode>("category");
  const [knowledgeMode, setKnowledgeMode] = useState<KnowledgeMode>("notes_only");
  const [exportFormat, setExportFormat] = useState<ExportFormat>("txt");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const storedUserId = localStorage.getItem("userId");
    const storedWakeKeyword = localStorage.getItem("wakeKeyword");
    const storedAiEnabled = localStorage.getItem("aiEnabled");
    const storedAutoSpeak = localStorage.getItem("autoSpeak");
    const storedResponseLevel = localStorage.getItem("responseLevel");
    const storedNotebookMode = localStorage.getItem("notebookMode");
    const storedKnowledgeMode = localStorage.getItem("knowledgeMode");
    const storedExportFormat = localStorage.getItem("exportFormat");
    const storedTheme = localStorage.getItem("theme");

    if (storedUserId) setUserId(Number(storedUserId));
    if (storedWakeKeyword) setWakeKeyword(storedWakeKeyword);
    if (storedAiEnabled) setAiEnabled(storedAiEnabled === "true");
    if (storedAutoSpeak) setAutoSpeak(storedAutoSpeak === "true");
    if (storedResponseLevel) setResponseLevel(storedResponseLevel as ResponseLevel);
    if (storedNotebookMode) setNotebookMode(storedNotebookMode as NotebookMode);
    if (storedKnowledgeMode) setKnowledgeMode(storedKnowledgeMode as KnowledgeMode);
    if (storedExportFormat) setExportFormat(storedExportFormat as ExportFormat);
    if (storedTheme) {
      const isDark = storedTheme === "dark";
      setDarkMode(isDark);
      document.documentElement.classList.toggle("dark", isDark);
    }
  }, []);

  const onToggleDarkMode = (enabled: boolean) => {
    setDarkMode(enabled);
    document.documentElement.classList.toggle("dark", enabled);
    localStorage.setItem("theme", enabled ? "dark" : "light");
  };

  const saveSettings = async () => {
    setSaving(true);
    setMessage("");
    try {
      localStorage.setItem("wakeKeyword", wakeKeyword.trim() || "assistant");
      localStorage.setItem("aiEnabled", String(aiEnabled));
      localStorage.setItem("autoSpeak", String(autoSpeak));
      localStorage.setItem("responseLevel", responseLevel);
      localStorage.setItem("notebookMode", notebookMode);
      localStorage.setItem("knowledgeMode", knowledgeMode);
      localStorage.setItem("exportFormat", exportFormat);

      const res = await fetch(`${API_BASE}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          ai_enabled: aiEnabled,
          response_level: responseLevel,
          notebook_mode: notebookMode,
          knowledge_mode: knowledgeMode
        })
      });
      if (!res.ok) {
        const data = await res.json();
        setMessage(data.detail || "Failed to save settings.");
        return;
      }
      setMessage("Settings saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-5 dark:bg-zinc-950">
      <div className="mx-auto w-full max-w-sm space-y-4">
        <header className="rounded-3xl bg-white p-4 shadow-sm dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">Settings</h1>
            <Link href="/" className="rounded-full bg-zinc-100 px-3 py-1.5 text-xs dark:bg-zinc-800">
              Back
            </Link>
          </div>
        </header>

        <section className="space-y-3 rounded-3xl bg-white p-4 shadow-sm dark:bg-zinc-900">
          <label className="flex items-center justify-between rounded-xl bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-800">
            <span>Dark mode</span>
            <input type="checkbox" checked={darkMode} onChange={(e) => onToggleDarkMode(e.target.checked)} />
          </label>
          <label className="flex items-center justify-between rounded-xl bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-800">
            <span>AI mode</span>
            <input type="checkbox" checked={aiEnabled} onChange={(e) => setAiEnabled(e.target.checked)} />
          </label>
          <label className="flex items-center justify-between rounded-xl bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-800">
            <span>Auto speak</span>
            <input type="checkbox" checked={autoSpeak} onChange={(e) => setAutoSpeak(e.target.checked)} />
          </label>

          <label className="block text-sm">
            <span className="mb-1 block text-zinc-600 dark:text-zinc-300">Wake keyword</span>
            <input
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-700 dark:bg-zinc-800"
              value={wakeKeyword}
              onChange={(e) => setWakeKeyword(e.target.value)}
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1 block text-zinc-600 dark:text-zinc-300">Response level</span>
            <select
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-700 dark:bg-zinc-800"
              value={responseLevel}
              onChange={(e) => setResponseLevel(e.target.value as ResponseLevel)}
            >
              <option value="short">Short</option>
              <option value="medium">Medium</option>
              <option value="detailed">Detailed</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="mb-1 block text-zinc-600 dark:text-zinc-300">Notebook mode</span>
            <select
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-700 dark:bg-zinc-800"
              value={notebookMode}
              onChange={(e) => setNotebookMode(e.target.value as NotebookMode)}
            >
              <option value="category">Category</option>
              <option value="general">General</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="mb-1 block text-zinc-600 dark:text-zinc-300">Response source</span>
            <select
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-700 dark:bg-zinc-800"
              value={knowledgeMode}
              onChange={(e) => setKnowledgeMode(e.target.value as KnowledgeMode)}
            >
              <option value="notes_only">Notes only</option>
              <option value="notes_plus_web">Notes + Web</option>
            </select>
          </label>

          <label className="block text-sm">
            <span className="mb-1 block text-zinc-600 dark:text-zinc-300">Export format</span>
            <select
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-700 dark:bg-zinc-800"
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
            >
              <option value="txt">TXT</option>
              <option value="mp4">MP4</option>
            </select>
          </label>

          <button
            className="w-full rounded-2xl bg-zinc-900 p-2.5 text-sm font-medium text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
            onClick={saveSettings}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
          {message ? <p className="text-sm text-zinc-600 dark:text-zinc-300">{message}</p> : null}
        </section>
      </div>
    </main>
  );
}
