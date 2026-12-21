export const SLOT_COUNT: number;
export const SWAP_DURATION: number;
export function evaluateMechanism(state?: {
  platterDeg?: number;
  playing?: boolean;
  tonearmEngage?: number;
  activeSlot?: number;
  prevSlot?: number;
  swapTime?: number;
  trackProgress?: number;
  swapStartEngage?: number;
  swapStartTrackProgress?: number;
}): {
  pose: {
    tonearmSweep?: number;
    tonearmLift?: number;
    [key: string]: unknown;
  };
  carrying: boolean;
  platterLoaded: boolean;
  emptyRackSlot: number;
  phase: string;
  carriageMm: number;
  slotCode: string;
};
