/**
 * Calendário de gestão (spec E2, RN-EXE-004; dicionário E2, org_periods).
 * Datas de período são datas locais da organização, no formato YYYY-MM-DD.
 * Toda a aritmética usa datas UTC "puras" para não depender do fuso do servidor.
 */
export type PeriodType = "week" | "month" | "quarter" | "fiscal_year";

export type CalendarSettings = {
  timezone: string;
  /** 1 = segunda ... 7 = domingo. */
  week_starts_on: number;
  /** 1 a 12. */
  fiscal_year_start_month: number;
};

export type PeriodRange = { period_type: PeriodType; starts_on: string; ends_on: string; label: string };

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MONTH_NAMES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

const parse = (d: string) => new Date(`${d}T00:00:00Z`);
const fmt = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(date: string, days: number): string {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + days);
  return fmt(d);
}

export function addMonths(date: string, months: number): string {
  const d = parse(date);
  return fmt(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, d.getUTCDate())));
}

/** Dias entre duas datas (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / 86_400_000);
}

/** RN-EXE-004: a data local de um instante no fuso da organização. */
export function localDate(instant: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(instant);
}

/** Dia da semana ISO de uma data local: 1 = segunda ... 7 = domingo. */
export function isoWeekday(date: string): number {
  return ((parse(date).getUTCDay() + 6) % 7) + 1;
}

/** Instante (UTC) de uma data e hora locais ("HH:MM") no fuso da organização. */
export function zonedInstant(date: string, time: string, timezone: string): Date {
  const [h, m] = time.split(":").map(Number);
  const guess = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), h, m);
  const offsetAt = (instant: number) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(new Date(instant));
    const get = (t: string) => +parts.find((p) => p.type === t)!.value;
    return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute")) - instant;
  };
  const first = guess - offsetAt(guess);
  return new Date(guess - offsetAt(first));
}

/** Semana que contém a data local (RN-EXE-004). */
export function weekOf(date: string, weekStartsOn: number): { starts_on: string; ends_on: string } {
  const isoWeekday = ((parse(date).getUTCDay() + 6) % 7) + 1; // 1 = segunda ... 7 = domingo
  const back = (isoWeekday - weekStartsOn + 7) % 7;
  const starts_on = addDays(date, -back);
  return { starts_on, ends_on: addDays(starts_on, 6) };
}

/** Início do ano fiscal que contém a data. */
export function fiscalYearStart(date: string, fiscalStartMonth: number): string {
  const d = parse(date);
  const year = d.getUTCMonth() + 1 >= fiscalStartMonth ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return fmt(new Date(Date.UTC(year, fiscalStartMonth - 1, 1)));
}

/** Trimestre fiscal que contém a data. */
export function quarterOf(date: string, fiscalStartMonth: number) {
  const fyStart = fiscalYearStart(date, fiscalStartMonth);
  const d = parse(date);
  const f = parse(fyStart);
  const monthsIn = (d.getUTCFullYear() - f.getUTCFullYear()) * 12 + d.getUTCMonth() - f.getUTCMonth();
  const quarter = Math.floor(monthsIn / 3) + 1;
  const starts_on = addMonths(fyStart, (quarter - 1) * 3);
  // [Hipótese] O ano fiscal leva o número do ano civil em que começa (igual ao civil quando começa em janeiro).
  return { starts_on, ends_on: addDays(addMonths(starts_on, 3), -1), quarter, fiscalYear: f.getUTCFullYear() };
}

export function cycleName(date: string, fiscalStartMonth: number): string {
  const q = quarterOf(date, fiscalStartMonth);
  return `T${q.quarter} ${q.fiscalYear}`;
}

function shortRange(a: string, b: string): string {
  const [da, db] = [parse(a), parse(b)];
  const ma = MONTHS[da.getUTCMonth()];
  const mb = MONTHS[db.getUTCMonth()];
  return ma === mb ? `${da.getUTCDate()}–${db.getUTCDate()} ${mb}` : `${da.getUTCDate()} ${ma}–${db.getUTCDate()} ${mb}`;
}

/** Períodos que se sobrepõem ao intervalo [from, to], de cada tipo. */
export function generatePeriods(settings: CalendarSettings, from: string, to: string): PeriodRange[] {
  const out: PeriodRange[] = [];

  for (let w = weekOf(from, settings.week_starts_on); w.starts_on <= to; w = weekOf(addDays(w.starts_on, 7), settings.week_starts_on)) {
    // A semana pertence ao ano fiscal em que termina: a que contém o dia 1 do ano é a semana 01.
    const fy = fiscalYearStart(w.ends_on, settings.fiscal_year_start_month);
    const firstWeek = weekOf(fy, settings.week_starts_on).starts_on;
    const n = Math.floor(daysBetween(firstWeek, w.starts_on) / 7) + 1;
    out.push({
      period_type: "week",
      ...w,
      label: `Sem ${String(n).padStart(2, "0")}/${parse(fy).getUTCFullYear()} (${shortRange(w.starts_on, w.ends_on)})`,
    });
  }

  const firstMonth = `${from.slice(0, 7)}-01`;
  for (let m = firstMonth; m <= to; m = addMonths(m, 1)) {
    const d = parse(m);
    out.push({ period_type: "month", starts_on: m, ends_on: addDays(addMonths(m, 1), -1), label: `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}` });
  }

  for (let q = quarterOf(from, settings.fiscal_year_start_month); q.starts_on <= to; q = quarterOf(addMonths(q.starts_on, 3), settings.fiscal_year_start_month)) {
    out.push({ period_type: "quarter", starts_on: q.starts_on, ends_on: q.ends_on, label: `T${q.quarter} ${q.fiscalYear}` });
  }

  for (let y = fiscalYearStart(from, settings.fiscal_year_start_month); y <= to; y = addMonths(y, 12)) {
    out.push({ period_type: "fiscal_year", starts_on: y, ends_on: addDays(addMonths(y, 12), -1), label: `Ano fiscal ${parse(y).getUTCFullYear()}` });
  }

  return out;
}
