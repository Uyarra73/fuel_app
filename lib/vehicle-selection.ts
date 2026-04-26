export function resolveSelectedVehicleId(
  explicitVehicleId?: string | null,
  activeVehicleId?: string | null
) {
  return explicitVehicleId ?? activeVehicleId ?? null;
}

export function isVehicleActive(vehicleId: string, activeVehicleId?: string | null) {
  return vehicleId === activeVehicleId;
}
