import type { Equipment } from "./equipment";

export type WeekStatus = "open" | "close";
export interface week {
  id: string;
  startDate: string;
  endDate: string;
  status: WeekStatus;
  equipmentlist: Equipment[];
}
