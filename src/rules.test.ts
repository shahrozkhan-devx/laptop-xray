import { expect, test } from "vitest";
import { evaluate, risk } from "./rules";
const sec = (...rows: any[]) => ({ rows, error: null });
test("missing data never passes", () => expect(evaluate({}).every(f => f.status === "UNAVAILABLE")).toBe(true));
test("heavy battery wear is high risk", () =>
  expect(risk(evaluate({ batteryDesign: sec({ DesignedCapacity: 50000 }), batteryFull: sec({ FullChargedCapacity: 25000 }) }))).toBe("HIGH RISK"));
