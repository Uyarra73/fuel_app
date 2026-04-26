"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { query, withTransaction } from "@/lib/db";
import { calculateFuelAfterEvent } from "@/lib/fuel-events";

function revalidateAppViews() {
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/usuario");
  revalidatePath("/moto");
  revalidatePath("/repostaje");
  revalidatePath("/precio");
  revalidatePath("/viaje");
}

function asString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function asNullableString(formData: FormData, key: string) {
  const value = asString(formData, key);
  return value.length > 0 ? value : null;
}

function asNullableNumber(formData: FormData, key: string) {
  const value = asString(formData, key);

  if (!value) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

type TemplateRow = {
  id: string;
  brand: string;
  model: string;
  tank_capacity_l: string;
  reserve_l: string | null;
  gauge_status: "HAS_GAUGE" | "NO_GAUGE" | "UNKNOWN";
};

type VehicleCapacityRow = {
  id: string;
  tank_capacity_l: string;
  estimated_fuel_remaining_l: string | null;
};

export async function createAccount(formData: FormData) {
  const displayName = asString(formData, "displayName");
  const email = asString(formData, "email");

  if (!displayName || !email) {
    throw new Error("displayName and email are required");
  }

  const result = await query<{ id: string }>(
    `
      INSERT INTO users (display_name, email, locale)
      VALUES ($1, $2, 'es-ES')
      RETURNING id
    `,
    [displayName, email]
  );

  revalidateAppViews();
  redirect(`/moto?userId=${result.rows[0].id}`);
}

export async function createVehicle(formData: FormData) {
  const userId = asString(formData, "userId");
  const templateId = asNullableString(formData, "templateId");
  const nickname = asNullableString(formData, "nickname");
  let brand = asNullableString(formData, "brand");
  let model = asNullableString(formData, "model");
  const modelYear = asNullableNumber(formData, "modelYear");
  let tankCapacityL = asNullableNumber(formData, "tankCapacityL");
  const estimatedConsumptionL100 = asNullableNumber(formData, "estimatedConsumptionL100");
  let reserveL = asNullableNumber(formData, "reserveL");
  let gaugeStatus = asString(formData, "gaugeStatus") || "UNKNOWN";

  if (!userId) {
    throw new Error("userId is required");
  }

  if (templateId) {
    const templateResult = await query<TemplateRow>(
      `
        SELECT id, brand, model, tank_capacity_l, reserve_l, gauge_status
        FROM motorcycle_templates
        WHERE id = $1
      `,
      [templateId]
    );

    const template = templateResult.rows[0];

    if (template) {
      brand ??= template.brand;
      model ??= template.model;
      tankCapacityL ??= Number(template.tank_capacity_l);
      reserveL ??= template.reserve_l ? Number(template.reserve_l) : null;
      if (!asString(formData, "gaugeStatus")) {
        gaugeStatus = template.gauge_status;
      }
    }
  }

  if (!brand || !model || !tankCapacityL || !estimatedConsumptionL100) {
    throw new Error("brand, model, tankCapacityL and estimatedConsumptionL100 are required");
  }

  const vehicleId = await withTransaction(async (client) => {
    const insertedVehicle = await client.query<{ id: string }>(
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
        RETURNING id
      `,
      [userId, templateId, nickname, brand, model, modelYear, tankCapacityL, reserveL, gaugeStatus]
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

    await client.query(
      `
        INSERT INTO model_parameters (
          scope,
          vehicle_id,
          status,
          avg_consumption_l_100km,
          notes
        )
        VALUES ('VEHICLE', $1, 'MANUAL_OVERRIDE', $2, 'Consumo inicial aportado por el usuario')
      `,
      [insertedVehicle.rows[0].id, estimatedConsumptionL100]
    );

    await client.query(
      `
        UPDATE users
        SET
          active_vehicle_id = $2,
          updated_at = NOW()
        WHERE id = $1
      `,
      [userId, insertedVehicle.rows[0].id]
    );

    return insertedVehicle.rows[0].id;
  });

  revalidateAppViews();
  redirect(`/repostaje?userId=${userId}&vehicleId=${vehicleId}`);
}

export async function setActiveVehicleForUser(formData: FormData) {
  const userId = asString(formData, "userId");
  const vehicleId = asString(formData, "vehicleId");

  if (!userId || !vehicleId) {
    throw new Error("userId and vehicleId are required");
  }

  const ownershipCheck = await query<{ id: string }>(
    `
      SELECT id
      FROM vehicles
      WHERE id = $1
        AND user_id = $2
      LIMIT 1
    `,
    [vehicleId, userId]
  );

  if (!ownershipCheck.rowCount) {
    throw new Error("Vehicle does not belong to the user");
  }

  await query(
    `
      UPDATE users
      SET
        active_vehicle_id = $2,
        updated_at = NOW()
      WHERE id = $1
    `,
    [userId, vehicleId]
  );

  revalidateAppViews();
  redirect(`/repostaje?userId=${userId}&vehicleId=${vehicleId}`);
}

export async function updateVehicleConfiguration(formData: FormData) {
  const userId = asString(formData, "userId");
  const vehicleId = asString(formData, "vehicleId");
  const nickname = asNullableString(formData, "nickname");
  const tankCapacityL = asNullableNumber(formData, "tankCapacityL");
  const estimatedConsumptionL100 = asNullableNumber(formData, "estimatedConsumptionL100");

  if (!userId || !vehicleId || !tankCapacityL || !estimatedConsumptionL100) {
    throw new Error("userId, vehicleId, tankCapacityL and estimatedConsumptionL100 are required");
  }

  await withTransaction(async (client) => {
    await client.query(
      `
        UPDATE vehicles
        SET
          nickname = COALESCE($2, nickname),
          tank_capacity_l = $3,
          updated_at = NOW()
        WHERE id = $1
      `,
      [vehicleId, nickname, tankCapacityL]
    );

    const existingParams = await client.query<{ id: string }>(
      `
        SELECT id
        FROM model_parameters
        WHERE vehicle_id = $1
          AND scope = 'VEHICLE'
        LIMIT 1
      `,
      [vehicleId]
    );

    if (existingParams.rowCount && existingParams.rows[0]) {
      await client.query(
        `
          UPDATE model_parameters
          SET
            avg_consumption_l_100km = $2,
            status = 'MANUAL_OVERRIDE',
            updated_at = NOW(),
            notes = 'Parámetros ajustados manualmente por el usuario'
          WHERE id = $1
        `,
        [existingParams.rows[0].id, estimatedConsumptionL100]
      );
    } else {
      await client.query(
        `
          INSERT INTO model_parameters (
            scope,
            vehicle_id,
            status,
            avg_consumption_l_100km,
            notes
          )
          VALUES ('VEHICLE', $1, 'MANUAL_OVERRIDE', $2, 'Parámetros ajustados manualmente por el usuario')
        `,
        [vehicleId, estimatedConsumptionL100]
      );
    }
  });

  revalidateAppViews();
  redirect(`/moto?userId=${userId}&vehicleId=${vehicleId}`);
}

export async function createFuelEvent(formData: FormData) {
  const userId = asString(formData, "userId");
  const vehicleId = asString(formData, "vehicleId");
  const eventType = asString(formData, "eventType");
  const eventAt = asString(formData, "eventAt") || new Date().toISOString();
  const litersAdded = asNullableNumber(formData, "litersAdded");
  const priceTotal = asNullableNumber(formData, "priceTotal");
  const userNote = asNullableString(formData, "userNote");

  if (!vehicleId || !eventType) {
    throw new Error("vehicleId and eventType are required");
  }

  const eventId = await withTransaction(async (client) => {
    const vehicleResult = await client.query<VehicleCapacityRow>(
      `
        SELECT v.id, v.tank_capacity_l, fs.estimated_fuel_remaining_l
        FROM vehicles v
        LEFT JOIN fuel_state fs ON fs.vehicle_id = v.id
        WHERE v.id = $1
      `,
      [vehicleId]
    );

    const vehicle = vehicleResult.rows[0];

    if (!vehicle) {
      throw new Error("Vehicle not found");
    }

    const currentFuel = Number(vehicle.estimated_fuel_remaining_l ?? 0);
    const tankCapacity = Number(vehicle.tank_capacity_l);
    const fuelAfter = calculateFuelAfterEvent({
      eventType: eventType as Parameters<typeof calculateFuelAfterEvent>[0]["eventType"],
      currentFuel,
      tankCapacity,
      litersAdded
    });

    const insertedEvent = await client.query<{ id: string }>(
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
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
      `,
      [
        vehicleId,
        eventType,
        eventAt,
        litersAdded,
        priceTotal,
        eventType === "FULL_REFILL",
        fuelAfter,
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
      [vehicleId, fuelAfter, insertedEvent.rows[0].id]
    );

    return insertedEvent.rows[0].id;
  });

  revalidateAppViews();
  redirect(`/precio?userId=${userId}&vehicleId=${vehicleId}&eventId=${eventId}`);
}

export async function resetFuelToZero(formData: FormData) {
  const vehicleId = asString(formData, "vehicleId");
  const userId = asString(formData, "userId");

  if (!vehicleId) {
    throw new Error("vehicleId is required");
  }

  await withTransaction(async (client) => {
    const insertedEvent = await client.query<{ id: string }>(
      `
        INSERT INTO fuel_events (
          vehicle_id,
          event_type,
          event_at,
          estimated_fuel_after_l,
          user_note
        )
        VALUES ($1, 'RESET_ESTIMATE', NOW(), 0, 'Reset manual a cero')
        RETURNING id
      `,
      [vehicleId]
    );

    await client.query(
      `
        UPDATE fuel_state
        SET
          estimated_fuel_remaining_l = 0,
          last_fuel_event_id = $2,
          updated_at = NOW()
        WHERE vehicle_id = $1
      `,
      [vehicleId, insertedEvent.rows[0].id]
    );
  });

  revalidateAppViews();
  redirect(`/repostaje?userId=${userId}&vehicleId=${vehicleId}`);
}

export async function attachFuelPrice(formData: FormData) {
  const userId = asString(formData, "userId");
  const eventId = asString(formData, "eventId");
  const vehicleId = asString(formData, "vehicleId");
  const priceTotal = asNullableNumber(formData, "priceTotal");

  if (!eventId || !vehicleId) {
    throw new Error("eventId and vehicleId are required");
  }

  await query(
    `
      UPDATE fuel_events
      SET price_total = $2
      WHERE id = $1
    `,
    [eventId, priceTotal]
  );

  revalidateAppViews();
  redirect(`/viaje?userId=${userId}&vehicleId=${vehicleId}`);
}
