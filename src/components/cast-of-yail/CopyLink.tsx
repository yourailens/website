"use client";

import { useState } from "react";

export default function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        const url = `${window.location.origin}${path}`;
        let ok = false;
        try {
          await navigator.clipboard.writeText(url);
          ok = true;
        } catch {
          const input = document.createElement("input");
          input.value = url;
          document.body.appendChild(input);
          input.select();
          ok = document.execCommand("copy");
          input.remove();
        }
        setCopied(ok);
        if (ok) window.setTimeout(() => setCopied(false), 1600);
      }}
      className="border border-sky-400/40 bg-sky-400/10 px-3 py-1.5 text-xs text-sky-100 hover:border-sky-300 hover:bg-sky-400/20"
    >
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}
