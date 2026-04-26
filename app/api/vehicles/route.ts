import { NextRequest, NextResponse } from "next/server";
import { query, withTransaction } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");

  if (!userId) {
    return NextResponse.json(
      { error: "BadRequest", message: "Query parameter userId is required" },
      { status: 400 }
    );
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

  return NextResponse.json({ data: result.rows });
}

type TemplateRow = {
  brand: string;
  model: string;
  tank_capacity_l: string;
  reserve_l: string | null;
  gauge_status: string;
};

export async function POST(request: NextRequest) {
  const body = await request.json();
  const {
    userId,
    motorcycleTemplateId = null,
    nickname = null,
    brand: rawBrand = null,
    model: rawModel = null,
    modelYear = null,
    tankCapacityL: rawTankCapacityL = null,
    reserveL: rawReserveL = null,
    gaugeStatus: rawGaugeStatus = null
  } = body;

  if (!userId) {
    return NextResponse.json(
      { error: "BadRequest", message: "userId is required" },
      { status: 400 }
    );
  }

  let brand = rawBrand;
  let model = rawModel;
  let tankCapacityL = rawTankCapacityL;
  let reserveL = rawReserveL;
  let gaugeStatus = rawGaugeStatus ?? "UNKNOWN";

  if (motorcycleTemplateId) {
    const templateResult = await query<TemplateRow>(
      `
        SELECT brand, model, tank_capacity_l, reserve_l, gauge_status
        FROM motorcycle_templates
        WHERE id = $1
      `,
      [motorcycleTemplateId]
    );

    const template = templateResult.rows[0];

    if (template) {
      brand ??= template.brand;
      model ??= template.model;
      tankCapacityL ??= Number(template.tank_capacity_l);
      reserveL ??= template.reserve_l ? Number(template.reserve_l) : null;
      gaugeStatus = rawGaugeStatus ?? template.gauge_status;
    }
  }

  if (!brand || !model || !tankCapacityL) {
    return NextResponse.json(
      { error: "BadRequest", message: "brand, model and tankCapacityL are required" },
      { status: 400 }
    );
  }

  const result = await withTransaction(async (client) => {
    const insertedVehicle = await client.query(
      `
        INSERT INTO vehicles (
          user_id,
          motorcycle_template_id,
          nickname,
          brand,
          model,
          model_year,
          tank_capacity_l,
          reserve_l,
          gauge_status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
      `,
      [userId, motorcycleTemplateId, nickname, brand, model, modelYear, tankCapacityL, reserveL, gaugeStatus]
    );

    await client.query(
      `
        INSERT INTO fuel_state (
          vehicle_id,
          estimated_fuel_remaining_l,
          confidence_score,
          is_estimate_reliable
        )
        VALUES ($1, 0, 0.20, FALSE)
      `,
      [insertedVehicle.rows[0].id]
    );

    return insertedVehicle.rows[0];
  });

  return NextResponse.json({ data: result }, { status: 201 });
}
