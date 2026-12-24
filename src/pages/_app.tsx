import { Toaster } from "@/components/ui/toaster";
import { SEO } from "@/components/SEO";
import "@/styles/globals.css";
import Head from "next/head";
import { GOOGLE, TRUSTPILOT } from "@/lib/reviews";
import type { AppProps } from "next/app";

// Tells search engines that ecomifyUSA, SalesTaxUS LLC and both review profiles are one business.
const ORGANIZATION = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "ecomifyUSA",
  legalName: "SalesTaxUS LLC",
  alternateName: ["SalesTaxUS", "Salestaxus LLC"],
  url: "https://ecomifyusa.com",
  image: "https://ecomifyusa.com/og-image.png",
  telephone: "+1-307-218-0376",
  email: "support@ecomifyusa.com",
  address: { "@type": "PostalAddress", streetAddress: "30 N Gould St, Ste R", addressLocality: "Sheridan", addressRegion: "WY", postalCode: "82801", addressCountry: "US" },
  sameAs: [TRUSTPILOT.url, GOOGLE.url, "https://salestaxusllc.com"],
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <SEO />
      <Head>
        <script key="organization" type="application/ld+json" dangerouslySetInnerHTML={{ __html: ORGANIZATION }} />
      </Head>
      <Component {...pageProps} />
      <Toaster />
    </>
  );
}
