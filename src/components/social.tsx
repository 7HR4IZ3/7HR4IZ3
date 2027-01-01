import { Icon } from "@/components/icons";
import { contactHref, siteConfig } from "@/content/site";

const links = [
  ["mail", "Email", contactHref], ["github", "GitHub", siteConfig.contact.github], ["linkedin", "LinkedIn", siteConfig.contact.linkedin], ["upwork", "Upwork", siteConfig.contact.upwork], ["x", "X", siteConfig.contact.x],
] as const;

export function Social({ email = true }: { email?: boolean }) {
  return <p className="social">{links.filter(([icon]) => email || icon !== "mail").map(([icon, name, href]) => <a key={icon} href={href} aria-label={name} data-name={name} {...(icon === "mail" ? {} : { target: "_blank", rel: "noreferrer" })}><Icon name={icon} size={22} /></a>)}</p>;
}
