"use client";

import React, { useState, useCallback, useEffect } from "react";
import { Copy, RefreshCw, Check, ShieldCheck } from "lucide-react";
import { useOS } from "@/context/OSContext";

export function PasswordGeneratorApp() {
  const { theme, addToast } = useOS();
  const isDark = theme === "dark";

  const [length, setLength] = useState<number>(16);
  const [useUpper, setUseUpper] = useState<boolean>(true);
  const [useLower, setUseLower] = useState<boolean>(true);
  const [useNumbers, setUseNumbers] = useState<boolean>(true);
  const [useSymbols, setUseSymbols] = useState<boolean>(true);
  const [password, setPassword] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);

  const generatePassword = useCallback(() => {
    let charset = "";
    if (useUpper) charset += "ABCDEFGHJKLMNPQRSTUVWXYZ";
    if (useLower) charset += "abcdefghijkmnopqrstuvwxyz";
    if (useNumbers) charset += "23456789";
    if (useSymbols) charset += "!@#$%^&*()-_=+[]{}?";

    if (!charset) {
      charset = "abcdefghijklmnopqrstuvwxyz0123456789";
    }

    const randomValues = new Uint32Array(length);
    crypto.getRandomValues(randomValues);

    let result = "";
    for (let i = 0; i < length; i++) {
      result += charset[randomValues[i] % charset.length];
    }
    setPassword(result);
    setCopied(false);
  }, [length, useUpper, useLower, useNumbers, useSymbols]);

  useEffect(() => {
    const t = setTimeout(() => generatePassword(), 0);
    return () => clearTimeout(t);
  }, [generatePassword]);

  const handleCopy = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      addToast("Güvenli parola panoya kopyalandı.", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast("Panoya kopyalanamadı.", "error");
    }
  };

  const activePools = [useUpper, useLower, useNumbers, useSymbols].filter(Boolean).length;
  const strengthLabel =
    length >= 16 && activePools >= 3
      ? "Çok Güçlü"
      : length >= 12 && activePools >= 2
      ? "Güçlü"
      : "Orta";

  return (
    <div className="h-full flex flex-col p-5 gap-4 text-xs select-none">
      <div className="flex items-center gap-2 text-emerald-400 font-semibold">
        <ShieldCheck className="w-4 h-4" />
        <span>Kriptografik Rastgele Parola (`crypto.getRandomValues`)</span>
      </div>

      {/* Generated Output Box */}
      <div
        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${
          isDark ? "bg-slate-950/80 border-white/15" : "bg-slate-100 border-slate-300"
        }`}
      >
        <span className="font-mono text-sm font-bold break-all select-all">
          {password}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={generatePassword}
            title="Yeniden Üret"
            className={`p-2 rounded-xl border cursor-pointer ${
              isDark
                ? "border-white/10 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-semibold cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? "Kopyalandı" : "Kopyala"}</span>
          </button>
        </div>
      </div>

      {/* Length Slider */}
      <div
        className={`p-3.5 rounded-2xl border space-y-2 ${
          isDark ? "bg-slate-900/50 border-white/10" : "bg-slate-50 border-slate-200"
        }`}
      >
        <div className="flex justify-between font-semibold">
          <span>Parola Uzunluğu: {length} karakter</span>
          <span className="text-emerald-400">{strengthLabel}</span>
        </div>
        <input
          type="range"
          min={6}
          max={48}
          value={length}
          onChange={(e) => setLength(Number(e.target.value))}
          className="w-full accent-sky-500"
        />
      </div>

      {/* Character Type Checkboxes */}
      <div className="grid grid-cols-2 gap-2.5">
        {[
          { label: "Büyük Harfler (A-Z)", val: useUpper, set: setUseUpper },
          { label: "Küçük Harfler (a-z)", val: useLower, set: setUseLower },
          { label: "Rakamlar (0-9)", val: useNumbers, set: setUseNumbers },
          { label: "Özel Semboller (!@#$)", val: useSymbols, set: setUseSymbols },
        ].map((opt) => (
          <label
            key={opt.label}
            className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer ${
              isDark
                ? "bg-slate-900/50 border-white/10 hover:bg-white/5"
                : "bg-slate-50 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <input
              type="checkbox"
              checked={opt.val}
              onChange={(e) => opt.set(e.target.checked)}
              className="accent-sky-500 w-4 h-4"
            />
            <span className="font-medium">{opt.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
