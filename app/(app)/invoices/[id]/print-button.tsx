"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      className="dos-btn dos-btn-secondary text-xs"
      onClick={() => window.print()}
    >
      Print
    </button>
  );
}
