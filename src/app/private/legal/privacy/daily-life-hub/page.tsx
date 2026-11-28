import type { Metadata } from "next";
import { PolicyShell } from "../_policy-shell";

export const metadata: Metadata = {
  title: "My Daily Life Hub Privacy Policy",
  description: "Privacy policy for My Daily Life Hub: Planner.",
  robots: { index: false, follow: false },
};

export default function DailyLifeHubPrivacyPage() {
  return (
    <PolicyShell name="My Daily Life Hub: Planner" effective="November 28, 2026">
      <section>
        <h2>What this app does</h2>
        <p>My Daily Life Hub is a personal planner. The Android package covered by this policy is com.thraize.dailylifehub. It keeps everything on your phone and sends nothing anywhere.</p>
      </section>

      <section>
        <h2>Information processed</h2>
        <p>Everything you enter: tasks, events, reminders, courses, timetable, assignments and scores, notes, journal and prayer entries, scriptures, health and wellness logs, habits, goals, focus-timer history and your settings. All of it is stored in a private database on your device. Other apps cannot read it.</p>
      </section>

      <section>
        <h2>What the app does not do</h2>
        <ul>
          <li>It has no account or sign-in.</li>
          <li>It does not have permission to use the internet.</li>
          <li>It does not collect, transmit, sell or share personal data with the developer or anyone else.</li>
          <li>It contains no advertising, analytics, crash-reporting or tracking software.</li>
        </ul>
      </section>

      <section>
        <h2>Permissions</h2>
        <ul>
          <li>Notifications, to show your reminders and timer alerts.</li>
          <li>Exact alarms, so reminders and the timer fire at the right time.</li>
          <li>Run at startup, so reminders are rescheduled after your phone restarts.</li>
        </ul>
        <p>Permissions can be denied or revoked in Android settings. Without notifications, reminders will not be shown.</p>
      </section>

      <section>
        <h2>Backups and exports</h2>
        <p>You can export all your data to a file from Settings. The file is saved only where you choose, using Android&apos;s file picker. The app does not upload it. Treat the file as private: it contains your journal and other personal entries in readable form. Importing a file replaces the data currently in the app.</p>
      </section>

      <section>
        <h2>Health and wellness features</h2>
        <p>Water, sleep, exercise and mood logs are for your own tracking. They stay on your device and are not medical advice.</p>
      </section>

      <section>
        <h2>Children</h2>
        <p>The app is intended for people aged 13 and over.</p>
      </section>

      <section>
        <h2>Deleting your data</h2>
        <p>Because your data never leaves your phone, you control it entirely. Clear the app&apos;s storage in Android settings or uninstall the app to delete everything. Delete any export files you saved.</p>
      </section>
    </PolicyShell>
  );
}
