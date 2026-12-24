/**
 * Public review profiles. Ratings and quotes were copied from the live profiles on the
 * date below. When they change, update the numbers here and the whole site follows.
 */
export const REVIEWS_CHECKED = "December 2026";

export const GOOGLE = { name: "Google", rating: 5.0, count: 24, url: "https://share.google/f9nkXPdE0lFha9arg", profile: "SalesTaxUS" };
export const TRUSTPILOT = { name: "Trustpilot", rating: 4.0, count: 4, url: "https://www.trustpilot.com/review/ecomifyusa.com", profile: "Ecomifyusa" };

export interface Review { source: "Google" | "Trustpilot"; name: string; about?: string; quote: string; url: string }

const trustpilot = (id: string) => `https://www.trustpilot.com/reviews/${id}`;

/** Short, word-for-word excerpts. Each card links to the full review. */
export const REVIEWS: Review[] = [
  { source: "Trustpilot", name: "Leon Hsu", about: "Shopify seller, China", quote: "Seamless U.S. sales tax compliance for our Shopify store from China", url: trustpilot("6b23856fd3572e3ae260ac96") },
  { source: "Google", name: "Brian Puebla", quote: "Fast service, great service, and easy communication!", url: GOOGLE.url },
  { source: "Trustpilot", name: "Pewcentric", about: "Washington B&O tax", quote: "Professional, responsive, and easy to work with. Highly recommend.", url: trustpilot("69faa4137906f223b83c03c9") },
  { source: "Trustpilot", name: "Bhanu", about: "Sales tax in 12+ states", quote: "Fast communication, thorough work, and great attention to detail", url: trustpilot("6b2161250fe19406db177ad8") },
  { source: "Google", name: "Stellar Cosme", quote: "SalesTax US LLC has exceeded my expectations beyond what I could have imagined.", url: GOOGLE.url },
  { source: "Trustpilot", name: "Admin Lizzia", about: "DUNS number", quote: "Everything was explained clearly, and the communication was great from start to finish.", url: trustpilot("6b0b5529be4445af08104bd2") },
];
