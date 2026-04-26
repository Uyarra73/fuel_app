import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errors.js";
import { healthRouter } from "./routes/health.routes.js";
import { templatesRouter } from "./routes/templates.routes.js";
import { vehiclesRouter } from "./routes/vehicles.routes.js";
import { fuelEventsRouter } from "./routes/fuel-events.routes.js";
import { tripsRouter } from "./routes/trips.routes.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin
    })
  );
  app.use(express.json());

  app.get("/", (_request, response) => {
    response.json({
      name: "fuel-app-api",
      status: "ok"
    });
  });

  app.use("/api/health", healthRouter);
  app.use("/api/templates", templatesRouter);
  app.use("/api/vehicles", vehiclesRouter);
  app.use("/api/fuel-events", fuelEventsRouter);
  app.use("/api/trips", tripsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
