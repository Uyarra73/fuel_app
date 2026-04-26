import assert from "node:assert/strict";
import {
  isVehicleActive,
  resolveSelectedVehicleId
} from "../lib/vehicle-selection";
import { test } from "./test-harness";

test("resolveSelectedVehicleId prioriza la moto explícita sobre la activa del usuario", () => {
  assert.equal(resolveSelectedVehicleId("bike-b", "bike-a"), "bike-b");
});

test("resolveSelectedVehicleId usa la moto activa del usuario si no hay una explícita", () => {
  assert.equal(resolveSelectedVehicleId(undefined, "bike-a"), "bike-a");
});

test("resolveSelectedVehicleId devuelve null si no hay ninguna moto disponible", () => {
  assert.equal(resolveSelectedVehicleId(undefined, undefined), null);
});

test("isVehicleActive marca correctamente la moto activa", () => {
  assert.equal(isVehicleActive("bike-a", "bike-a"), true);
  assert.equal(isVehicleActive("bike-b", "bike-a"), false);
});
