import type { IconName } from "@/components/Icon";

/** The "Location & surroundings" tabs. The admin edits the places in each group. */
export const NEARBY_GROUPS = [
  { key: "health", label: "Health", icon: "hospital" },
  { key: "malls", label: "Shopping", icon: "bag" },
  { key: "schools", label: "Schools", icon: "school" },
  { key: "roads", label: "Access", icon: "road" },
] as const satisfies readonly { key: string; label: string; icon: IconName }[];

export type NearbyKey = (typeof NEARBY_GROUPS)[number]["key"];
