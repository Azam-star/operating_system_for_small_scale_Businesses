"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export default function SearchBox({ initialQuery }: { initialQuery: string }) {
  const [value, setValue] = useState(initialQuery);
  const router = useRouter();
  const params = useSearchParams();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(params.toString());
    if (value.trim()) {
      next.set("q", value.trim());
    } else {
      next.delete("q");
    }
    router.push(`/inventory?${next.toString()}`);
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search products by name…"
        className="dos-input max-w-sm"
      />
      <button type="submit" className="dos-btn dos-btn-secondary">
        Search
      </button>
      {value ? (
        <button
          type="button"
          className="dos-btn dos-btn-secondary"
          onClick={() => {
            setValue("");
            router.push("/inventory");
          }}
        >
          Clear
        </button>
      ) : null}
    </form>
  );
}
