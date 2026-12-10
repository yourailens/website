"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AllClientsLink } from "@/components/planner/ClientWorkDesk";

export default function ClientCreate() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const title = name.trim();

  async function create() {
    if (!title || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/planner/clients", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: title }),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!res.ok || !data.id) {
        setError(data.error || "Could not add the client");
        setBusy(false);
        return;
      }
      window.location.assign(`/planner/clients/${data.id}`);
    } catch {
      setError("The planner did not answer. Refresh the page and try again.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1080px] text-white">
      <AllClientsLink />
      <form
        className="mt-16 max-w-[680px]"
        onSubmit={(event) => {
          event.preventDefault();
          void create();
        }}
      >
        <label htmlFor="client-name" className="text-[15px] text-white/55">
          New client
        </label>
        <input
          id="client-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Their name"
          autoFocus
          className="mt-3 w-full border-b border-white/20 bg-transparent pb-3 text-[clamp(2.2rem,6vw,3.4rem)] font-bold leading-none tracking-tight text-white outline-none placeholder:text-white/20 focus:border-[#2f6cff]"
        />
        {error ? <p className="mt-4 text-[14px] text-[#ffb4b4]">{error}</p> : null}
        <div className="mt-8 flex items-center gap-5">
          <button
            type="submit"
            disabled={busy || !title}
            className="inline-flex h-12 items-center rounded-full bg-[#2f6cff] px-6 text-[15px] font-semibold text-white shadow-[0_12px_28px_-12px_rgba(47,108,255,1)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Creating" : "Create client"}
          </button>
          <button type="button" onClick={() => router.push("/planner/clients")} className="text-[15px] text-white/45 hover:text-white">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
