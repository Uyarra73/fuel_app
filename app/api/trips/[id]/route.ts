import { NextRequest, NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();
  const {
    endedAt,
    status = "COMPLETED",
    endOdometerKm = null,
    distanceKm = null,
    durationS = null,
    avgSpeedKmh = null,
    maxSpeedKmh = null,
    estimatedFuelUsedL = null,
    endedWithFuelL = null
  } = body;

  const result = await withTransaction(async (client) => {
    const updatedTrip = await client.query(
      `
        UPDATE trips
        SET
          ended_at = COALESCE($2, ended_at),
          status = $3,
          end_odometer_km = $4,
          distance_km = $5,
          duration_s = $6,
          avg_speed_kmh = $7,
          max_speed_kmh = $8,
          estimated_fuel_used_l = $9,
          ended_with_fuel_l = $10,
          updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `,
      [
        id,
        endedAt,
        status,
        endOdometerKm,
        distanceKm,
        durationS,
        avgSpeedKmh,
        maxSpeedKmh,
        estimatedFuelUsedL,
        endedWithFuelL
      ]
    );

    const trip = updatedTrip.rows[0];

    await client.query(
      `
        UPDATE fuel_state
        SET
          estimated_fuel_remaining_l = COALESCE($2, estimated_fuel_remaining_l),
          estimated_range_km = NULL,
          last_trip_id = $3,
          updated_at = NOW()
        WHERE vehicle_id = $1
      `,
      [trip.vehicle_id, endedWithFuelL, trip.id]
    );

    return trip;
  });

  return NextResponse.json({ data: result });
}
