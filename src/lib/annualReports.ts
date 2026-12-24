/**
 * LLC annual report rules by state, last checked December 2026 against
 * llcuniversity.com and bizreport.com, plus state sources for DE, LA, WA and WY.
 * Clients are charged these fees at checkout, so check them again every January.
 * A fee written as one exact amount gives an instant price. Anything else becomes a quote.
 */
export type RenewalRule =
  | { kind: "none" }
  | { kind: "fixed"; month: number; day: number; every: 1 | 2; oddYears?: boolean; first?: number }
  | { kind: "anniversary"; every: 1 | 2 }
  | { kind: "quarter" };

export interface AnnualReport { report: string; fee: string; rule: RenewalRule }

const none = (report = "No LLC annual report"): AnnualReport => ({ report, fee: "$0", rule: { kind: "none" } });
const fixed = (report: string, fee: string, month: number, day: number): AnnualReport => ({ report, fee, rule: { kind: "fixed", month, day, every: 1 } });
const anniversary = (report: string, fee: string, every: 1 | 2 = 1): AnnualReport => ({ report, fee, rule: { kind: "anniversary", every } });

export const ANNUAL_REPORTS: Record<string, AnnualReport> = {
  AL: fixed("Business Privilege Tax Return", "Varies", 4, 15),
  AK: { report: "Biennial Report", fee: "$100", rule: { kind: "fixed", month: 1, day: 2, every: 2 } },
  AZ: none(),
  AR: fixed("Franchise Tax Report", "$150", 5, 1),
  CA: fixed("Franchise tax and Statement of Information", "$800 + $20", 4, 15),
  CO: anniversary("Periodic Report", "$25"),
  CT: fixed("Annual Report", "$80", 3, 31),
  DE: fixed("LLC annual tax", "$400", 6, 1),
  DC: { report: "Biennial Report", fee: "$300", rule: { kind: "fixed", month: 4, day: 1, every: 2, first: 1 } },
  FL: fixed("Annual Report", "$138.75", 5, 1),
  GA: fixed("Annual Registration", "$60", 4, 1),
  HI: { report: "Annual Report", fee: "About $15", rule: { kind: "quarter" } },
  ID: anniversary("Annual Report", "$0"),
  IL: anniversary("Annual Report", "$75"),
  IN: anniversary("Business Entity Report", "$32", 2),
  IA: { report: "Biennial Report", fee: "$30", rule: { kind: "fixed", month: 4, day: 1, every: 2, oddYears: true } },
  KS: { report: "Information Report", fee: "$90", rule: { kind: "fixed", month: 4, day: 15, every: 2 } },
  KY: fixed("Annual Report", "$15", 6, 30),
  LA: anniversary("Annual Report", "$35"),
  ME: fixed("Annual Report", "$85", 6, 1),
  MD: fixed("Annual Report and Personal Property Return", "$300 minimum", 4, 15),
  MA: anniversary("Annual Report", "$520"),
  MI: fixed("Annual Statement", "$25", 2, 15),
  MN: fixed("Annual Renewal", "$0", 12, 31),
  MS: fixed("Annual Report", "$0", 4, 15),
  MO: none(),
  MT: fixed("Annual Report", "$20", 4, 15),
  NE: { report: "Biennial Report", fee: "$13", rule: { kind: "fixed", month: 4, day: 1, every: 2, oddYears: true } },
  NV: anniversary("Annual List and business license", "$350"),
  NH: fixed("Annual Report", "$100", 4, 1),
  NJ: anniversary("Annual Report", "$75"),
  NM: none(),
  NY: anniversary("Biennial Statement", "$9", 2),
  NC: fixed("Annual Report", "$200", 4, 15),
  ND: fixed("Annual Report", "$50", 11, 15),
  OH: none(),
  OK: anniversary("Annual Certificate", "$25"),
  OR: anniversary("Annual Report", "$100"),
  PA: fixed("Annual Report", "$7", 9, 30),
  RI: fixed("Annual Report", "$50", 5, 1),
  SC: none("No annual report for most LLCs"),
  SD: anniversary("Annual Report", "$55"),
  TN: fixed("Annual Report", "$300 minimum", 4, 1),
  TX: fixed("Public Information Report and Franchise Tax", "$0", 5, 15),
  UT: anniversary("Annual Renewal", "$18"),
  VT: fixed("Annual Report", "$45", 3, 31),
  VA: anniversary("Annual Registration Fee", "$50"),
  WA: anniversary("Annual Report", "$70"),
  WV: fixed("Annual Report", "$25", 6, 30),
  WI: { report: "Annual Report", fee: "$25", rule: { kind: "quarter" } },
  WY: anniversary("Annual Report", "$60"),
};

/** The state fee in dollars, or null where it depends on the company and needs a quote. */
export function renewalStateFee(stateCode: string): number | null {
  const report = ANNUAL_REPORTS[stateCode];
  if (!report || report.rule.kind === "none" || !/^\$\d+(\.\d+)?$/.test(report.fee)) return null;
  return Number(report.fee.slice(1));
}

export interface NextRenewal { fileBy: Date; label: string; days: number }

const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const DAY = 86400000;

/**
 * Next renewal for a company. For states that go by the anniversary, the date is the
 * first day of that month (or quarter), so nobody is told a date that is too late.
 */
export function nextRenewal(stateCode: string, formedOn: string, today = new Date()): NextRenewal | null {
  const rule = ANNUAL_REPORTS[stateCode]?.rule;
  const [fy, fm] = formedOn.split("-").map(Number);
  if (!rule || rule.kind === "none" || !fy || !fm) return null;
  const now = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const every = rule.kind === "quarter" ? 1 : rule.every;
  let first = fy + every;
  if (rule.kind === "fixed" && rule.first) first = fy + rule.first;
  if (rule.kind === "fixed" && rule.oddYears) first = fy % 2 ? fy + 2 : fy + 1;

  for (let year = first; ; year += every) {
    let fileBy: Date;
    let windowEnd: Date;
    if (rule.kind === "fixed") {
      fileBy = windowEnd = utc(year, rule.month, rule.day);
    } else {
      const start = rule.kind === "quarter" ? Math.floor((fm - 1) / 3) * 3 + 1 : fm;
      fileBy = utc(year, start, 1);
      // Keep showing the renewal until its month or quarter is over.
      windowEnd = utc(year, start + (rule.kind === "quarter" ? 3 : 1), 0);
    }
    if (windowEnd.getTime() >= now) {
      return { fileBy, label: fmt(fileBy), days: Math.round((fileBy.getTime() - now) / DAY) };
    }
  }
}
