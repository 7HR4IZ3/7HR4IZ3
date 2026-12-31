import { HomePage } from "@/components/home-page";
import { siteConfig } from "@/content/site";

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: siteConfig.name,
    alternateName: [siteConfig.alias, siteConfig.handle],
    jobTitle: siteConfig.title,
    address: { "@type": "PostalAddress", addressCountry: "NG" },
    url: siteConfig.url,
    sameAs: [
      siteConfig.contact.github,
      siteConfig.contact.linkedin,
      siteConfig.contact.upwork,
      siteConfig.contact.x,
    ],
    knowsAbout: [
      "Full-stack product engineering",
      "Mobile runtimes",
      "AI developer tools",
      "Spatial computing",
      "Web platforms",
    ],
  };

  return (
    <>
      <HomePage />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
