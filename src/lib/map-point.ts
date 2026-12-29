import type { Coordinates, Provider } from "@/shared/contracts";
import { PROVIDER_STATUS } from "./constants";

export interface MapPoint {
  id: string;
  label: string;
  color: string;
  location: Coordinates;
  faded?: boolean;
}

/** Every map draws a provider the same way: the colour of its status, and faded when the position is old. */
export const providerPoint = ({ id, name, status, location, stale }: Provider & { stale: boolean }): MapPoint => ({
  id, label: name, color: PROVIDER_STATUS[status].color, location, faded: stale,
});
