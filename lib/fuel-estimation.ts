export type LiveEstimateInput = {
  speedKmh: number;
  previousSpeedKmh: number;
};

export function estimateInstantConsumptionL100({
  speedKmh,
  previousSpeedKmh
}: LiveEstimateInput) {
  if (speedKmh < 2) {
    return 0.8;
  }

  const cruisingBase = 3.1 + speedKmh * 0.018;
  const accelerationPenalty = Math.max(speedKmh - previousSpeedKmh, 0) * 0.025;
  const lowSpeedPenalty = speedKmh < 35 ? 0.7 : 0;

  return Number((cruisingBase + accelerationPenalty + lowSpeedPenalty).toFixed(2));
}

export function estimateFuelUsedForDistance(distanceKm: number, consumptionL100: number) {
  return Number(((distanceKm * consumptionL100) / 100).toFixed(4));
}

export function haversineDistanceKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
) {
  const earthRadiusKm = 6371;
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(to.latitude - from.latitude);
  const dLon = toRad(to.longitude - from.longitude);
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusKm * c;
}
