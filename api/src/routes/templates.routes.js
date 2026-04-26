import { Router } from "express";
import { query } from "../db/pool.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { mapPagination } from "../db/mappers.js";

export const templatesRouter = Router();

templatesRouter.get(
  "/",
  asyncHandler(async (request, response) => {
    const { limit, offset } = mapPagination(request.query);
    const search = request.query.search?.trim();

    const params = [limit, offset];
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
    response.json({ data: result.rows, pagination: { limit, offset } });
  })
);

templatesRouter.get(
  "/:id",
  asyncHandler(async (request, response) => {
    const result = await query(
      `
        SELECT *
        FROM motorcycle_templates
        WHERE id = $1
      `,
      [request.params.id]
    );

    if (result.rowCount === 0) {
      response.status(404).json({ error: "NotFound", message: "Template not found" });
      return;
    }

    response.json({ data: result.rows[0] });
  })
);
