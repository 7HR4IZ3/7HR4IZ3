import type { ComponentType } from "react";
import type { Stage } from "@/stage/engine";
import { Acode } from "@/models/acode";
import { Annotate } from "@/models/annotate";
import { Kaizen } from "@/models/kaizen";
import { MotionCues } from "@/models/motion";
import { Snapshot } from "@/models/snapshot";
import { VRMac } from "@/models/vrmac";

/** Small working models, each doing the one new thing its project does. */
export const models: Record<string, ComponentType<{ stage: Stage | null }>> = {
  "kaizen-code": Kaizen, snapshot: Snapshot, vrmac: VRMac, "motion-cues": MotionCues, "opencode-annotate": Annotate, "acode-beyond-android": Acode,
};
