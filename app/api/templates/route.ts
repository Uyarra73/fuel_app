import { NextRequest, NextResponse } from "next/server";
import { mapPagination } from "@/lib/pagination";
import { query } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const { limit, offset } = mapPagination(searchParams);
  const search = searchParams.get("search")?.trim();

  const params: Array<number | string> = [limit, offset];
  let sql = `
    SELECT
      id,
      brand,
      model,
      variant,
      model_year_from,
      model_year_to,
      tank_capacity_l,
      reserve_l,
      avg_consumption_l_100km,
      gauge_status,
      confidence_score
    FROM motorcycle_templates
  `;

  if (search) {
    params.push(`%${search}%`);
    sql += `
      WHERE brand ILIKE $3
         OR model ILIKE $3
         OR COALESCE(variant, '') ILIKE $3
    `;
  }

  sql += `
    ORDER BY brand ASC, model ASC, model_year_from DESC NULLS LAST
    LIMIT $1 OFFSET $2
  `;

  const result = await query(sql, params);

  return NextResponse.json({
    data: result.rows,
    pagination: { limit, offset }
  });
}
