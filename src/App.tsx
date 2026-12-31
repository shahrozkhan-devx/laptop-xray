import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { evaluate, risk, Finding, Scan } from "./rules";
import ManualTests, { TESTS } from "./ManualTests";

const esc = (s: string) => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

export default function App() {
  const [auto, setAuto] = useState<Finding[]>([]);
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"scan" | "manual">("scan");
  const [log, setLog] = useState<string[]>(["Ready. Read-only hardware queries."]);
  const note = (m: string) => setLog(l => [...l, `${new Date().toLocaleTimeString()}  ${m}`]);
  const all: Finding[] = [...auto, ...TESTS.map((n): Finding => ({
    name: n, evidence: "Operator observation",
    status: n in manual ? (manual[n] ? "PASS" : "CRITICAL") : "MANUAL",
    why: n in manual ? (manual[n] ? "You confirmed it works." : "You reported a problem.") : "Not tested yet.",
  }))];

  async function scan() {
    setBusy(true); setAuto([]); note("Querying Windows hardware data...");
    try {
      const data = await invoke<Scan>("scan");
      Object.entries(data).forEach(([k, v]) => note(`${k}: ${v.error ?? v.rows.length + " record(s)"}`));
      setAuto(evaluate(data));
    } catch (e) { note(`Scan failed: ${e}`); }
    setBusy(false);
  }
  async function save() {
    const html = `<!doctype html><meta charset="utf-8"><title>LAPTOP X-RAY report</title><body style="font-family:sans-serif"><h1>LAPTOP X-RAY: ${risk(all)}</h1><p>${new Date().toLocaleString()}. Software checks cannot certify originality or future reliability.</p>` +
      all.map(f => `<h3>${f.status}: ${esc(f.name)}</h3><p>${esc(f.why)}</p><pre style="white-space:pre-wrap">${esc(f.evidence)}</pre>`).join("");
    try { note(`Report saved: ${await invoke<string>("save_report", { html })}`); }
    catch (e) { note(`Save failed: ${e}`); }
  }
  return <main className="max-w-5xl mx-auto p-6 space-y-4">
    <header className="relative h-24 overflow-hidden border-b border-cyan-800">
      <h1 className="text-5xl tracking-wide text-cyan-300">LAPTOP X-RAY</h1>
      {busy && <div className="beam" />}
    </header>
    <nav className="flex flex-wrap gap-2">
      <button onClick={scan} disabled={busy}>{busy ? "Scanning..." : "Start scan"}</button>
      <button onClick={() => setTab(tab === "scan" ? "manual" : "scan")}>{tab === "scan" ? "Manual tests" : "Scan results"}</button>
      <button onClick={save} disabled={!auto.length}>Save HTML report</button>
      <button onClick={() => { document.querySelectorAll("details").forEach(d => (d.open = true)); window.print(); }} disabled={!auto.length}>Save as PDF (choose the USB)</button>
    </nav>
    {busy && <progress className="w-full" />}
    {auto.length > 0 && <h2 className="text-2xl">Buying risk: {risk(all)}</h2>}
    <div hidden={tab !== "scan"} className="space-y-2">
      {all.map(f => <details key={f.name} className="border border-cyan-900 p-3">
        <summary><b className={f.status}>{f.status === "MANUAL" ? "MANUAL TEST" : f.status}</b> {f.name}: {f.why}</summary>
        <pre className="whitespace-pre-wrap text-xs mt-2">{f.evidence}</pre>
      </details>)}
    </div>
    {tab === "manual" && <ManualTests results={manual} set={(n, ok) => setManual(m => ({ ...m, [n]: ok }))} />}
    <pre className="bg-black text-green-400 text-xs p-3 max-h-40 overflow-auto">{log.join("\n")}</pre>
  </main>;
}
