import assert from "node:assert/strict";
import { test } from "./test-harness";
import {
  estimateFuelUsedForDistance,
  estimateInstantConsumptionL100,
  haversineDistanceKm
} from "../lib/fuel-estimation";

test("estimateInstantConsumptionL100 aplica consumo de ralentí por debajo de 2 km/h", () => {
  assert.equal(
    estimateInstantConsumptionL100({
      speedKmh: 1.5,
      previousSpeedKmh: 0
    }),
    0.8
  );
});

test("estimateInstantConsumptionL100 aumenta con la velocidad y la aceleración", () => {
  const steadyCruise = estimateInstantConsumptionL100({
    speedKmh: 60,
    previousSpeedKmh: 60
  });
  const accelerating = estimateInstantConsumptionL100({
    speedKmh: 60,
    previousSpeedKmh: 40
  });

  assert.equal(steadyCruise, 4.18);
  assert.equal(accelerating, 4.68);
  assert.ok(accelerating > steadyCruise);
});

test("estimateInstantConsumptionL100 añade penalización a baja velocidad", () => {
  const urban = estimateInstantConsumptionL100({
    speedKmh: 30,
    previousSpeedKmh: 30
  });
  const road = estimateInstantConsumptionL100({
    speedKmh: 40,
    previousSpeedKmh: 40
  });

  assert.equal(urban, 4.34);
  assert.equal(road, 3.82);
  assert.ok(urban > road);
});

test("estimateFuelUsedForDistance calcula litros consumidos con precisión de cuatro decimales", () => {
  assert.equal(estimateFuelUsedForDistance(12.5, 4.2), 0.525);
  assert.equal(estimateFuelUsedForDistance(0, 4.2), 0);
});

test("haversineDistanceKm devuelve 0 para el mismo punto", () => {
  const samePoint = haversineDistanceKm(
    { latitude: 43.263, longitude: -2.935 },
    { latitude: 43.263, longitude: -2.935 }
  );

  assert.equal(samePoint, 0);
});

test("haversineDistanceKm calcula una distancia realista entre dos coordenadas cercanas", () => {
  const distance = haversineDistanceKm(
    { latitude: 43.263012, longitude: -2.934985 },
    { latitude: 43.268523, longitude: -2.949874 }
  );

  assert.ok(distance > 1.3);
  assert.ok(distance < 1.5);
});
