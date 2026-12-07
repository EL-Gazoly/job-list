"use client";
import { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveCode } from "@/lib/useCode";

export function Unlock({ what, error }: { what: string; error?: string }) {
  const [v, setV] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) saveCode(v.trim()); }} className="mx-auto mt-10 grid max-w-sm gap-3 text-center">
      <div className="mx-auto grid size-11 place-items-center rounded-2xl bg-white/5"><Lock className="size-5 text-indigo-300" /></div>
      <p className="text-sm text-white/60">{what} is private. Enter your access code to open it.</p>
      <Input type="password" autoComplete="off" value={v} onChange={(e) => setV(e.target.value)} placeholder="Access code" aria-label="Access code" className="h-11 border-white/10 bg-white/5" />
      {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}
      <Button type="submit" disabled={!v.trim()}>Unlock</Button>
    </form>
  );
}
