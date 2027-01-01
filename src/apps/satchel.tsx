"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { useScene } from "@/components/scene";
import { contactHref, siteConfig } from "@/content/site";

type Clip = { icon: IconName; label: string; text: string; copy: string; href: string };
const short = (href: string) => href.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");
const lanes: { icon: IconName; clips: Clip[] }[] = [
  { icon: "phone", clips: [
    { icon: "mail", label: "Email", text: siteConfig.contact.email, copy: siteConfig.contact.email, href: contactHref },
    { icon: "x", label: "X", text: "@iamthraize", copy: siteConfig.contact.x, href: siteConfig.contact.x },
  ] },
  { icon: "laptop", clips: [
    { icon: "github", label: "GitHub", text: siteConfig.handle, copy: siteConfig.contact.github, href: siteConfig.contact.github },
    { icon: "linkedin", label: "LinkedIn", text: siteConfig.name, copy: siteConfig.contact.linkedin, href: siteConfig.contact.linkedin },
    { icon: "upwork", label: "Upwork", text: "Top Rated", copy: siteConfig.contact.upwork, href: siteConfig.contact.upwork },
  ] },
];

/** Satchel, holding the ways to reach me. Press a clip to copy it, or its arrow to go there. */
export function Satchel() {
  const { stage } = useScene();
  const [held, setHeld] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = (clip: Clip) => {
    void navigator.clipboard?.writeText(clip.copy).then(() => {
      setHeld(clip.label); stage?.everyone("wave", 1.6);
      clearTimeout(timer.current); timer.current = window.setTimeout(() => setHeld(null), 6000);
    }, () => window.open(clip.href, "_blank", "noopener"));
  };
  return (
    <div className="satchel">
      {lanes.map((lane) => (
        <div className="satchel__lane" key={lane.icon}>
          <span className="satchel__device" aria-hidden="true"><Icon name={lane.icon} size={21} /></span>
          <ul>
            {lane.clips.map((clip) => (
              <li key={clip.label} data-held={held === clip.label || undefined}>
                <button type="button" onClick={() => copy(clip)} aria-label={`Copy ${clip.label}: ${short(clip.copy)}`}>
                  <Icon name={clip.icon} size={22} /><span>{clip.text}</span>
                  <i aria-hidden="true"><Icon name={held === clip.label ? "check" : "copy"} size={16} /></i>
                </button>
                <a href={clip.href} target={clip.href.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer" aria-label={clip.label === "Email" ? "Write an email" : `Open ${clip.label}`}><Icon name="open" size={16} /></a>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="sr-only" role="status">{held ? `${held} copied` : ""}</p>
    </div>
  );
}
