export type FuelEventType =
  | "FULL_REFILL"
  | "MANUAL_ADD"
  | "CONSUMPTION_ADJUSTMENT"
  | "RESET_ESTIMATE";

type FuelAfterEventInput = {
  eventType: FuelEventType;
  currentFuel: number;
  tankCapacity: number;
  litersAdded?: number | null;
};

export function calculateFuelAfterEvent({
  eventType,
  currentFuel,
  tankCapacity,
  litersAdded
}: FuelAfterEventInput) {
  if (eventType === "FULL_REFILL") {
    return tankCapacity;
  }

  if (eventType === "MANUAL_ADD") {
    const safeCurrentFuel = Math.max(0, currentFuel);
    const safeLitersAdded = Math.max(0, litersAdded ?? 0);

    return Math.min(safeCurrentFuel + safeLitersAdded, tankCapacity);
  }

  return null;
}

export function calculateNextConfidenceScore(currentConfidence: number) {
  return Math.min(currentConfidence + 0.1, 0.95);
}
