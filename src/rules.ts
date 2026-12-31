export type Status = "PASS" | "WARNING" | "CRITICAL" | "MANUAL" | "UNAVAILABLE";
export type Row = Record<string, any>;
export type Section = { rows: Row[]; error: string | null };
export type Scan = Record<string, Section>;
export type Finding = { name: string; status: Status; why: string; evidence: string };

export function evaluate(s: Scan): Finding[] {
  const out: Finding[] = [];
  const add = (name: string, status: Status, why: string, ev: unknown = "") =>
    out.push({ name, status, why, evidence: typeof ev === "string" ? ev : JSON.stringify(ev) });
  const inventory: [string, string][] = [["cpu","Processor"],["ram","Memory"],["disk","Storage"],["gpu","Graphics and display"],["os","Windows"],["net","Network adapters"],["usb","USB devices"]];
  for (const [key, name] of inventory) {
    const sec = s[key];
    if (!sec?.rows.length) add(name, "UNAVAILABLE", "Windows did not return this data. It is not a pass.", sec?.error ?? "No rows");
    else add(name, "PASS", "Detected. Compare these details with the seller's listing. This does not prove parts are original.", sec.rows);
  }
  const smart = s.smart?.rows ?? [];
  const health = s.health?.rows ?? [];
  if (smart.some(r => r.PredictFailure === true) || health.some(r => r.HealthStatus === 2))
    add("Drive health", "CRITICAL", "A drive reports failure. Do not buy without replacing it.", [...smart, ...health]);
  else if (health.some(r => r.HealthStatus === 1)) add("Drive health", "WARNING", "Windows reports a drive warning.", health);
  else if (smart.length) add("Drive health", "PASS", "No drive failure predicted. This cannot guarantee future health.", smart);
  else add("Drive health", "UNAVAILABLE", "SMART prediction not readable. Try Run as administrator; some NVMe drives never expose it.", s.smart?.error ?? health);
  const design = Number(s.batteryDesign?.rows[0]?.DesignedCapacity);
  const full = Number(s.batteryFull?.rows[0]?.FullChargedCapacity);
  if (design > 0 && full > 0) {
    const wear = Math.max(0, Math.round((1 - full / design) * 100));
    add("Battery wear", wear >= 40 ? "CRITICAL" : wear >= 20 ? "WARNING" : "PASS",
      `${wear}% capacity lost (first battery).`, `Design ${design} mWh, full charge ${full} mWh`);
  } else add("Battery wear", "UNAVAILABLE", "Capacity not reported. Test runtime unplugged.", s.batteryDesign?.error ?? "");
  const drv = s.problems;
  if (!drv || drv.error) add("Drivers and devices", "UNAVAILABLE", "Device errors could not be checked.", drv?.error ?? "");
  else add("Drivers and devices", drv.rows.length ? "WARNING" : "PASS",
    drv.rows.length ? "Devices report errors or are disabled." : "No device errors reported.", drv.rows);
  add("Temperature sensors", s.thermal?.rows.length ? "PASS" : "UNAVAILABLE",
    s.thermal?.rows.length ? "A firmware thermal zone is readable (not necessarily CPU temperature)." : "No sensor readable. Often needs administrator; absence alone is not a fault.",
    s.thermal?.rows.length ? s.thermal.rows : s.thermal?.error ?? "");
  return out;
}

export function risk(f: Finding[]): string {
  if (f.some(x => x.status === "CRITICAL")) return "HIGH RISK";
  if (f.some(x => x.status === "WARNING")) return "CAUTION";
  if (f.some(x => x.status === "UNAVAILABLE" || x.status === "MANUAL")) return "INCOMPLETE: unverified items remain";
  return "NO PROBLEMS DETECTED";
}
