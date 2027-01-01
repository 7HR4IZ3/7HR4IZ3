import { Television } from "@/components/television";

/** The paper behind every page, with the light of the day on it. Home has the television standing on it. */
export function MachineStage({ home }: { home: boolean }) {
  return (
    <div className="machine-stage" data-home={home || undefined}>
      <div className="machine-stage__shade" aria-hidden="true" />
      {home && <Television />}
    </div>
  );
}
