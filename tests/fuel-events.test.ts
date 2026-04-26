import assert from "node:assert/strict";
import {
  calculateFuelAfterEvent,
  calculateNextConfidenceScore
} from "../lib/fuel-events";
import { test } from "./test-harness";

test("calculateFuelAfterEvent llena el depósito al usar FULL_REFILL", () => {
  assert.equal(
    calculateFuelAfterEvent({
      eventType: "FULL_REFILL",
      currentFuel: 3.2,
      tankCapacity: 14,
      litersAdded: null
    }),
    14
  );
});

test("calculateFuelAfterEvent suma litros manuales sin superar la capacidad", () => {
  assert.equal(
    calculateFuelAfterEvent({
      eventType: "MANUAL_ADD",
      currentFuel: 8.5,
      tankCapacity: 14,
      litersAdded: 3
    }),
    11.5
  );
});

test("calculateFuelAfterEvent recorta el repostaje manual si supera la capacidad", () => {
  assert.equal(
    calculateFuelAfterEvent({
      eventType: "MANUAL_ADD",
      currentFuel: 12.8,
      tankCapacity: 14,
      litersAdded: 4
    }),
    14
  );
});

test("calculateFuelAfterEvent protege contra litros negativos en repostaje manual", () => {
  assert.equal(
    calculateFuelAfterEvent({
      eventType: "MANUAL_ADD",
      currentFuel: 6,
      tankCapacity: 14,
      litersAdded: -2
    }),
    6
  );
});

test("calculateFuelAfterEvent no altera el depósito en eventos sin aporte directo", () => {
  assert.equal(
    calculateFuelAfterEvent({
      eventType: "RESET_ESTIMATE",
      currentFuel: 6,
      tankCapacity: 14
    }),
    null
  );
});

test("calculateNextConfidenceScore incrementa la confianza sin pasar de 0.95", () => {
  assert.equal(calculateNextConfidenceScore(0.2), 0.30000000000000004);
  assert.equal(calculateNextConfidenceScore(0.9), 0.95);
});
