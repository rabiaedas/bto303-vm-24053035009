"use client";

import React, { useState, useRef, useEffect } from "react";
import { FsEntryClient, formatBytes } from "@/lib/os-types";
import { useOS } from "@/context/OSContext";

interface TermLine {
  id: string;
  kind: "cmd" | "out" | "err";
  text: string;
}

export function TerminalApp() {
  const { desktopCode, notifyFsChanged, readFileTextFromCloud } = useOS();

  const [cwd, setCwd] = useState<string>("");
  const [input, setInput] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [lines, setLines] = useState<TermLine[]>([
    {
      id: "welcome-1",
      kind: "out",
      text: "BulutOS Kabuk (Shell) v1.0 — Uzak Bulut Dosya Sistemine Bağlı",
    },
    {
      id: "welcome-2",
      kind: "out",
      text: 'Kullanılabilir komutları görmek için "help" yazıp Enter\'a basın.',
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

  const pushLine = (kind: TermLine["kind"], text: string) => {
    setLines((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind, text },
    ]);
  };

  const resolveRelPath = (base: string, target: string): string => {
    if (!target || target === ".") return base;
    const rawParts = target.startsWith("/")
      ? target.split("/")
      : `${base}/${target}`.split("/");
    const resolved: string[] = [];
    for (const seg of rawParts) {
      if (!seg || seg === ".") continue;
      if (seg === "..") {
        resolved.pop();
      } else {
        resolved.push(seg);
      }
    }
    return resolved.join("/");
  };

  const runCommand = async (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    const promptPrefix = `${desktopCode}@bulutos:/${cwd}$ `;
    pushLine("cmd", `${promptPrefix}${trimmed}`);

    if (!trimmed) return;

    const parts = trimmed.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((s) =>
      s.replace(/^"|"$/g, "")
    ) || [];
    const cmd = (parts[0] || "").toLowerCase();
    const arg = parts.slice(1).join(" ");

    if (cmd === "clear") {
      setLines([]);
      return;
    }

    if (cmd === "help") {
      pushLine(
        "out",
        [
          "Komut Listesi:",
          "  help             Bu yardım mesajını gösterir",
          "  ls [klasör]      Uzak bulut klasörünün içeriğini listeler",
          "  cd <klasör>      Çalışma dizinini değiştirir (cd .. üst klasöre çıkar)",
          "  pwd              Geçerli uzak klasör yolunu gösterir",
          "  cat <dosya>      Uzak buluttaki bir metin dosyasını okur ve ekrana yazar",
          "  mkdir <klasör>   Uzak dosya sisteminde yeni klasör oluşturur",
          "  clear            Terminal ekranını temizler",
        ].join("\n")
      );
      return;
    }

    if (cmd === "pwd") {
      pushLine("out", `/${desktopCode}${cwd ? `/${cwd}` : ""}`);
      return;
    }

    if (!desktopCode) {
      pushLine("err", "Aktif masaüstü oturumu yok.");
      return;
    }

    setBusy(true);
    try {
      if (cmd === "ls") {
        const targetFolder = arg ? resolveRelPath(cwd, arg) : cwd;
        const res = await fetch(
          `/api/fs?code=${encodeURIComponent(desktopCode)}&folder=${encodeURIComponent(targetFolder)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          pushLine("err", data.error || "Klasör listelenemedi.");
        } else {
          const entries: FsEntryClient[] = data.entries || [];
          if (entries.length === 0) {
            pushLine("out", "(boş klasör)");
          } else {
            const formatted = entries
              .map((e) =>
                e.type === "folder"
                  ? `[KLASÖR]  ${e.name}/`
                  : `[DOSYA]   ${e.name.padEnd(26, " ")} (${formatBytes(e.size)})`
              )
              .join("\n");
            pushLine("out", formatted);
          }
        }
      } else if (cmd === "cd") {
        if (!arg || arg === "/") {
          setCwd("");
        } else {
          const nextDir = resolveRelPath(cwd, arg);
          setCwd(nextDir);
        }
      } else if (cmd === "cat") {
        if (!arg) {
          pushLine("err", "Kullanım: cat <dosya_yolu>  (Örn: cat Belgeler/Merhaba.txt)");
        } else {
          const targetFile = resolveRelPath(cwd, arg);
          const res = await readFileTextFromCloud(targetFile);
          if (!res.ok) {
            pushLine("err", res.error || "Dosya bulunamadı veya okunamadı.");
          } else {
            pushLine("out", res.text || "(boş dosya)");
          }
        }
      } else if (cmd === "mkdir") {
        if (!arg) {
          pushLine("err", "Kullanım: mkdir <klasör_adı>");
        } else {
          const targetFolder = resolveRelPath(cwd, arg);
          const res = await fetch("/api/fs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "mkdir",
              code: desktopCode,
              path: targetFolder,
            }),
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            pushLine("err", data.error || "Klasör oluşturulamadı.");
          } else {
            pushLine("out", `Klasör oluşturuldu: /${targetFolder}`);
            await notifyFsChanged();
          }
        }
      } else {
        pushLine(
          "err",
          `Komut bulunamadı: "${cmd}". Yardım için "help" yazın.`
        );
      }
    } catch {
      pushLine("err", "Sunucuya bağlanırken ağ hatası oluştu.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const current = input;
    setInput("");
    await runCommand(current);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-emerald-300 font-mono text-xs p-3.5">
      <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 whitespace-pre-wrap">
        {lines.map((ln) => (
          <div
            key={ln.id}
            className={
              ln.kind === "cmd"
                ? "text-sky-300 font-semibold"
                : ln.kind === "err"
                ? "text-rose-400"
                : "text-slate-200"
            }
          >
            {ln.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-2 pt-2 border-t border-white/10 flex items-center gap-2"
      >
        <span className="text-emerald-400 font-bold shrink-0">
          {desktopCode}@bulutos:/{cwd}$
        </span>
        <input
          type="text"
          value={input}
          disabled={busy}
          onChange={(e) => setInput(e.target.value)}
          placeholder="help, ls, cat Belgeler/Merhaba.txt, mkdir ..."
          autoFocus
          className="flex-1 bg-transparent text-white focus:outline-none placeholder-slate-600"
        />
      </form>
    </div>
  );
}
