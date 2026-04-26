import { Router } from "express";
import { query } from "../db/pool.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { badRequest } from "../utils/http-errors.js";

export const vehiclesRouter = Router();

vehiclesRouter.get(
  "/",
  asyncHandler(async (request, response) => {
    const userId = request.query.userId;

    if (!userId) {
      throw badRequest("Query parameter userId is required");
    }

    const result = await query(
      `
        SELECT
          v.*,
          fs.estimated_fuel_remaining_l,
          fs.estimated_range_km,
          fs.is_estimate_reliable,
          fs.confidence_score
        FROM vehicles v
        LEFT JOIN fuel_state fs ON fs.vehicle_id = v.id
        WHERE v.user_id = $1
        ORDER BY v.created_at DESC
      `,
      [userId]
    );

    response.json({ data: result.rows });
  })
);

vehiclesRouter.get(
  "/:id",
  asyncHandler(async (request, response) => {
    const result = await query(
      `
        SELECT
          v.*,
          fs.estimated_fuel_remaining_l,
          fs.estimated_range_km,
          fs.is_estimate_reliable,
          fs.confidence_score
        FROM vehicles v
        LEFT JOIN fuel_state fs ON fs.vehicle_id = v.id
        WHERE v.id = $1
      `,
      [request.params.id]
    );

    if (result.rowCount === 0) {
      response.status(404).json({ error: "NotFound", message: "Vehicle not found" });
      return;
    }

    response.json({ data: result.rows[0] });
  })
);

vehiclesRouter.post(
  "/",
  asyncHandler(async (request, response) => {
    const {
      userId,
      motorcycleTemplateId = null,
      nickname = null,
      brand,
      model,
      modelYear = null,
      plateIdentifier = null,
      tankCapacityL,
      reserveL = null,
      gaugeStatus = "UNKNOWN",
      initialOdometerKm = null
    } = request.body;

    if (!userId || !brand || !model || !tankCapacityL) {
      throw badRequest("userId, brand, model and tankCapacityL are required");
    }

    const result = await query(
      `
        INSERT INTO vehicles (
          user_id,
          motorcycle_template_id,
          nickname,
          brand,
          model,
          model_year,
          plate_identifier,
          tank_capacity_l,
          reserve_l,
          gauge_status,
          initial_odometer_km
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
      `,
      [
        userId,
        motorcycleTemplateId,
        nickname,
        brand,
        model,
        modelYear,
        plateIdentifier,
        tankCapacityL,
        reserveL,
        gaugeStatus,
        initialOdometerKm
      ]
    );

    await query(
      `
        INSERT INTO fuel_state (
          vehicle_id,
          estimated_fuel_remaining_l,
          estimated_range_km,
          last_odometer_km,
          is_estimate_reliable,
          confidence_score
        )
        VALUES ($1, 0, NULL, $2, FALSE, 0.25)
      `,
      [result.rows[0].id, initialOdometerKm]
    );

    response.status(201).json({ data: result.rows[0] });
  })
);
