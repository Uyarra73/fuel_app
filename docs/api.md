# API Inicial

## Stack asumido

- Next.js App Router
- Vercel Functions
- PostgreSQL
- JSON REST

## Nota de direccion

La carpeta `api/` contiene un prototipo inicial en Express, pero para despliegue en Vercel la direccion recomendada es mover esta API dentro de una app Next.js usando `Route Handlers`.

## Estructura

- objetivo recomendado:
- `app/api/health/route.ts`
- `app/api/templates/route.ts`
- `app/api/vehicles/route.ts`
- `app/api/fuel-events/route.ts`
- `app/api/trips/route.ts`

- referencia temporal:
- [api/package.json](../api/package.json)
- [api/src/routes](../api/src/routes)

## Variables de entorno

Usa [api/.env.example](../api/.env.example) como base:

```env
PORT=4000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/fuel_app
CORS_ORIGIN=http://localhost:3000
```

## Endpoints iniciales

### Health

- `GET /api/health`

Comprueba que la API responde y que PostgreSQL esta accesible.

### Templates

- `GET /api/templates`
- `GET /api/templates/:id`

Soporta `search`, `limit` y `offset`.

### Vehicles

- `GET /api/vehicles?userId=...`
- `GET /api/vehicles/:id`
- `POST /api/vehicles`

Al crear un vehiculo tambien crea su fila inicial en `fuel_state`.

### Fuel events

- `GET /api/fuel-events?vehicleId=...`
- `POST /api/fuel-events`

De momento la API guarda el evento y, si recibe datos suficientes, actualiza `fuel_state`.

### Trips

- `GET /api/trips?vehicleId=...`
- `POST /api/trips`
- `POST /api/trips/:id/points`

## Como arrancarlo

### Opcion recomendada con Vercel

1. Crear una app `Next.js`.
2. Conectar un proveedor Postgres compatible con Vercel.
3. Cargar [db/schema.sql](../db/schema.sql).
4. Implementar las rutas en `app/api`.
5. Desplegar en Vercel.

### Opcion local para desarrollo

1. Crear la base de datos PostgreSQL.
2. Ejecutar [db/schema.sql](../db/schema.sql).
3. Ejecutar [db/seed.sql](../db/seed.sql) si quieres datos de ejemplo.
4. Levantar la app Next.js en local.

Si no tienes `psql` disponible en terminal, sigue la guia de [docs/windows-postgres-setup.md](./windows-postgres-setup.md) usando pgAdmin.

## Datos de prueba

El seed crea:

- usuario demo `demo@fuelapp.local`
- una `Yamaha XT660R` de ejemplo
- estado inicial de combustible
- un evento `FULL_REFILL`

IDs utiles para pruebas iniciales:

- `userId`: `11111111-1111-1111-1111-111111111111`
- `vehicleId`: `44444444-4444-4444-4444-444444444444`
- `templateId`: `33333333-3333-3333-3333-333333333333`

## Limites actuales

- No hay autenticacion todavia.
- No hay validacion avanzada de payloads.
- La logica de estimacion y calibracion aun no esta implementada.
- La insercion de `trip_points` convendra optimizarla por lotes.
- Falta la migracion del prototipo Express a una app Next.js preparada para Vercel.
