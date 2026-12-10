"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Print checklist", className = "button button--ghost" }: { label?: string; className?: string }) {
  return <button type="button" className={className} onClick={() => window.print()}><Printer size={18} aria-hidden="true" /> {label}</button>;
}
