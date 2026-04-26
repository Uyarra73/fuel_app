import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const vehicleId = searchParams.get("vehicleId");

  if (!vehicleId) {
    return NextResponse.json(
      { error: "BadRequest", message: "Query parameter vehicleId is required" },
      { status: 400 }
    );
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

  return NextResponse.json({ data: result.rows });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const {
    vehicleId,
    startedAt,
    status = "IN_PROGRESS",
    startOdometerKm = null,
    startedWithFuelL = null,
    estimationMethod = "gps_live_v1"
  } = body;

  if (!vehicleId || !startedAt) {
    return NextResponse.json(
      { error: "BadRequest", message: "vehicleId and startedAt are required" },
      { status: 400 }
    );
  }

  const result = await query(
    `
      INSERT INTO trips (
        vehicle_id,
        started_at,
        status,
        start_odometer_km,
        started_with_fuel_l,
        estimation_method
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `,
    [vehicleId, startedAt, status, startOdometerKm, startedWithFuelL, estimationMethod]
  );

  return NextResponse.json({ data: result.rows[0] }, { status: 201 });
}
