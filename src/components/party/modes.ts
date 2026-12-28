import { Crown, Gem, Skull, Swords, Trophy, Zap } from "lucide-react";
import { MODES, type Mode } from "@/types/lobby";

export const modeIcons = {
  competitive: Trophy,
  unrated: Swords,
  swiftplay: Zap,
  spikerush: Gem,
  deathmatch: Skull,
  premier: Crown,
} satisfies Record<Mode, typeof Trophy>;

// Keep the common public queues first in the filter bar.
export const filterModes = Object.keys(modeIcons).map((id) => MODES.find((mode) => mode.id === id)!);
