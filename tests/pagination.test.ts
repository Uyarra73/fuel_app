import assert from "node:assert/strict";
import { mapPagination } from "../lib/pagination";
import { test } from "./test-harness";

test("mapPagination usa valores por defecto cuando faltan parámetros", () => {
  const pagination = mapPagination(new URLSearchParams());

  assert.deepEqual(pagination, {
    limit: 20,
    offset: 0
  });
});

test("mapPagination limita el máximo de resultados a 100", () => {
  const pagination = mapPagination(new URLSearchParams("limit=250&offset=4"));

  assert.deepEqual(pagination, {
    limit: 100,
    offset: 4
  });
});

test("mapPagination protege contra números inválidos y offsets negativos", () => {
  const pagination = mapPagination(new URLSearchParams("limit=abc&offset=-12"));

  assert.deepEqual(pagination, {
    limit: 20,
    offset: 0
  });
});
