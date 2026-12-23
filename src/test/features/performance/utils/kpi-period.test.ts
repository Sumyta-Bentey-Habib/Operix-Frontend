import { describe, expect, it } from "vitest";
import { formatKpiPeriodLabel, shiftKpiPeriod } from "@/features/performance/utils/kpi-period";

describe("KPI period helpers", () => {
  it("shifts monthly periods across year boundaries", () => {
    expect(shiftKpiPeriod("2026-12", "MONTHLY", 1)).toBe("2027-01");
    expect(shiftKpiPeriod("2027-01", "MONTHLY", -1)).toBe("2026-12");
    expect(formatKpiPeriodLabel("2027-01", "MONTHLY")).toBe("Jan 2027");
  });

  it("shifts ISO weeks across year boundaries including W53", () => {
    expect(shiftKpiPeriod("2026-W53", "WEEKLY", 1)).toBe("2027-W01");
    expect(shiftKpiPeriod("2027-W01", "WEEKLY", -1)).toBe("2026-W53");
    expect(shiftKpiPeriod("2026-W52", "WEEKLY", 1)).toBe("2026-W53");
    expect(formatKpiPeriodLabel("2026-W53", "WEEKLY")).toBe("Week 53, 2026");
  });

  it("returns malformed periods unchanged rather than inventing a date", () => {
    expect(shiftKpiPeriod("bad", "MONTHLY", 1)).toBe("bad");
    expect(shiftKpiPeriod("bad", "WEEKLY", 1)).toBe("bad");
  });
});
