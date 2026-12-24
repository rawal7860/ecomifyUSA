// State filing fees charged for forming a company, in USD.
// Used by the state pages, the checkout and the server, so every price matches.
export interface FormationState { name: string; code: string; fee: number }

export const FORMATION_STATES: FormationState[] = [
  { name: "Wyoming", code: "WY", fee: 100 },
  { name: "Delaware", code: "DE", fee: 90 },
  { name: "Colorado", code: "CO", fee: 50 },
  { name: "Nevada", code: "NV", fee: 425 },
  { name: "New Mexico", code: "NM", fee: 50 },
  { name: "Florida", code: "FL", fee: 125 },
  { name: "Texas", code: "TX", fee: 300 },
  { name: "Arizona", code: "AZ", fee: 50 },
  { name: "California", code: "CA", fee: 70 },
  { name: "New York", code: "NY", fee: 200 },
  { name: "Illinois", code: "IL", fee: 150 },
  { name: "Ohio", code: "OH", fee: 99 },
  { name: "Georgia", code: "GA", fee: 100 },
  { name: "North Carolina", code: "NC", fee: 125 },
  { name: "Washington", code: "WA", fee: 180 },
  { name: "Oregon", code: "OR", fee: 100 },
  { name: "Michigan", code: "MI", fee: 50 },
  { name: "Pennsylvania", code: "PA", fee: 125 },
  { name: "New Jersey", code: "NJ", fee: 125 },
  { name: "Virginia", code: "VA", fee: 100 },
  { name: "Massachusetts", code: "MA", fee: 500 },
  { name: "Tennessee", code: "TN", fee: 300 },
  { name: "Indiana", code: "IN", fee: 95 },
  { name: "Missouri", code: "MO", fee: 50 },
  { name: "Maryland", code: "MD", fee: 100 },
  { name: "Wisconsin", code: "WI", fee: 130 },
  { name: "Minnesota", code: "MN", fee: 155 },
  { name: "South Carolina", code: "SC", fee: 110 },
  { name: "Alabama", code: "AL", fee: 200 },
  { name: "Louisiana", code: "LA", fee: 100 },
  { name: "Kentucky", code: "KY", fee: 40 },
  { name: "Oklahoma", code: "OK", fee: 100 },
  { name: "Connecticut", code: "CT", fee: 120 },
  { name: "Iowa", code: "IA", fee: 50 },
  { name: "Mississippi", code: "MS", fee: 50 },
  { name: "Arkansas", code: "AR", fee: 45 },
  { name: "Kansas", code: "KS", fee: 160 },
  { name: "Utah", code: "UT", fee: 54 },
  { name: "Idaho", code: "ID", fee: 100 },
  { name: "Hawaii", code: "HI", fee: 50 },
  { name: "New Hampshire", code: "NH", fee: 100 },
  { name: "Maine", code: "ME", fee: 175 },
  { name: "Montana", code: "MT", fee: 70 },
  { name: "Rhode Island", code: "RI", fee: 150 },
  { name: "West Virginia", code: "WV", fee: 100 },
  { name: "Nebraska", code: "NE", fee: 100 },
  { name: "South Dakota", code: "SD", fee: 150 },
  { name: "North Dakota", code: "ND", fee: 135 },
  { name: "Alaska", code: "AK", fee: 250 },
  { name: "Vermont", code: "VT", fee: 125 },
  { name: "District of Columbia", code: "DC", fee: 220 },
];

export const STATES_BY_NAME = [...FORMATION_STATES].sort((a, b) => a.name.localeCompare(b.name));

export function stateName(code: string) {
  return FORMATION_STATES.find((s) => s.code === code)?.name || code;
}
