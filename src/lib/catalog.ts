import { FORMATION_STATES, stateName } from "@/lib/formationStates";
import { renewalStateFee } from "@/lib/annualReports";
import { convertGBPtoUSD, ukData } from "@/lib/ukData";

/**
 * Every service a client can order, with its price, questions and documents.
 * To change a price, edit it here. The website, checkout and Stripe all use it.
 * A service without an instant price goes to "quote": the client places the order,
 * you set the price in /admin, and the client then pays from the portal.
 */

export type FieldType = "text" | "textarea" | "date" | "number" | "select" | "state" | "states" | "checkbox";

export interface ServiceField {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  /** For type "states": the most states that can be picked. */
  maxStates?: number;
}

export interface RequiredDocument { label: string; required: boolean; help?: string }

export interface LineItem { label: string; amount: number }

export interface PriceResult { lineItems: LineItem[]; total: number; quote: boolean }

export type Selections = Record<string, string | string[] | boolean | number | undefined>;

export type ServiceCategory = "Company formation" | "Renewals and annual filings" | "Sales tax" | "Federal tax" | "Other";

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  summary: string;
  priceLabel: string;
  fields: ServiceField[];
  documents: RequiredDocument[];
  price: (s: Selections) => PriceResult;
}

export const PRICES = {
  usFormation: 150,
  einAddon: 50,
  einOnly: 100,
  ukFormationGBP: 150,
  ukVatGBP: 75,
  ukAnnualGBP: 200,
  starterBundle: 400,
  salesTaxSetup: 500,
  permitRecovery: 500,
  annualRenewal: 60,
  filing: { Monthly: 150, Quarterly: 120, Annual: 300 } as Record<string, number>,
  corporateReturn: 800,
  partnershipReturn: 700,
  bookkeepingPerYear: 500,
};

const ID_DOC: RequiredDocument = { label: "Passport or government ID", required: true, help: "Clear colour copy, all corners visible" };
const ADDRESS_DOC: RequiredDocument = { label: "Proof of address", required: true, help: "Utility bill or bank statement from the last 3 months" };
const COMPANY_DOC: RequiredDocument = { label: "Company formation document", required: true, help: "Articles or Certificate of Organization" };
const EIN_DOC: RequiredDocument = { label: "EIN letter", required: true, help: "IRS letter CP 575 or 147C" };

const companyName: ServiceField = { key: "companyName", label: "Company name", type: "text", required: true };
const entityOptions = [
  { value: "LLC", label: "Limited Liability Company (LLC)" },
  { value: "Corporation", label: "C Corporation" },
  { value: "S-Corp", label: "S Corporation" },
];

const fixed = (label: string, amount: number): PriceResult => ({ lineItems: [{ label, amount }], total: amount, quote: false });
const sum = (lineItems: LineItem[]): PriceResult => ({ lineItems, total: lineItems.reduce((t, i) => t + i.amount, 0), quote: false });
const quote = (): PriceResult => ({ lineItems: [], total: 0, quote: true });
/** Service fee plus the official state fee. LLCs only: corporation fees depend on shares, assets or income. */
function renewal(state: string, entity: Selections[string]): PriceResult {
  if (!state || !entity) return sum([]);
  const fee = entity === "LLC" ? renewalStateFee(state) : null;
  if (fee === null) return quote();
  return sum([{ label: "Renewal service", amount: PRICES.annualRenewal }, { label: `Official ${stateName(state)} fee`, amount: fee }]);
}
const list = (value: Selections[string]) => (Array.isArray(value) ? value : []);

export const SERVICES: Service[] = [
  {
    id: "us-company-formation",
    name: "US company formation",
    category: "Company formation",
    summary: "Your LLC or corporation formed in any US state, with a registered agent for the first year.",
    priceLabel: `$${PRICES.usFormation} + state fee`,
    fields: [
      { key: "state", label: "State", type: "state", required: true },
      { key: "entity", label: "Company type", type: "select", required: true, options: entityOptions },
      { ...companyName, label: "Company name, first choice", placeholder: "Example Trading LLC" },
      { key: "companyName2", label: "Company name, second choice", type: "text", help: "Used if your first choice is taken" },
      { key: "activity", label: "What will the business do?", type: "text", required: true, placeholder: "Selling home goods on Amazon" },
      { key: "owners", label: "Owners and ownership", type: "textarea", required: true, placeholder: "Full name, 100%", help: "One owner per line" },
      { key: "ein", label: `Add EIN (US tax ID) for $${PRICES.einAddon}`, type: "checkbox" },
    ],
    documents: [ID_DOC, ADDRESS_DOC],
    price: (s) => {
      const state = FORMATION_STATES.find((x) => x.code === s.state);
      const items: LineItem[] = [{ label: "Formation service", amount: PRICES.usFormation }];
      if (state) items.push({ label: `${state.name} state fee`, amount: state.fee });
      if (s.ein) items.push({ label: "EIN registration", amount: PRICES.einAddon });
      return sum(items);
    },
  },
  {
    id: "starter-bundle",
    name: "Wyoming LLC, EIN and 4 sales tax permits",
    category: "Company formation",
    summary: "Wyoming LLC, EIN without an SSN and sales tax permits in four states of your choice.",
    priceLabel: `$${PRICES.starterBundle}`,
    fields: [
      { ...companyName, label: "Company name, first choice" },
      { key: "companyName2", label: "Company name, second choice", type: "text" },
      { key: "activity", label: "What will the business do?", type: "text", required: true },
      { key: "owners", label: "Owners and ownership", type: "textarea", required: true, help: "One owner per line" },
      { key: "states", label: "Sales tax permit states", type: "states", required: true, maxStates: 4, help: "Pick up to 4" },
    ],
    documents: [ID_DOC, ADDRESS_DOC],
    price: () => fixed("Wyoming LLC, EIN and 4 permits", PRICES.starterBundle),
  },
  {
    id: "uk-company-formation",
    name: "UK limited company formation",
    category: "Company formation",
    summary: "Companies House registration for England, Scotland, Wales or Northern Ireland.",
    priceLabel: `From $${convertGBPtoUSD(ukData.ENGLAND.formationFee + ukData.ENGLAND.confirmationStatementFee + PRICES.ukFormationGBP)}`,
    fields: [
      { key: "country", label: "Country", type: "select", required: true, options: Object.values(ukData).map((c) => ({ value: c.id, label: c.name })) },
      {
        key: "entity", label: "Company type", type: "select", required: true, options: [
          { value: "Limited Company", label: "Limited Company (Ltd)" },
          { value: "Limited Liability Partnership", label: "Limited Liability Partnership (LLP)" },
          { value: "Public Limited Company", label: "Public Limited Company (PLC)" },
          { value: "Community Interest Company", label: "Community Interest Company (CIC)" },
        ],
      },
      { ...companyName, label: "Company name, first choice", placeholder: "Example Trading Ltd" },
      { key: "companyName2", label: "Company name, second choice", type: "text" },
      { key: "activity", label: "What will the business do?", type: "text", required: true },
      { key: "owners", label: "Directors and shareholders", type: "textarea", required: true, help: "One person per line, with share percentage" },
      { key: "vat", label: `Add VAT registration for $${convertGBPtoUSD(PRICES.ukVatGBP)}`, type: "checkbox" },
      { key: "annual", label: `Add annual tax filing (CT600) for $${convertGBPtoUSD(PRICES.ukAnnualGBP)}`, type: "checkbox" },
    ],
    documents: [ID_DOC, ADDRESS_DOC],
    price: (s) => {
      const country = Object.values(ukData).find((c) => c.id === s.country) || ukData.ENGLAND;
      // One conversion of the full amount, as on the UK pages, so the totals are identical.
      const gbp = country.formationFee + country.confirmationStatementFee + PRICES.ukFormationGBP;
      const base = convertGBPtoUSD(gbp);
      const items: LineItem[] = [{ label: "Formation service and Companies House fees", amount: base }];
      const withVat = gbp + (s.vat ? PRICES.ukVatGBP : 0);
      if (s.vat) items.push({ label: "VAT registration", amount: convertGBPtoUSD(withVat) - base });
      if (s.annual) items.push({ label: "Annual tax filing (CT600)", amount: convertGBPtoUSD(withVat + PRICES.ukAnnualGBP) - convertGBPtoUSD(withVat) });
      return sum(items);
    },
  },
  {
    id: "ein",
    name: "EIN (US tax ID)",
    category: "Company formation",
    summary: "EIN from the IRS for an existing company. No SSN needed.",
    priceLabel: `$${PRICES.einOnly}`,
    fields: [
      companyName,
      { key: "state", label: "State of formation", type: "state", required: true },
      { key: "responsibleParty", label: "Responsible party", type: "text", required: true, help: "Full name of the owner who controls the company" },
    ],
    documents: [COMPANY_DOC, ID_DOC],
    price: () => fixed("EIN registration", PRICES.einOnly),
  },
  {
    id: "annual-renewal",
    name: "LLC annual report and renewal",
    category: "Renewals and annual filings",
    summary: "Annual or biennial report filed with your state so the company stays in good standing.",
    priceLabel: `$${PRICES.annualRenewal} + official state fee`,
    fields: [
      { key: "state", label: "State", type: "state", required: true },
      companyName,
      { key: "entity", label: "Company type", type: "select", required: true, options: entityOptions },
      { key: "formedOn", label: "Formation date", type: "date", required: true },
      { key: "fileNumber", label: "State file number", type: "text", help: "If you have it" },
      { key: "changes", label: "Changes to address, owners or agent", type: "textarea", help: "Leave empty if nothing changed" },
    ],
    documents: [{ ...COMPANY_DOC, required: false }, { label: "Notice from the state", required: false }],
    price: (s) => renewal(String(s.state || ""), s.entity),
  },
  {
    id: "registered-agent-renewal",
    name: "Registered agent renewal",
    category: "Renewals and annual filings",
    summary: "Another year of registered agent service in your state.",
    priceLabel: "Quote by state",
    fields: [{ key: "state", label: "State", type: "state", required: true }, companyName],
    documents: [],
    price: quote,
  },
  {
    id: "delaware-franchise-tax",
    name: "Delaware franchise tax and annual report",
    category: "Renewals and annual filings",
    summary: "Delaware annual tax for LLCs, or annual report and franchise tax for corporations.",
    priceLabel: `LLC: $${PRICES.annualRenewal} + state tax`,
    fields: [
      companyName,
      { key: "entity", label: "Company type", type: "select", required: true, options: entityOptions },
      { key: "fileNumber", label: "Delaware file number", type: "text" },
      { key: "shares", label: "Authorized and issued shares", type: "text", help: "Corporations only" },
      { key: "grossAssets", label: "Total gross assets (USD)", type: "text", help: "Corporations only" },
    ],
    documents: [{ label: "Franchise tax notice", required: false }],
    price: (s) => renewal("DE", s.entity),
  },
  {
    id: "sales-tax-filing",
    name: "Sales tax return filing",
    category: "Sales tax",
    summary: "One filing period prepared and filed in each state you choose.",
    priceLabel: `From $${PRICES.filing.Quarterly} per state`,
    fields: [
      companyName,
      { key: "frequency", label: "Filing frequency", type: "select", required: true, options: Object.entries(PRICES.filing).map(([value, amount]) => ({ value, label: `${value}, $${amount} per state` })) },
      { key: "period", label: "Period to file", type: "text", required: true, placeholder: "November 2026" },
      { key: "states", label: "States", type: "states", required: true, maxStates: 51 },
      { key: "platforms", label: "Where do you sell?", type: "text", placeholder: "Amazon, Shopify" },
    ],
    documents: [{ label: "Sales report for the period", required: true, help: "Export from your store or marketplace" }],
    price: (s) => {
      const rate = PRICES.filing[String(s.frequency)];
      const count = list(s.states).length;
      if (!rate || !count) return sum([]);
      return fixed(`${s.frequency} filing, ${count} ${count === 1 ? "state" : "states"} x $${rate}`, rate * count);
    },
  },
  {
    id: "sales-tax-setup",
    name: "Sales tax compliance setup",
    category: "Sales tax",
    summary: "Nexus audit, product taxability mapping and TaxJar setup. Monthly service of $150 is billed separately after setup.",
    priceLabel: `$${PRICES.salesTaxSetup} setup`,
    fields: [
      companyName,
      { key: "platforms", label: "Where do you sell?", type: "text", required: true, placeholder: "Amazon, Shopify" },
      { key: "states", label: "States where you are registered now", type: "states", maxStates: 51 },
    ],
    documents: [{ label: "Sales by state report", required: false }],
    price: () => fixed("Sales tax compliance setup", PRICES.salesTaxSetup),
  },
  {
    id: "permit-recovery",
    name: "Sales tax permit recovery",
    category: "Sales tax",
    summary: "We recover lost state logins, file late returns and close permits you do not need. Up to 4 states.",
    priceLabel: `$${PRICES.permitRecovery}, up to 4 states`,
    fields: [companyName, { key: "states", label: "States", type: "states", required: true, maxStates: 4 }, { key: "situation", label: "What happened?", type: "textarea" }],
    documents: [COMPANY_DOC, EIN_DOC, ID_DOC],
    price: () => fixed("Sales tax permit recovery, up to 4 states", PRICES.permitRecovery),
  },
  {
    id: "tax-exemption",
    name: "Amazon and Walmart tax exemption",
    category: "Sales tax",
    summary: "Tax-free wholesale purchases on Amazon, Walmart and other suppliers.",
    priceLabel: "Quote",
    fields: [companyName, { key: "platforms", label: "Platforms", type: "text", required: true, placeholder: "Amazon Business, Walmart" }],
    documents: [COMPANY_DOC, EIN_DOC, { label: "Sales tax permit", required: false }, ID_DOC],
    price: quote,
  },
  {
    id: "tax-return",
    name: "Federal tax return",
    category: "Federal tax",
    summary: "Form 1120, 1065, or 5472 for foreign-owned US companies.",
    priceLabel: `From $${PRICES.partnershipReturn}`,
    fields: [
      companyName,
      {
        key: "returnType", label: "Return", type: "select", required: true, options: [
          { value: "1120", label: `Corporate return (1120 or 1120-S), $${PRICES.corporateReturn}` },
          { value: "1065", label: `Partnership or multi-member LLC (1065), $${PRICES.partnershipReturn}` },
          { value: "5472", label: "Foreign-owned LLC (5472 with pro forma 1120), quote" },
        ],
      },
      { key: "taxYear", label: "Tax year", type: "number", required: true, min: 2015, max: 2035 },
      { key: "notes", label: "Anything we should know?", type: "textarea" },
    ],
    documents: [EIN_DOC, { label: "Profit and loss or bank statements", required: true }, { label: "Prior year return", required: false }],
    price: (s) => {
      if (s.returnType === "1120") return fixed(`Corporate tax return ${s.taxYear || ""}`.trim(), PRICES.corporateReturn);
      if (s.returnType === "1065") return fixed(`Partnership tax return ${s.taxYear || ""}`.trim(), PRICES.partnershipReturn);
      if (s.returnType === "5472") return quote();
      return sum([]);
    },
  },
  {
    id: "bookkeeping-cleanup",
    name: "Bookkeeping cleanup",
    category: "Federal tax",
    summary: "Past records brought up to date and ready for a tax return.",
    priceLabel: `$${PRICES.bookkeepingPerYear} per year`,
    fields: [companyName, { key: "years", label: "Number of years", type: "number", required: true, min: 1, max: 10 }],
    documents: [{ label: "Bank and card statements", required: true }],
    price: (s) => {
      const years = Number(s.years);
      if (!Number.isInteger(years) || years < 1 || years > 10) return sum([]);
      return fixed(`Bookkeeping cleanup, ${years} ${years === 1 ? "year" : "years"}`, PRICES.bookkeepingPerYear * years);
    },
  },
  {
    id: "custom",
    name: "Something else",
    category: "Other",
    summary: "Tell us what you need, such as an amendment, dissolution or global selling support, and we send a price.",
    priceLabel: "Quote",
    fields: [{ ...companyName, required: false }, { key: "request", label: "What do you need?", type: "textarea", required: true }],
    documents: [],
    price: quote,
  },
];

export const CATEGORIES: ServiceCategory[] = ["Company formation", "Renewals and annual filings", "Sales tax", "Federal tax", "Other"];

export function getService(id: unknown) {
  return SERVICES.find((s) => s.id === id);
}

/** Checks and cleans what a customer entered. Runs in the browser and again on the server. */
export function validateSelections(service: Service, raw: Selections): { values: Selections; error?: string } {
  const values: Selections = {};
  for (const field of service.fields) {
    const input = raw?.[field.key];
    if (field.type === "checkbox") { values[field.key] = input === true; continue; }
    if (field.type === "states") {
      const codes = Array.from(new Set(list(input).filter((c) => FORMATION_STATES.some((s) => s.code === c))));
      if (field.required && !codes.length) return { values, error: `Choose at least one option for "${field.label}".` };
      if (field.maxStates && codes.length > field.maxStates) return { values, error: `Choose at most ${field.maxStates} states.` };
      values[field.key] = codes;
      continue;
    }
    const text = (typeof input === "string" || typeof input === "number" ? String(input) : "").trim().slice(0, 2000);
    if (!text) {
      if (field.required) return { values, error: `Fill in "${field.label}".` };
      continue;
    }
    if (field.type === "state" && !FORMATION_STATES.some((s) => s.code === text)) return { values, error: "Choose a valid state." };
    if (field.type === "select" && !field.options?.some((o) => o.value === text)) return { values, error: `Choose a valid option for "${field.label}".` };
    if (field.type === "date" && Number.isNaN(Date.parse(text))) return { values, error: `Enter a valid date for "${field.label}".` };
    if (field.type === "number") {
      const n = Number(text);
      if (!Number.isInteger(n) || (field.min !== undefined && n < field.min) || (field.max !== undefined && n > field.max)) {
        return { values, error: `"${field.label}" must be between ${field.min} and ${field.max}.` };
      }
    }
    values[field.key] = text;
  }
  return { values };
}

/** Turns stored answers into readable label and value pairs. */
export function describeDetails(serviceId: string | null | undefined, details: Selections | null | undefined) {
  const service = getService(serviceId);
  if (!service || !details) return [];
  return service.fields.flatMap((field) => {
    const value = details[field.key];
    if (value === undefined || value === "" || value === false || (Array.isArray(value) && !value.length)) return [];
    let text = String(value);
    if (value === true) text = "Yes";
    else if (Array.isArray(value)) text = value.map(stateName).join(", ");
    else if (field.type === "state") text = stateName(text);
    else if (field.options) text = field.options.find((o) => o.value === value)?.label || text;
    return [{ label: field.label, value: text }];
  });
}

export function money(amount: number | string | null | undefined) {
  const n = Number(amount || 0);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);
}
