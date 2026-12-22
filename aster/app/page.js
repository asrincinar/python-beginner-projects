"use client";

import { useEffect, useRef, useState } from "react";

const KEY = "aster-gorevler";
const today = () => new Date().toLocaleDateString("sv-SE");
const join = (a, b) => [a.trim(), b.trim()].filter(Boolean).join(" ");

export default function Home() {
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const recRef = useRef(null);
  const wantRef = useRef(false);
  const textRef = useRef("");
  textRef.current = text;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved?.date === today()) setTasks(saved.tasks);
    } catch {}
    setReady(true);
    return () => {
      wantRef.current = false;
      recRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ date: today(), tasks }));
    } catch {}
  }, [tasks, ready]);

  function stop() {
    wantRef.current = false;
    recRef.current?.stop();
  }

  function start() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setMessage("Bu tarayıcı ses tanımayı desteklemiyor. Chrome dene ya da metni yapıştır.");
      return;
    }
    const rec = new SR();
    rec.lang = "tr-TR";
    rec.continuous = true;
    rec.interimResults = true;
    let base = textRef.current;

    rec.onresult = (e) => {
      const heard = Array.from(e.results, (r) => r[0].transcript.trim()).join(" ");
      setText(join(base, heard));
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech") return;
      wantRef.current = false;
      if (e.error !== "aborted")
        setMessage(
          e.error === "not-allowed"
            ? "Mikrofon izni verilmedi. Tarayıcı ayarlarından izin ver."
            : `Ses tanıma durdu (${e.error}). Tekrar dene.`
        );
    };
    // Tarayıcı sessizlikte kaydı kendi kapatabilir; kullanıcı durdurmadıysa yeniden başlat.
    rec.onend = () => {
      if (wantRef.current) {
        base = textRef.current;
        rec.start();
      } else setRecording(false);
    };

    recRef.current = rec;
    wantRef.current = true;
    setMessage("");
    rec.start();
    setRecording(true);
  }

  async function organize() {
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (!data.tasks.length) setMessage("Metinde yapılacak bir iş bulunamadı.");
      else
        setTasks((old) =>
          data.tasks.map((title) => ({
            id: crypto.randomUUID(),
            title,
            done: old.some((o) => o.title === title && o.done),
          }))
        );
    } catch (err) {
      setMessage(err.message || "Bağlantı kurulamadı.");
    }
    setLoading(false);
  }

  async function copy() {
    const list = tasks.map((t) => `${t.done ? "✅" : "⬜"} ${t.title}`).join("\n");
    try {
      await navigator.clipboard.writeText(list);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMessage("Panoya kopyalanamadı.");
    }
  }

  const toggle = (id) =>
    setTasks((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const done = tasks.filter((t) => t.done).length;

  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="text-center text-5xl font-extrabold tracking-tight">Aster</h1>
      <p className="mt-2 text-center text-violet-200/70">Gününü anlat, işlerin listelensin.</p>

      <div className="relative mx-auto my-10 grid size-44 place-items-center">
        {/* Aster çiçeği yaprakları: kayıt sırasında döner */}
        <div aria-hidden className={`absolute inset-0 ${recording ? "motion-safe:animate-[spin_12s_linear_infinite]" : ""}`}>
          {Array.from({ length: 16 }, (_, i) => (
            <span
              key={i}
              style={{ transform: `rotate(${i * 22.5}deg) translateY(-68px)` }}
              className={`absolute left-[calc(50%-7px)] top-[calc(50%-20px)] h-10 w-3.5 rounded-full transition-colors ${recording ? "bg-amber-300" : "bg-violet-400/50"}`}
            />
          ))}
        </div>
        <button
          onClick={recording ? stop : start}
          aria-label={recording ? "Kaydı durdur" : "Kaydı başlat"}
          className={`relative grid size-28 place-items-center rounded-full text-[#15102a] transition focus-visible:outline-4 focus-visible:outline-white active:scale-95 ${recording ? "bg-amber-300" : "bg-violet-300 hover:bg-violet-200"}`}
        >
          {recording ? (
            <span className="size-9 rounded-md bg-current" />
          ) : (
            <svg viewBox="0 0 24 24" className="size-12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <rect x="9" y="3" width="6" height="12" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          )}
        </button>
      </div>
      <p className="mb-4 text-center font-semibold">{recording ? "Kaydı Durdur" : "Kaydı Başlat"}</p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        readOnly={recording}
        rows={6}
        aria-label="Konuşma metni"
        placeholder="Konuş ya da metnini buraya yapıştır…"
        className="w-full rounded-2xl border border-violet-300/20 bg-white/5 p-4 outline-none focus:border-violet-300"
      />
      <button
        onClick={organize}
        disabled={loading || recording || !text.trim()}
        className="mt-3 w-full rounded-full bg-violet-500 py-3.5 text-lg font-bold text-white hover:bg-violet-400 disabled:opacity-40"
      >
        {loading ? "Düzenleniyor…" : "Aster ile Düzenle"}
      </button>
      <p role="status" className="mt-3 text-center text-amber-200">{message}</p>

      {tasks.length > 0 && (
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Bugün {done}/{tasks.length}</h2>
            <button onClick={copy} className="rounded-full border border-emerald-300/50 px-4 py-1.5 text-sm text-emerald-200 hover:bg-emerald-300/10">
              {copied ? "Kopyalandı" : "WhatsApp İçin Kopyala"}
            </button>
          </div>
          <ul className="mt-3 divide-y divide-violet-300/15">
            {tasks.map((t) => (
              <li key={t.id}>
                <label className="flex cursor-pointer items-center gap-4 py-4 text-lg">
                  <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} className="size-6 shrink-0 accent-violet-400" />
                  <span className={t.done ? "line-through opacity-40" : ""}>{t.title}</span>
                </label>
              </li>
            ))}
          </ul>
          <button onClick={() => setTasks([])} className="mt-2 text-sm text-violet-200/60 underline hover:text-violet-100">
            Temizle
          </button>
        </section>
      )}
    </main>
  );
}
