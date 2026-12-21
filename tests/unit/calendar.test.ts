import { describe, expect, it } from "vitest";

import { generatePeriods, localDate, quarterOf, weekOf } from "@/core/calendar";

describe("calendário de gestão", () => {
  it("RN-EXE-004: a data local depende do fuso da organização", () => {
    const instant = new Date("2027-01-04T01:30:00Z"); // domingo 22h30 em São Paulo, segunda em UTC
    expect(localDate(instant, "America/Sao_Paulo")).toBe("2027-01-03");
    expect(localDate(instant, "Europe/Lisbon")).toBe("2027-01-04");
  });

  it("RN-EXE-004: a semana é a que contém a data local, segundo o início configurado", () => {
    expect(weekOf("2027-01-13", 1)).toEqual({ starts_on: "2027-01-11", ends_on: "2027-01-17" }); // segunda
    expect(weekOf("2027-01-13", 7)).toEqual({ starts_on: "2027-01-10", ends_on: "2027-01-16" }); // domingo
    expect(weekOf("2027-01-11", 1).starts_on).toBe("2027-01-11");
  });

  it("trimestres seguem o mês de início do ano fiscal", () => {
    expect(quarterOf("2026-12-20", 1)).toMatchObject({ starts_on: "2026-10-01", ends_on: "2026-12-31", quarter: 4, fiscalYear: 2026 });
    expect(quarterOf("2026-12-20", 4)).toMatchObject({ starts_on: "2026-10-01", ends_on: "2026-12-31", quarter: 3, fiscalYear: 2026 });
    expect(quarterOf("2027-02-10", 4)).toMatchObject({ starts_on: "2027-01-01", quarter: 4, fiscalYear: 2026 });
  });

  it("gera semanas, meses, trimestres e ano fiscal sem buracos", () => {
    const periods = generatePeriods({ timezone: "America/Sao_Paulo", week_starts_on: 1, fiscal_year_start_month: 1 }, "2027-01-01", "2027-03-31");
    const weeks = periods.filter((p) => p.period_type === "week");
    for (let i = 1; i < weeks.length; i++) expect(weeks[i].starts_on > weeks[i - 1].ends_on).toBe(true);
    expect(weeks[0]).toMatchObject({ starts_on: "2026-12-28", label: "Sem 01/2027 (28 dez–3 jan)" });
    expect(periods.filter((p) => p.period_type === "month")).toHaveLength(3);
    expect(periods.filter((p) => p.period_type === "quarter").map((p) => p.label)).toEqual(["T1 2027"]);
    expect(periods.find((p) => p.period_type === "fiscal_year")?.ends_on).toBe("2027-12-31");
  });
});
