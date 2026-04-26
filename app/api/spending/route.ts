import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const vehicleId = searchParams.get("vehicleId");

  if (!from || !to) {
    return NextResponse.json(
      { error: "BadRequest", message: "from and to are required" },
      { status: 400 }
    );
  }

  const params: string[] = [from, to];
  let sql = `
    SELECT
      COALESCE(SUM(price_total), 0) AS total_spent,
      COALESCE(SUM(liters_added), 0) AS total_liters,
      COUNT(*) AS total_events
    FROM fuel_events
    WHERE event_at::date BETWEEN $1::date AND $2::date
  `;

  if (vehicleId) {
    params.push(vehicleId);
    sql += ` AND vehicle_id = $3`;
  }

  const result = await query(sql, params);

  return NextResponse.json({ data: result.rows[0] });
}
