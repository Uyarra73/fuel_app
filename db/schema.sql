-- PostgreSQL schema for a motorcycle fuel estimation app.
-- Focused on motorcycles without a fuel gauge, but flexible enough
-- to support models with known or unknown gauge status.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gauge_status') THEN
    CREATE TYPE gauge_status AS ENUM ('HAS_GAUGE', 'NO_GAUGE', 'UNKNOWN');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'fuel_event_type') THEN
    CREATE TYPE fuel_event_type AS ENUM (
      'FULL_REFILL',
      'MANUAL_ADD',
      'CONSUMPTION_ADJUSTMENT',
      'RESET_ESTIMATE'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'parameter_scope') THEN
    CREATE TYPE parameter_scope AS ENUM ('TEMPLATE', 'VEHICLE');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'parameter_status') THEN
    CREATE TYPE parameter_status AS ENUM ('DEFAULT', 'CALIBRATED', 'MANUAL_OVERRIDE');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'trip_status') THEN
    CREATE TYPE trip_status AS ENUM ('IN_PROGRESS', 'COMPLETED', 'CANCELLED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS motorcycle_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  variant TEXT,
  model_year_from INTEGER,
  model_year_to INTEGER,
  engine_cc INTEGER,
  market_region TEXT,
  tank_capacity_l NUMERIC(5,2) NOT NULL CHECK (tank_capacity_l > 0),
  reserve_l NUMERIC(5,2) CHECK (reserve_l >= 0),
  avg_consumption_l_100km NUMERIC(5,2) CHECK (avg_consumption_l_100km > 0),
  min_consumption_l_100km NUMERIC(5,2) CHECK (min_consumption_l_100km > 0),
  max_consumption_l_100km NUMERIC(5,2) CHECK (max_consumption_l_100km > 0),
  gauge_status gauge_status NOT NULL DEFAULT 'UNKNOWN',
  source_name TEXT,
  source_url TEXT,
  confidence_score NUMERIC(3,2) NOT NULL DEFAULT 0.50 CHECK (confidence_score >= 0 AND confidence_score <= 1),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_motorcycle_templates_lookup
  ON motorcycle_templates (brand, model, model_year_from, model_year_to);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE,
  display_name TEXT,
  locale TEXT DEFAULT 'es-ES',
  active_vehicle_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  motorcycle_template_id UUID REFERENCES motorcycle_templates(id) ON DELETE SET NULL,
  nickname TEXT,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  model_year INTEGER,
  plate_identifier TEXT,
  tank_capacity_l NUMERIC(5,2) NOT NULL CHECK (tank_capacity_l > 0),
  reserve_l NUMERIC(5,2) CHECK (reserve_l >= 0),
  gauge_status gauge_status NOT NULL DEFAULT 'UNKNOWN',
  initial_odometer_km NUMERIC(10,1) CHECK (initial_odometer_km >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_user_id ON vehicles (user_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_template_id ON vehicles (motorcycle_template_id);

CREATE TABLE IF NOT EXISTS model_parameters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope parameter_scope NOT NULL,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE CASCADE,
  motorcycle_template_id UUID REFERENCES motorcycle_templates(id) ON DELETE CASCADE,
  status parameter_status NOT NULL DEFAULT 'DEFAULT',
  avg_consumption_l_100km NUMERIC(5,2) NOT NULL CHECK (avg_consumption_l_100km > 0),
  city_consumption_l_100km NUMERIC(5,2) CHECK (city_consumption_l_100km > 0),
  road_consumption_l_100km NUMERIC(5,2) CHECK (road_consumption_l_100km > 0),
  highway_consumption_l_100km NUMERIC(5,2) CHECK (highway_consumption_l_100km > 0),
  idle_penalty_l_h NUMERIC(5,2) CHECK (idle_penalty_l_h >= 0),
  aggressiveness_factor NUMERIC(4,3) NOT NULL DEFAULT 1.000 CHECK (aggressiveness_factor > 0),
  speed_weight_factor NUMERIC(4,3) NOT NULL DEFAULT 1.000 CHECK (speed_weight_factor > 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_model_parameters_scope_target
    CHECK (
      (scope = 'TEMPLATE' AND motorcycle_template_id IS NOT NULL AND vehicle_id IS NULL) OR
      (scope = 'VEHICLE' AND vehicle_id IS NOT NULL AND motorcycle_template_id IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_model_parameters_vehicle_id ON model_parameters (vehicle_id);
CREATE INDEX IF NOT EXISTS idx_model_parameters_template_id ON model_parameters (motorcycle_template_id);

CREATE TABLE IF NOT EXISTS fuel_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL UNIQUE REFERENCES vehicles(id) ON DELETE CASCADE,
  estimated_fuel_remaining_l NUMERIC(5,2) NOT NULL CHECK (estimated_fuel_remaining_l >= 0),
  estimated_range_km NUMERIC(7,1) CHECK (estimated_range_km >= 0),
  last_odometer_km NUMERIC(10,1) CHECK (last_odometer_km >= 0),
  last_fuel_event_id UUID,
  last_trip_id UUID,
  is_estimate_reliable BOOLEAN NOT NULL DEFAULT FALSE,
  confidence_score NUMERIC(3,2) NOT NULL DEFAULT 0.50 CHECK (confidence_score >= 0 AND confidence_score <= 1),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fuel_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  trip_id UUID,
  event_type fuel_event_type NOT NULL,
  event_at TIMESTAMPTZ NOT NULL,
  odometer_km NUMERIC(10,1) CHECK (odometer_km >= 0),
  liters_added NUMERIC(5,2) CHECK (liters_added >= 0),
  price_total NUMERIC(8,2) CHECK (price_total >= 0),
  price_per_liter NUMERIC(6,3) CHECK (price_per_liter >= 0),
  station_name TEXT,
  is_tank_full BOOLEAN NOT NULL DEFAULT FALSE,
  estimated_fuel_before_l NUMERIC(5,2) CHECK (estimated_fuel_before_l >= 0),
  estimated_fuel_after_l NUMERIC(5,2) CHECK (estimated_fuel_after_l >= 0),
  user_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_fuel_events_required_values
    CHECK (
      (event_type = 'FULL_REFILL' AND is_tank_full = TRUE) OR
      (event_type = 'MANUAL_ADD' AND liters_added IS NOT NULL) OR
      (event_type IN ('CONSUMPTION_ADJUSTMENT', 'RESET_ESTIMATE'))
    )
);

CREATE INDEX IF NOT EXISTS idx_fuel_events_vehicle_time
  ON fuel_events (vehicle_id, event_at DESC);

CREATE TABLE IF NOT EXISTS trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  status trip_status NOT NULL DEFAULT 'IN_PROGRESS',
  start_odometer_km NUMERIC(10,1) CHECK (start_odometer_km >= 0),
  end_odometer_km NUMERIC(10,1) CHECK (end_odometer_km >= 0),
  distance_km NUMERIC(8,2) CHECK (distance_km >= 0),
  duration_s INTEGER CHECK (duration_s >= 0),
  avg_speed_kmh NUMERIC(6,2) CHECK (avg_speed_kmh >= 0),
  max_speed_kmh NUMERIC(6,2) CHECK (max_speed_kmh >= 0),
  estimated_fuel_used_l NUMERIC(5,2) CHECK (estimated_fuel_used_l >= 0),
  estimation_method TEXT,
  started_with_fuel_l NUMERIC(5,2) CHECK (started_with_fuel_l >= 0),
  ended_with_fuel_l NUMERIC(5,2) CHECK (ended_with_fuel_l >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trips_vehicle_started_at
  ON trips (vehicle_id, started_at DESC);

CREATE TABLE IF NOT EXISTS trip_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL,
  latitude NUMERIC(9,6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude NUMERIC(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  altitude_m NUMERIC(8,2),
  speed_kmh NUMERIC(6,2) CHECK (speed_kmh >= 0),
  heading_deg NUMERIC(6,2) CHECK (heading_deg >= 0 AND heading_deg < 360),
  accuracy_m NUMERIC(6,2) CHECK (accuracy_m >= 0),
  estimated_segment_fuel_l NUMERIC(6,4) CHECK (estimated_segment_fuel_l >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_points_trip_time
  ON trip_points (trip_id, recorded_at);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_users_active_vehicle'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT fk_users_active_vehicle
      FOREIGN KEY (active_vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_fuel_state_last_fuel_event'
  ) THEN
    ALTER TABLE fuel_state
      ADD CONSTRAINT fk_fuel_state_last_fuel_event
      FOREIGN KEY (last_fuel_event_id) REFERENCES fuel_events(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_fuel_state_last_trip'
  ) THEN
    ALTER TABLE fuel_state
      ADD CONSTRAINT fk_fuel_state_last_trip
      FOREIGN KEY (last_trip_id) REFERENCES trips(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_fuel_events_trip'
  ) THEN
    ALTER TABLE fuel_events
      ADD CONSTRAINT fk_fuel_events_trip
      FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE SET NULL;
  END IF;
END $$;

COMMENT ON TABLE motorcycle_templates IS
'Catalogo base orientativo de motos/modelos. No representa una moto concreta del usuario.';

COMMENT ON TABLE vehicles IS
'Moto real del usuario. Puede heredar datos de una plantilla y luego personalizarse.';

COMMENT ON TABLE model_parameters IS
'Parametros usados por el motor de estimacion, ya sean por plantilla o calibrados por vehiculo.';

COMMENT ON TABLE fuel_state IS
'Estado estimado actual del deposito para respuestas rapidas y alertas.';
