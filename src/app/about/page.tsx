import type { Metadata } from "next";
import { Day } from "@/apps/day";
import { Satchel } from "@/apps/satchel";
import { Icon, type IconName } from "@/components/icons";
import { Room } from "@/components/scene";
import { Capsule, Window } from "@/components/window";
import { education, experience } from "@/content/experience";
import { arrange, working } from "@/content/rooms";
import { siteConfig } from "@/content/site";

export const metadata: Metadata = { title: "About", description: `About ${siteConfig.name}, the full-stack engineer behind ${siteConfig.alias}.` };

const icons: IconName[] = ["aim", "bolt", "upwork"];
const principles: [IconName, string, string][] = [
  ["eye", "Begin with the real problem", "I follow how people actually do the thing before I choose a framework."],
  ["layers", "Think about the whole product", "Screens, data, permissions, deployment and support are one experience to the person using it."],
  ["shuffle", "Say what it costs", "A decision is more useful when everyone can see the trade."],
  ["undo", "Build for change", "An easy way back matters more than architecture that looks impressive."],
];

export default function AboutPage() {
  const spots = arrange([{ w: 400, h: 440, ws: 320, hs: 424 }, { w: 520, h: 436, ws: 320, hs: 424 }, working.satchel, { w: 460, h: 436, ws: 320, hs: 424 }], 1);
  return (
    <main id="main-content" tabIndex={-1}>
      <Capsule title={siteConfig.name} line="Full-stack engineer, Nigeria" free />
      <Room start="jobs" label="About me, in windows around you. Left and right arrow keys turn.">
        <Window id="day" spot={spots[0]} label="My year by hour" kind="is-day" tint="255,184,77"><Day /></Window>
        <Window id="jobs" spot={spots[1]} label="Where I’ve worked" kind="is-jobs" tint="110,150,255">
          <ol className="jobs">
            {experience.map((item, index) => (
              <li key={item.organization} data-now={item.status === "Current" || undefined}>
                <i aria-hidden="true"><Icon name={icons[index]} size={22} /></i>
                <div><h2>{item.organization}</h2><p>{item.role}</p></div>
                <time>{item.period.replace(" — ", "–").replace("Present", "now")}</time>
              </li>
            ))}
            <li><i aria-hidden="true"><Icon name="cap" size={22} /></i><div><h2>{education.institution}</h2><p>{education.field}</p></div><time>{education.level}</time></li>
          </ol>
        </Window>
        <Window id="satchel" spot={spots[2]} label="How to reach me" tint="143,224,186"><Satchel /></Window>
        <Window id="how" spot={spots[3]} label="How I work" kind="is-story" tint="180,140,240">
          <div className="story" data-scroll="" data-text="" tabIndex={0} role="group" aria-label="How I work">
            {principles.map(([icon, name, copy]) => <section key={name}><h2><Icon name={icon} size={22} /><span className="sr-only">{name}</span></h2><div><p>{copy}</p></div></section>)}
          </div>
        </Window>
      </Room>
    </main>
  );
}
