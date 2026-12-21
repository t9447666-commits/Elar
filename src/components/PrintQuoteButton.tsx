"use client";

import React from "react";

export default function PrintQuoteButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="px-4 py-2 rounded-md bg-[#d97706] hover:bg-[#b45309] text-white text-sm font-semibold shadow-sm print:hidden"
    >
      Печать / Сохранить в PDF
    </button>
  );
}
