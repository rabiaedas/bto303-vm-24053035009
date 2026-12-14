"use client";

import React, { useState } from "react";
import { Cloud, ArrowRight, Maximize2, ShieldAlert, HardDrive, Sparkles } from "lucide-react";
import { useOS } from "@/context/OSContext";

export function BootAndLogin() {
  const {
    bootPhase,
    loginLoading,
    loginError,
    connectDesktop,
    isFullscreen,
    toggleFullscreen,
  } = useOS();
  const [code, setCode] = useState("");

  if (bootPhase === "booting") {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white select-none">
        <div className="relative flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-400 via-sky-500 to-indigo-600 shadow-2xl shadow-sky-500/30 mb-6 animate-pulse">
          <Cloud className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-2">BulutOS</h1>
        <p className="text-sm text-slate-400 mb-8">
          Bulut Tabanlı Web İşletim Sistemi başlatılıyor...
        </p>
        <div className="w-56 h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-400 via-sky-400 to-indigo-500 rounded-full animate-[bootbar_1.1s_ease-in-out_forwards]" />
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await connectDesktop(code);
  };

  const quickCodes = ["ogrenci42", "demo2026", "bto303"];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-6 select-none text-white"
      style={{
        background:
          "radial-gradient(circle at 20% 20%, rgba(16, 185, 129, 0.32) 0%, transparent 45%), radial-gradient(circle at 80% 25%, rgba(56, 189, 248, 0.30) 0%, transparent 50%), radial-gradient(circle at 50% 85%, rgba(99, 102, 241, 0.35) 0%, transparent 55%), linear-gradient(135deg, #050914 0%, #0b1628 50%, #111327 100%)",
      }}
    >
      <button
        type="button"
        onClick={toggleFullscreen}
        className="fixed top-5 right-5 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 backdrop-blur-md text-xs font-medium transition cursor-pointer"
        title="Tam Ekran Modu"
      >
        <Maximize2 className="w-3.5 h-3.5" />
        {isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran Yap"}
      </button>

      <div className="w-full max-w-md rounded-3xl bg-slate-900/75 border border-white/15 backdrop-blur-2xl shadow-2xl p-8">
        <div className="flex items-center gap-3.5 mb-6">
          <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 via-sky-500 to-indigo-600 shadow-lg shadow-sky-500/25">
            <Cloud className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">BulutOS Uzak Masaüstü</h1>
            <p className="text-xs text-slate-400">
              Her cihazdan aynı dosya sistemi ve çalışma alanı
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="desktop-code-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2"
            >
              Masaüstü Kodu (3–20 harf/rakam)
            </label>
            <input
              id="desktop-code-input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Örn: ahmet42"
              autoFocus
              disabled={loginLoading}
              className="w-full px-4 py-3 rounded-xl bg-slate-950/80 border border-white/15 focus:border-sky-400 focus:outline-none text-sm text-white placeholder-slate-500 transition"
            />
          </div>

          {loginError && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs leading-relaxed">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{loginError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loginLoading || !code.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-sky-500 to-indigo-600 hover:opacity-95 disabled:opacity-50 font-semibold text-sm text-white shadow-lg shadow-sky-500/20 transition cursor-pointer"
          >
            {loginLoading ? (
              <span>Masaüstü Yükleniyor...</span>
            ) : (
              <>
                <span>Masaüstüne Bağlan</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-white/10">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>Hızlı deneme kodları:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {quickCodes.map((qc) => (
              <button
                key={qc}
                type="button"
                onClick={() => setCode(qc)}
                className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs text-slate-200 transition cursor-pointer"
              >
                {qc}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-400 space-y-1 leading-relaxed">
          <div className="flex items-center gap-1.5 text-slate-300 font-medium">
            <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
            <span>Bulut Depolama Bilgisi</span>
          </div>
          <p>
            Yeni bir kod girdiğinizde <strong>Masaüstü</strong>, <strong>Belgeler</strong> ve{" "}
            <strong>Resimler</strong> klasörleri otomatik oluşturulur. Aynı kodu başka bir
            tarayıcıda açtığınızda dosyalarınız ve ayarlarınız korunur (Dosya sınırı: 3 MB,
            Toplam kota: 20 MB).
          </p>
        </div>
      </div>
    </div>
  );
}
