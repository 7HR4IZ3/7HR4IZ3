import type { ReactNode } from "react";

const CONTACT_EMAIL = "iamthraize@gmail.com";

/** Shared frame for the policies of apps that have no network access, ads or accounts. */
export function PolicyShell({ name, effective, children }: { name: string; effective: string; children: ReactNode }) {
  return (
    <main className="legacy privacy-page">
      <article className="privacy-policy">
        <header className="privacy-policy__header">
          <p>Privacy policy</p>
          <h1>{name}</h1>
          <dl>
            <div>
              <dt>Effective</dt>
              <dd>{effective}</dd>
            </div>
            <div>
              <dt>Developer</dt>
              <dd>Alhassan Abdulazeez</dd>
            </div>
            <div>
              <dt>Contact</dt>
              <dd><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></dd>
            </div>
          </dl>
        </header>
        {children}
        <section>
          <h2>Changes and contact</h2>
          <p>If this policy changes, the new version will be published at this address with a new effective date. Questions can be sent to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
        </section>
      </article>
    </main>
  );
}
