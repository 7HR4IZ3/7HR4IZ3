import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./apps.css";
import "./legacy.css";
import { SiteChrome } from "@/components/site-chrome";
import { siteConfig } from "@/content/site";

// Inter, as Hoot and Satchel carry it.
const sans = localFont({
  src: [{ path: "../fonts/Inter-Regular.woff2", weight: "400" }, { path: "../fonts/Inter-Medium.woff2", weight: "500" }, { path: "../fonts/Inter-SemiBold.woff2", weight: "600" }],
  display: "swap", variable: "--font-sans",
});
const mono = localFont({
  src: "../../node_modules/@fontsource-variable/recursive/files/recursive-latin-mono-normal.woff2",
  display: "swap", variable: "--font-mono", weight: "300 1000", preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: `${siteConfig.alias} | ${siteConfig.title}`, template: `%s | ${siteConfig.alias}` },
  description: siteConfig.description,
  applicationName: `${siteConfig.alias} Portfolio`,
  authors: [{ name: siteConfig.name, url: siteConfig.contact.github }],
  creator: siteConfig.name,
  keywords: ["Alhassan Abdulazeez", "Thraize", "full stack engineer Nigeria", "AI developer tools", "Next.js engineer", "Python developer", "mobile runtimes", "spatial computing"],
  openGraph: { type: "website", siteName: siteConfig.alias, title: `${siteConfig.alias} | ${siteConfig.title}`, description: siteConfig.description, url: siteConfig.url },
  twitter: { card: "summary_large_image", creator: "@iamthraize" },
};
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#0a1136" };

/* Before the first paint: is it night in Nigeria, how big is the room, and should the home page be built live? */
const early = `(function(d){try{var w=innerWidth,t=innerHeight,s=w<760,k=Math.min(t/(s?800:880),w/(s?390:1180));d.style.setProperty("--fit",Math.max(.5,Math.min(1.5,k)));var h=+new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Lagos",hour:"2-digit",hourCycle:"h23"}).format(new Date());d.dataset.night=h>=19||h<6?"":"no";if(location.pathname==="/"&&!location.hash&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!sessionStorage.getItem("thraize-built"))d.classList.add("building")}catch(e){}})(document.documentElement)`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: early }} /></head>
      <body><SiteChrome>{children}</SiteChrome></body>
    </html>
  );
}
