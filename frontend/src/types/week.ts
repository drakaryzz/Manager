import type { Equipment } from "./equipment";

export type WeekStatus = "open" | "closed";
export interface Week {
  id: string;
  startDate: string;
  endDate: string;
  status: WeekStatus;
  equipmentList: Equipment[];
}
