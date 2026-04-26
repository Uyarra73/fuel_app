import { Router } from "express";
import { query } from "../db/pool.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { badRequest } from "../utils/http-errors.js";

export const tripsRouter = Router();

tripsRouter.get(
  "/",
  asyncHandler(async (request, response) => {
    const vehicleId = request.query.vehicleId;

    if (!vehicleId) {
      throw badRequest("Query parameter vehicleId is required");
    }

    const result = await query(
      `
        SELECT *
        FROM trips
        WHERE vehicle_id = $1
        ORDER BY started_at DESC
      `,
      [vehicleId]
    );

    response.json({ data: result.rows });
  })
);

tripsRouter.post(
  "/",
  asyncHandler(async (request, response) => {
    const {
      vehicleId,
      startedAt,
      endedAt = null,
      status = "IN_PROGRESS",
      startOdometerKm = null,
      endOdometerKm = null,
      distanceKm = null,
      durationS = null,
      avgSpeedKmh = null,
      maxSpeedKmh = null,
      estimatedFuelUsedL = null,
      estimationMethod = null,
      startedWithFuelL = null,
      endedWithFuelL = null
    } = request.body;

    if (!vehicleId || !startedAt) {
      throw badRequest("vehicleId and startedAt are required");
    }

    const result = await query(
      `
        INSERT INTO trips (
          vehicle_id,
          started_at,
          ended_at,
          status,
          start_odometer_km,
          end_odometer_km,
          distance_km,
          duration_s,
          avg_speed_kmh,
          max_speed_kmh,
          estimated_fuel_used_l,
          estimation_method,
          started_with_fuel_l,
          ended_with_fuel_l
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *
      `,
      [
        vehicleId,
        startedAt,
        endedAt,
        status,
        startOdometerKm,
        endOdometerKm,
        distanceKm,
        durationS,
        avgSpeedKmh,
        maxSpeedKmh,
        estimatedFuelUsedL,
        estimationMethod,
        startedWithFuelL,
        endedWithFuelL
      ]
    );

    if (endedWithFuelL !== null || endOdometerKm !== null) {
      await query(
        `
          UPDATE fuel_state
          SET
            estimated_fuel_remaining_l = COALESCE($2, estimated_fuel_remaining_l),
            last_odometer_km = COALESCE($3, last_odometer_km),
            last_trip_id = $4,
            updated_at = NOW()
          WHERE vehicle_id = $1
        `,
        [vehicleId, endedWithFuelL, endOdometerKm, result.rows[0].id]
      );
    }

    response.status(201).json({ data: result.rows[0] });
  })
);

tripsRouter.post(
  "/:id/points",
  asyncHandler(async (request, response) => {
    const { points } = request.body;

    if (!Array.isArray(points) || points.length === 0) {
      throw badRequest("points must be a non-empty array");
    }

    const inserted = [];

    for (const point of points) {
      const result = await query(
        `
          INSERT INTO trip_points (
            trip_id,
            recorded_at,
            latitude,
            longitude,
            altitude_m,
            speed_kmh,
            heading_deg,
            accuracy_m,
            estimated_segment_fuel_l
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          RETURNING *
        `,
        [
          request.params.id,
          point.recordedAt,
          point.latitude,
          point.longitude,
          point.altitudeM ?? null,
          point.speedKmh ?? null,
          point.headingDeg ?? null,
          point.accuracyM ?? null,
          point.estimatedSegmentFuelL ?? null
        ]
      );

      inserted.push(result.rows[0]);
    }

    response.status(201).json({ data: inserted });
  })
);
