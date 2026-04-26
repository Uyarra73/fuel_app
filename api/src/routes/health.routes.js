import { Router } from "express";
import { asyncHandler } from "../middleware/async-handler.js";
import { query } from "../db/pool.js";

export const healthRouter = Router();

healthRouter.get(
  "/",
  asyncHandler(async (_request, response) => {
    const dbResult = await query("SELECT NOW() AS server_time");

    response.json({
      status: "ok",
      database: "connected",
      serverTime: dbResult.rows[0].server_time
    });
  })
);
