"use client";

import React from "react";

// Luggage must be an explicit answer, never a default: the counter starts "not answered" (–).
// + on an unanswered counter gives 1; − gives 0, which counts as an answer ("none").
interface LuggageCounterProps {
  label: string;
  description: string;
  icon: React.ReactNode;
  value: number | null | undefined;
  max: number;
  invalid?: boolean; // unanswered after Next was pressed
  onChange: (value: number) => void;
}

const btn =
  "w-10 h-10 sm:w-8 sm:h-8 text-lg sm:text-base rounded-full border border-slate-300 text-[#0d1b2e] font-semibold flex items-center justify-center hover:border-[#0d1b2e] disabled:opacity-30 disabled:hover:border-slate-300 transition-colors";

const LuggageCounter: React.FC<LuggageCounterProps> = ({ label, description, icon, value, max, invalid, onChange }) => {
  const answered = value !== null && value !== undefined;
  const count = answered ? Number(value) : null;

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors ${
        invalid ? "border-red-500 bg-red-50/60 ring-2 ring-red-500/15" : "border-slate-200"
      }`}
    >
      <div className="flex gap-3 items-center min-w-0">
        <span className="hidden sm:flex flex-shrink-0 w-9 h-9 rounded-full bg-[#0d1b2e]/5 items-center justify-center [&_svg]:w-4 [&_svg]:h-4">
          {icon}
        </span>
        <div className="min-w-0">
          <div className="text-sm text-[#0d1b2e] font-semibold">{label}</div>
          <div className={`text-xs whitespace-pre-line break-words ${invalid ? "text-red-600 font-medium" : "text-gray-500"}`}>
            {invalid ? "Please choose a number (0 if none)" : description}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <button
          type="button"
          aria-label={`Fewer ${label}`}
          className={btn}
          onClick={() => onChange(count === null ? 0 : Math.max(0, count - 1))}
          disabled={count === 0}
        >
          −
        </button>
        <span
          className={`w-5 text-center font-semibold ${answered ? "text-[#0d1b2e]" : invalid ? "text-red-600" : "text-slate-400"}`}
          aria-label={answered ? `${count}` : "Not answered"}
        >
          {answered ? count : "–"}
        </span>
        <button
          type="button"
          aria-label={`More ${label}`}
          className={btn}
          onClick={() => onChange(count === null ? Math.min(1, max) : Math.min(max, count + 1))}
          disabled={max <= 0 || (count !== null && count >= max)}
        >
          +
        </button>
      </div>
    </div>
  );
};

export default LuggageCounter;
