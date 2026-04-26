import { Router } from "express";
import { query } from "../db/pool.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { badRequest } from "../utils/http-errors.js";

export const fuelEventsRouter = Router();

fuelEventsRouter.get(
  "/",
  asyncHandler(async (request, response) => {
    const vehicleId = request.query.vehicleId;

    if (!vehicleId) {
      throw badRequest("Query parameter vehicleId is required");
    }

    const result = await query(
      `
        SELECT *
        FROM fuel_events
        WHERE vehicle_id = $1
        ORDER BY event_at DESC
      `,
      [vehicleId]
    );

    response.json({ data: result.rows });
  })
);

fuelEventsRouter.post(
  "/",
  asyncHandler(async (request, response) => {
    const {
      vehicleId,
      tripId = null,
      eventType,
      eventAt,
      odometerKm = null,
      litersAdded = null,
      priceTotal = null,
      pricePerLiter = null,
      stationName = null,
      isTankFull = false,
      estimatedFuelBeforeL = null,
      estimatedFuelAfterL = null,
      userNote = null
    } = request.body;

    if (!vehicleId || !eventType || !eventAt) {
      throw badRequest("vehicleId, eventType and eventAt are required");
    }

    const result = await query(
      `
        INSERT INTO fuel_events (
          vehicle_id,
          trip_id,
          event_type,
          event_at,
          odometer_km,
          liters_added,
          price_total,
          price_per_liter,
          station_name,
          is_tank_full,
          estimated_fuel_before_l,
          estimated_fuel_after_l,
          user_note
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING *
      `,
      [
        vehicleId,
        tripId,
        eventType,
        eventAt,
        odometerKm,
        litersAdded,
        priceTotal,
        pricePerLiter,
        stationName,
        isTankFull,
        estimatedFuelBeforeL,
        estimatedFuelAfterL,
        userNote
      ]
    );

    if (estimatedFuelAfterL !== null || odometerKm !== null) {
      await query(
        `
          UPDATE fuel_state
          SET
            estimated_fuel_remaining_l = COALESCE($2, estimated_fuel_remaining_l),
            last_odometer_km = COALESCE($3, last_odometer_km),
            last_fuel_event_id = $4,
            updated_at = NOW()
          WHERE vehicle_id = $1
        `,
        [vehicleId, estimatedFuelAfterL, odometerKm, result.rows[0].id]
      );
    }

    response.status(201).json({ data: result.rows[0] });
  })
);
