"use client";

import React, { useState } from "react";
import { useOS } from "@/context/OSContext";

export function CalculatorApp() {
  const { theme } = useOS();
  const isDark = theme === "dark";

  const [display, setDisplay] = useState("0");
  const [prevVal, setPrevVal] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);

  const inputDigit = (digit: string) => {
    if (resetNext) {
      setDisplay(digit === "." ? "0." : digit);
      setResetNext(false);
      return;
    }
    if (digit === "." && display.includes(".")) return;
    setDisplay(display === "0" && digit !== "." ? digit : display + digit);
  };

  const compute = (a: number, b: number, operator: string): number => {
    switch (operator) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        return b === 0 ? NaN : a / b;
      default:
        return b;
    }
  };

  const chooseOperator = (nextOp: string) => {
    const current = parseFloat(display);
    if (prevVal !== null && op && !resetNext) {
      const res = compute(prevVal, current, op);
      setPrevVal(res);
      setDisplay(Number.isFinite(res) ? String(Number(res.toFixed(10))) : "Hata");
    } else {
      setPrevVal(current);
    }
    setOp(nextOp);
    setResetNext(true);
  };

  const evaluate = () => {
    if (prevVal === null || !op) return;
    const current = parseFloat(display);
    const res = compute(prevVal, current, op);
    setDisplay(Number.isFinite(res) ? String(Number(res.toFixed(10))) : "Hata");
    setPrevVal(null);
    setOp(null);
    setResetNext(true);
  };

  const applyUnary = (fn: "sqrt" | "sq" | "pct" | "neg") => {
    const current = parseFloat(display);
    if (isNaN(current)) return;
    let res = current;
    if (fn === "sqrt") res = current < 0 ? NaN : Math.sqrt(current);
    if (fn === "sq") res = current * current;
    if (fn === "pct") res = current / 100;
    if (fn === "neg") res = -current;
    setDisplay(Number.isFinite(res) ? String(Number(res.toFixed(10))) : "Hata");
    setResetNext(true);
  };

  const clearAll = () => {
    setDisplay("0");
    setPrevVal(null);
    setOp(null);
    setResetNext(false);
  };

  const btnBase = `h-11 rounded-xl font-semibold text-sm transition cursor-pointer select-none`;
  const numBtn = isDark
    ? `${btnBase} bg-slate-800/90 hover:bg-slate-700 text-white`
    : `${btnBase} bg-slate-100 hover:bg-slate-200 text-slate-900`;
  const fnBtn = isDark
    ? `${btnBase} bg-slate-900/90 hover:bg-slate-800 text-sky-300 border border-white/5`
    : `${btnBase} bg-slate-200/80 hover:bg-slate-300 text-sky-700`;
  const opBtn = `${btnBase} bg-sky-500/20 hover:bg-sky-500/35 text-sky-400 border border-sky-400/30`;

  return (
    <div className="h-full flex flex-col p-4 gap-3 select-none">
      {/* Screen */}
      <div
        className={`p-4 rounded-2xl border text-right flex flex-col justify-end min-h-[84px] ${
          isDark
            ? "bg-slate-950/80 border-white/10"
            : "bg-slate-100 border-slate-300"
        }`}
      >
        <div className="text-xs opacity-60 h-4 font-mono">
          {prevVal !== null && op ? `${prevVal} ${op}` : ""}
        </div>
        <div className="text-2xl font-bold font-mono truncate">{display}</div>
      </div>

      {/* Keypad */}
      <div className="flex-1 grid grid-cols-4 gap-2">
        <button type="button" onClick={clearAll} className={`${btnBase} bg-rose-500/20 text-rose-400 hover:bg-rose-500/30`}>
          AC
        </button>
        <button type="button" onClick={() => applyUnary("sqrt")} className={fnBtn}>
          √x
        </button>
        <button type="button" onClick={() => applyUnary("sq")} className={fnBtn}>
          x²
        </button>
        <button type="button" onClick={() => chooseOperator("÷")} className={opBtn}>
          ÷
        </button>

        {["7", "8", "9"].map((n) => (
          <button key={n} type="button" onClick={() => inputDigit(n)} className={numBtn}>
            {n}
          </button>
        ))}
        <button type="button" onClick={() => chooseOperator("×")} className={opBtn}>
          ×
        </button>

        {["4", "5", "6"].map((n) => (
          <button key={n} type="button" onClick={() => inputDigit(n)} className={numBtn}>
            {n}
          </button>
        ))}
        <button type="button" onClick={() => chooseOperator("-")} className={opBtn}>
          −
        </button>

        {["1", "2", "3"].map((n) => (
          <button key={n} type="button" onClick={() => inputDigit(n)} className={numBtn}>
            {n}
          </button>
        ))}
        <button type="button" onClick={() => chooseOperator("+")} className={opBtn}>
          +
        </button>

        <button type="button" onClick={() => applyUnary("neg")} className={fnBtn}>
          ±
        </button>
        <button type="button" onClick={() => inputDigit("0")} className={numBtn}>
          0
        </button>
        <button type="button" onClick={() => inputDigit(".")} className={numBtn}>
          .
        </button>
        <button
          type="button"
          onClick={evaluate}
          className={`${btnBase} bg-emerald-500 hover:bg-emerald-600 text-white`}
        >
          =
        </button>
      </div>
    </div>
  );
}
