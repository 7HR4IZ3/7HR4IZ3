import type { Metadata } from "next";
import { PolicyShell } from "../_policy-shell";

export const metadata: Metadata = {
  title: "Mochi Focus Privacy Policy",
  description: "Privacy policy for Mochi Focus: Cute Cat Pomodoro.",
  robots: { index: false, follow: false },
};

export default function MochiFocusPrivacyPage() {
  return (
    <PolicyShell name="Mochi Focus: Cute Cat Pomodoro" effective="November 28, 2026">
      <section>
        <h2>What this app does</h2>
        <p>Mochi Focus is a Pomodoro timer with a cat companion. The Android package covered by this policy is com.thraize.mochifocus. It keeps everything on your phone and sends nothing anywhere.</p>
      </section>

      <section>
        <h2>Information processed</h2>
        <p>The app stores your timer settings, your session history (counts and minutes per day), the gifts you have collected, and your chosen cat and colour mood. This is saved in the app&apos;s private storage on your device, where other apps cannot read it.</p>
      </section>

      <section>
        <h2>What the app does not do</h2>
        <ul>
          <li>It has no account or sign-in.</li>
          <li>It does not have permission to use the internet.</li>
          <li>It does not collect, transmit, sell or share personal data with the developer or anyone else.</li>
          <li>It contains no advertising, analytics, crash-reporting or tracking software.</li>
          <li>It has no in-app purchases. The app is bought once on Google Play, and Google handles that payment.</li>
        </ul>
      </section>

      <section>
        <h2>Permissions</h2>
        <ul>
          <li>Notifications, to tell you when a session ends.</li>
          <li>Exact alarms, so the timer rings at the right moment.</li>
          <li>Run at startup, so a running timer is re-armed after your phone restarts.</li>
        </ul>
        <p>Permissions can be denied or revoked in Android settings. Without notifications you will not be alerted when a session ends.</p>
      </section>

      <section>
        <h2>Children</h2>
        <p>The app is intended for people aged 13 and over.</p>
      </section>

      <section>
        <h2>Deleting your data</h2>
        <p>Clear the app&apos;s storage in Android settings or uninstall the app to remove everything.</p>
      </section>
    </PolicyShell>
  );
}
