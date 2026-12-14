"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2, AlertTriangle, Copy, Save, Sparkles } from "lucide-react";
import { AppComponentProps } from "@/lib/os-types";
import { useOS } from "@/context/OSContext";

const SAMPLE_JSON = `{"sistem":"BulutOS","ders":"BTÖ-303","moduller":["Masaüstü","Görev Çubuğu","Tam Ekran","Görev Yöneticisi","Bulut Dosya Sistemi","Uygulamalar"],"kotaMB":20}`;

export function JsonFormatterApp({ payload }: AppComponentProps) {
  const { theme, saveTextToCloud, readFileTextFromCloud, addToast } = useOS();
  const isDark = theme === "dark";

  const [input, setInput] = useState<string>(SAMPLE_JSON);
  const [indent, setIndent] = useState<number>(2);
  const [error, setError] = useState<string | null>(null);
  const [validInfo, setValidInfo] = useState<string>("Geçerli JSON");

  useEffect(() => {
    if (payload?.filePath) {
      readFileTextFromCloud(payload.filePath).then((res) => {
        if (res.ok && typeof res.text === "string") {
          setInput(res.text);
        }
      });
    }
  }, [payload?.filePath, readFileTextFromCloud]);

  const formatJson = (spaces: number) => {
    try {
      const parsed = JSON.parse(input);
      const formatted = JSON.stringify(parsed, null, spaces);
      setInput(formatted);
      setError(null);
      setValidInfo(
        spaces === 0
          ? "Geçerli JSON • Sıkıştırıldı (Minify)"
          : `Geçerli JSON • ${spaces} boşluk girintiyle biçimlendirildi`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Geçersiz JSON sözdizimi.");
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(input);
      addToast("JSON panoya kopyalandı.", "success");
    } catch {
      addToast("Kopyalanamadı.", "error");
    }
  };

  const handleSaveCloud = async () => {
    try {
      JSON.parse(input);
    } catch {
      addToast("Kaydetmeden önce geçersiz JSON hatasını düzeltin.", "error");
      return;
    }
    const target = payload?.filePath || "Belgeler/veri.json";
    const res = await saveTextToCloud(target, input);
    if (res.ok) {
      addToast(`"${target}" buluta kaydedildi.`, "success");
    }
  };

  return (
    <div className="h-full flex flex-col text-xs">
      {/* Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b select-none ${
          isDark ? "border-white/10 bg-slate-900/50" : "border-slate-200 bg-slate-50"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIndent(2);
              formatJson(2);
            }}
            className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold cursor-pointer"
          >
            Biçimlendir (2 Boşluk)
          </button>
          <button
            type="button"
            onClick={() => {
              setIndent(4);
              formatJson(4);
            }}
            className={`px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
              isDark
                ? "border-white/15 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            4 Boşluk ({indent === 4 ? "✓" : ""})
          </button>
          <button
            type="button"
            onClick={() => formatJson(0)}
            className={`px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
              isDark
                ? "border-white/15 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            Sıkıştır (Minify)
          </button>
          <button
            type="button"
            onClick={() => {
              setInput(SAMPLE_JSON);
              setError(null);
            }}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border cursor-pointer ${
              isDark
                ? "border-white/15 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Örnek</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border cursor-pointer ${
              isDark
                ? "border-white/15 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Kopyala</span>
          </button>
          <button
            type="button"
            onClick={handleSaveCloud}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Belgeler&apos;e Kaydet</span>
          </button>
        </div>
      </div>

      {/* Validation Banner */}
      <div
        className={`px-3.5 py-2 border-b flex items-center gap-2 text-xs ${
          error
            ? "bg-rose-500/15 border-rose-500/30 text-rose-300"
            : isDark
            ? "bg-emerald-500/10 border-white/10 text-emerald-300"
            : "bg-emerald-50 border-slate-200 text-emerald-700"
        }`}
      >
        {error ? (
          <>
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="font-mono">{error}</span>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{validInfo}</span>
          </>
        )}
      </div>

      {/* Editor */}
      <textarea
        value={input}
        onChange={(e) => {
          const val = e.target.value;
          setInput(val);
          try {
            JSON.parse(val);
            setError(null);
            setValidInfo("Geçerli JSON");
          } catch (err) {
            setError(err instanceof Error ? err.message : "Geçersiz JSON");
          }
        }}
        spellCheck={false}
        className={`flex-1 w-full p-4 font-mono text-xs leading-relaxed resize-none focus:outline-none ${
          isDark ? "bg-slate-950/70 text-sky-100" : "bg-white text-slate-900"
        }`}
      />
    </div>
  );
}
