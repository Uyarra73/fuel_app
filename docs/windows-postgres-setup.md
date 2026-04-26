# PostgreSQL en Windows sin Docker

Esta guia sirve para arrancar la base local aunque en el terminal no existan `docker`, `psql` o `createdb`.

## Opcion recomendada

Instalar PostgreSQL para Windows con:

- PostgreSQL Server
- pgAdmin

Durante la instalacion:

- puerto recomendado: `5432`
- usuario recomendado: `postgres`
- contrasena: la que prefieras, pero luego tendras que reflejarla en `api/.env`

## Crear la base de datos con pgAdmin

1. Abrir pgAdmin.
2. Conectarte al servidor local PostgreSQL.
3. Click derecho en `Databases`.
4. Elegir `Create > Database...`.
5. Nombre: `fuel_app`.
6. Guardar.

## Cargar el schema

1. Seleccionar la base `fuel_app`.
2. Abrir `Tools > Query Tool`.
3. Abrir el archivo [db/schema.sql](../db/schema.sql).
4. Ejecutarlo completo.

Si termina sin errores, ya tendras las tablas y tipos creados.

## Cargar datos de ejemplo

1. En la misma base `fuel_app`, abrir otra vez `Query Tool`.
2. Abrir [db/seed.sql](../db/seed.sql).
3. Ejecutarlo completo.

Eso dejara:

- un usuario demo,
- plantillas de moto,
- una moto de ejemplo,
- estado inicial del combustible,
- un repostaje inicial.

## Configurar la API

Crear `api/.env` a partir de [api/.env.example](../api/.env.example) y ajustar `DATABASE_URL`.

Ejemplo:

```env
PORT=4000
DATABASE_URL=postgres://postgres:TU_PASSWORD@localhost:5432/fuel_app
CORS_ORIGIN=http://localhost:3000
```

## Arrancar la API

Desde la carpeta `api`:

```powershell
npm install
npm run dev
```

## Pruebas rapidas

Cuando la API arranque, deberias poder abrir:

- `http://localhost:4000/api/health`
- `http://localhost:4000/api/templates`
- `http://localhost:4000/api/vehicles?userId=11111111-1111-1111-1111-111111111111`

## Datos demo

- `userId`: `11111111-1111-1111-1111-111111111111`
- `vehicleId`: `44444444-4444-4444-4444-444444444444`
- `templateId`: `33333333-3333-3333-3333-333333333333`

## Si mas adelante instalas la CLI

Cuando `psql` exista en el terminal, podras automatizarlo asi:

```powershell
psql -U postgres -d fuel_app -f db/schema.sql
psql -U postgres -d fuel_app -f db/seed.sql
```
