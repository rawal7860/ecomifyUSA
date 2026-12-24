import Head from 'next/head';

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  /** Keep private pages such as the portal out of search engines. */
  noindex?: boolean;
}

// SEO component for use in pages/_app.tsx or individual pages (uses next/head)
// Note: Flattened structure (no fragment) for better Next.js Head compatibility during hot reload
export function SEO({
  title = "ecomifyUSA - US & UK Company Formation and Tax Compliance",
  description = "US and UK company formation, EIN, sales tax and annual filings for international entrepreneurs.",
  image = "/og-image.png",
  url,
  noindex,
}: SEOProps) {
  return (
    <Head>
      {noindex && <meta name="robots" content="noindex" />}
      <title>{title}</title>
      <meta name="description" content={description} />
      <link key="icon" rel="icon" href="/favicon.ico" />

      {/* Open Graph */}
      <meta key="og:title" property="og:title" content={title} />
      <meta key="og:description" property="og:description" content={description} />
      {image && <meta key="og:image" property="og:image" content={image} />}
      {url && <meta key="og:url" property="og:url" content={url} />}
      <meta key="og:type" property="og:type" content="website" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {image && <meta name="twitter:image" content={image} />}
    </Head>
  );
}
