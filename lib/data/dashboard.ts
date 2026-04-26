import { query } from "@/lib/db";
import { isVehicleActive, resolveSelectedVehicleId } from "@/lib/vehicle-selection";

type UserRow = {
  id: string;
  display_name: string | null;
  email: string | null;
  active_vehicle_id: string | null;
};

type TemplateRow = {
  id: string;
  brand: string;
  model: string;
  variant: string | null;
  tank_capacity_l: string;
};

type VehicleRow = {
  id: string;
  user_id: string;
  nickname: string | null;
  brand: string;
  model: string;
  model_year: number | null;
  tank_capacity_l: string;
  gauge_status: string;
  estimated_fuel_remaining_l: string | null;
  estimated_range_km: string | null;
  confidence_score: string | null;
  avg_consumption_l_100km: string | null;
};

type EventRow = {
  id: string;
  vehicle_id: string;
  event_type: string;
  event_at: string;
  liters_added: string | null;
  price_total: string | null;
};

type SpendRow = {
  total_spent: string | null;
  total_liters: string | null;
  total_events: string;
};

function normalizeDate(value: string | undefined, fallback: string) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}

function money(value: string | null) {
  return value ? `${Number(value).toFixed(2)} EUR` : "0.00 EUR";
}

function liters(value: string | null) {
  return value ? `${Number(value).toFixed(1)} L` : "0.0 L";
}

function percentage(value: string | null) {
  return value ? `${Math.round(Number(value) * 100)}%` : "0%";
}

export async function getDashboardSnapshot(filters?: {
  from?: string;
  to?: string;
  userId?: string;
  vehicleId?: string;
}) {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    .toISOString()
    .slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  const from = normalizeDate(filters?.from, monthStart);
  const to = normalizeDate(filters?.to, today);

  const usersResult = await query<UserRow>(
    `
      SELECT id, display_name, email, active_vehicle_id
      FROM users
      ORDER BY created_at DESC
    `
  );

  const vehicleOwnerResult =
    !filters?.userId && filters?.vehicleId
      ? await query<{ user_id: string }>(
          `
            SELECT user_id
            FROM vehicles
            WHERE id = $1
            LIMIT 1
          `,
          [filters.vehicleId]
        )
      : { rows: [] as { user_id: string }[] };

  const selectedUserId =
    filters?.userId ?? vehicleOwnerResult.rows[0]?.user_id ?? usersResult.rows[0]?.id ?? null;

  const templatesResult = await query<TemplateRow>(
    `
      SELECT id, brand, model, variant, tank_capacity_l
      FROM motorcycle_templates
      ORDER BY brand ASC, model ASC
    `
  );

  const vehiclesResult = selectedUserId
    ? await query<VehicleRow>(
        `
          SELECT
            v.id,
            v.user_id,
            v.nickname,
            v.brand,
            v.model,
            v.model_year,
            v.tank_capacity_l,
            v.gauge_status,
            fs.estimated_fuel_remaining_l,
            fs.estimated_range_km,
            fs.confidence_score,
            mp.avg_consumption_l_100km
          FROM vehicles v
          LEFT JOIN fuel_state fs ON fs.vehicle_id = v.id
          LEFT JOIN model_parameters mp
            ON mp.vehicle_id = v.id
           AND mp.scope = 'VEHICLE'
          WHERE v.user_id = $1
          ORDER BY v.created_at DESC
        `,
        [selectedUserId]
      )
    : { rows: [] as VehicleRow[] };

  const selectedUser = usersResult.rows.find((user) => user.id === selectedUserId) ?? null;
  const selectedVehicleId = resolveSelectedVehicleId(filters?.vehicleId, selectedUser?.active_vehicle_id);

  const eventsResult = selectedVehicleId
    ? await query<EventRow>(
        `
          SELECT id, vehicle_id, event_type, event_at, liters_added, price_total
          FROM fuel_events
          WHERE vehicle_id = $1
          ORDER BY event_at DESC
        `,
        [selectedVehicleId]
      )
    : { rows: [] as EventRow[] };

  const spendResult = selectedVehicleId
    ? await query<SpendRow>(
        `
          SELECT
            COALESCE(SUM(price_total), 0)::text AS total_spent,
            COALESCE(SUM(liters_added), 0)::text AS total_liters,
            COUNT(*)::text AS total_events
          FROM fuel_events
          WHERE vehicle_id = $1
            AND event_at::date BETWEEN $2::date AND $3::date
        `,
        [selectedVehicleId, from, to]
      )
    : await query<SpendRow>(
        `
          SELECT '0'::text AS total_spent, '0'::text AS total_liters, '0'::text AS total_events
        `
      );

  const selectedVehicle =
    vehiclesResult.rows.find((vehicle) => vehicle.id === selectedVehicleId) ?? null;
  const lastEvent = eventsResult.rows[0] ?? null;
  const spend = spendResult.rows[0];

  return {
    filters: {
      from,
      to,
      userId: selectedUserId,
      vehicleId: selectedVehicleId
    },
    users: usersResult.rows.map((user) => ({
      id: user.id,
      name: user.display_name ?? "Sin nombre",
      email: user.email ?? "Sin email",
      activeVehicleId: user.active_vehicle_id
    })),
    selectedUser: selectedUser
      ? {
          id: selectedUser.id,
          name: selectedUser.display_name ?? "Sin nombre",
          email: selectedUser.email ?? "Sin email",
          activeVehicleId: selectedUser.active_vehicle_id
        }
      : null,
    templates: templatesResult.rows.map((template) => ({
      id: template.id,
      name: `${template.brand} ${template.model}`,
      meta: `${template.tank_capacity_l} L${template.variant ? ` · ${template.variant}` : ""}`
    })),
    vehicles: vehiclesResult.rows.map((vehicle) => ({
      id: vehicle.id,
      name: vehicle.nickname ?? `${vehicle.brand} ${vehicle.model}`,
      meta: `${vehicle.brand} ${vehicle.model}${vehicle.model_year ? ` · ${vehicle.model_year}` : ""}`,
      remaining: liters(vehicle.estimated_fuel_remaining_l),
      isActive: isVehicleActive(vehicle.id, selectedUser?.active_vehicle_id),
      baseConsumption: vehicle.avg_consumption_l_100km
        ? `${Number(vehicle.avg_consumption_l_100km).toFixed(1)} L/100`
        : "4.2 L/100"
    })),
    selectedVehicle: selectedVehicle
      ? {
          id: selectedVehicle.id,
          name: selectedVehicle.nickname ?? `${selectedVehicle.brand} ${selectedVehicle.model}`,
          meta: `${selectedVehicle.brand} ${selectedVehicle.model}${
            selectedVehicle.model_year ? ` · ${selectedVehicle.model_year}` : ""
          }`,
          tankCapacity: liters(selectedVehicle.tank_capacity_l),
          tankCapacityValue: Number(selectedVehicle.tank_capacity_l),
          fuelRemaining: liters(selectedVehicle.estimated_fuel_remaining_l),
          fuelRemainingValue: Number(selectedVehicle.estimated_fuel_remaining_l ?? 0),
          range: selectedVehicle.estimated_range_km ? `${selectedVehicle.estimated_range_km} km` : "0 km",
          baseConsumption: selectedVehicle.avg_consumption_l_100km
            ? `${Number(selectedVehicle.avg_consumption_l_100km).toFixed(1)} L/100`
            : "4.2 L/100",
          baseConsumptionValue: Number(selectedVehicle.avg_consumption_l_100km ?? 4.2),
          confidence: percentage(selectedVehicle.confidence_score),
          lowFuel: Number(selectedVehicle.estimated_fuel_remaining_l ?? 0) < 4,
          fuelRatio: Math.max(
            0,
            Math.min(
              1,
              Number(selectedVehicle.estimated_fuel_remaining_l ?? 0) / Number(selectedVehicle.tank_capacity_l)
            )
          )
        }
      : null,
    lastEvent: lastEvent
      ? {
          id: lastEvent.id,
          title: lastEvent.event_type === "FULL_REFILL" ? "Depósito lleno" : "Carga manual",
          liters: liters(lastEvent.liters_added),
          price: money(lastEvent.price_total)
        }
      : null,
    events: eventsResult.rows.map((event) => ({
      id: event.id,
      title: event.event_type === "FULL_REFILL" ? "Depósito lleno" : "Carga manual",
      meta: `${new Date(event.event_at).toLocaleDateString("es-ES")} · ${liters(event.liters_added)} · ${money(
        event.price_total
      )}`
    })),
    spending: {
      totalSpent: money(spend.total_spent),
      totalLiters: liters(spend.total_liters),
      totalEvents: Number(spend.total_events),
      from,
      to
    }
  };
}
