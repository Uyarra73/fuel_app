import { NextRequest, NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const vehicleId = searchParams.get("vehicleId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const params: string[] = [];
  let sql = `
    SELECT *
    FROM fuel_events
  `;

  const conditions: string[] = [];

  if (vehicleId) {
    params.push(vehicleId);
    conditions.push(`vehicle_id = $${params.length}`);
  }

  if (from) {
    params.push(from);
    conditions.push(`event_at::date >= $${params.length}::date`);
  }

  if (to) {
    params.push(to);
    conditions.push(`event_at::date <= $${params.length}::date`);
  }

  if (conditions.length > 0) {
    sql += ` WHERE ${conditions.join(" AND ")}`;
  }

  sql += " ORDER BY event_at DESC";

  const result = await query(sql, params);

  return NextResponse.json({ data: result.rows });
}

type VehicleCapacityRow = {
  tank_capacity_l: string;
};

export async function POST(request: NextRequest) {
  const body = await request.json();
  const {
    vehicleId,
    eventType,
    eventAt,
    litersAdded = null,
    priceTotal = null,
    userNote = null
  } = body;

  if (!vehicleId || !eventType) {
    return NextResponse.json(
      { error: "BadRequest", message: "vehicleId and eventType are required" },
      { status: 400 }
    );
  }

  const result = await withTransaction(async (client) => {
    const vehicleResult = await client.query<VehicleCapacityRow>(
      `
        SELECT tank_capacity_l
        FROM vehicles
        WHERE id = $1
      `,
      [vehicleId]
    );

    const vehicle = vehicleResult.rows[0];

    if (!vehicle) {
      throw new Error("Vehicle not found");
    }

    const estimatedFuelAfterL =
      eventType === "FULL_REFILL" ? Number(vehicle.tank_capacity_l) : null;

    const insertedEvent = await client.query(
      `
        INSERT INTO fuel_events (
          vehicle_id,
          event_type,
          event_at,
          liters_added,
          price_total,
          is_tank_full,
          estimated_fuel_after_l,
          user_note
        )
        VALUES ($1, $2, COALESCE($3, NOW()), $4, $5, $6, $7, $8)
        RETURNING *
      `,
      [
        vehicleId,
        eventType,
        eventAt,
        litersAdded,
        priceTotal,
        eventType === "FULL_REFILL",
        estimatedFuelAfterL,
        userNote
      ]
    );

    await client.query(
      `
        UPDATE fuel_state
        SET
          estimated_fuel_remaining_l = COALESCE($2, estimated_fuel_remaining_l),
          last_fuel_event_id = $3,
          is_estimate_reliable = TRUE,
          confidence_score = LEAST(confidence_score + 0.10, 0.95),
          updated_at = NOW()
        WHERE vehicle_id = $1
      `,
      [vehicleId, estimatedFuelAfterL, insertedEvent.rows[0].id]
    );

    return insertedEvent.rows[0];
  });

  return NextResponse.json({ data: result }, { status: 201 });
}
