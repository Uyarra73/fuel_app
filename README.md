# Fuel App

Base inicial para una PWA orientada a motos sin aforador que estima el combustible restante a partir de:

- capacidad del deposito,
- repostajes manuales,
- evento de deposito lleno,
- recorridos y puntos GPS,
- parametros de consumo calibrables.

## Enfoque del producto

La aplicacion no depende de un sensor de nivel. En su lugar:

1. El usuario elige una plantilla de moto o crea una manualmente.
2. La app carga valores iniciales orientativos de deposito, reserva y consumo.
3. Cada repostaje y cada trayecto actualizan el estado estimado del combustible.
4. Con el tiempo, el sistema ajusta los parametros del consumo real del usuario.

## Modelo de datos

El modelo inicial esta en [db/schema.sql](./db/schema.sql).

Entidades principales:

- `motorcycle_templates`: catalogo orientativo de motos/modelos.
- `users`: propietarios de los vehiculos.
- `vehicles`: moto concreta del usuario.
- `fuel_events`: repostajes y ajustes manuales.
- `fuel_state`: estado estimado actual del deposito.
- `trips`: trayectos resumidos.
- `trip_points`: puntos GPS opcionales para reconstruccion y analitica.
- `model_parameters`: parametros de consumo iniciales y calibrados.

## Eventos de combustible

Eventos base soportados por el esquema:

- `FULL_REFILL`: el deposito queda lleno.
- `MANUAL_ADD`: se anaden litros al deposito.
- `CONSUMPTION_ADJUSTMENT`: correccion manual del combustible estimado.
- `RESET_ESTIMATE`: reinicio del estado estimado.

Logica base:

```txt
FULL_REFILL:
  fuel_remaining_l = tank_capacity_l

MANUAL_ADD:
  fuel_remaining_l = min(fuel_remaining_l + liters_added, tank_capacity_l)

DURING_ROUTE:
  fuel_remaining_l = fuel_remaining_l - estimated_fuel_used_l
```

## Arquitectura objetivo

Como despliegue objetivo, esta app deberia ir hacia:

- `Next.js` como app full-stack
- `Vercel` como plataforma de despliegue
- `PostgreSQL` como base de datos principal

La documentacion base esta en [docs/architecture.md](./docs/architecture.md) y [docs/api.md](./docs/api.md).

La carpeta [api/](./api) queda como prototipo inicial de contratos y dominio, pero no como arquitectura final recomendada para produccion en Vercel.

## App actual

Ya hay una base `Next.js` en la raiz del proyecto con:

- App Router
- rutas `app/api/*`
- landing inicial
- dashboard demo
- manifest PWA

Necesita una variable `DATABASE_URL` para poder arrancar.

## Entorno local rapido

Se puede levantar PostgreSQL en local con [docker-compose.yml](./docker-compose.yml).

Incluye inicializacion automatica con:

- [db/schema.sql](./db/schema.sql)
- [db/seed.sql](./db/seed.sql)

Si no tienes Docker ni la CLI de PostgreSQL, usa la guia de Windows en [docs/windows-postgres-setup.md](./docs/windows-postgres-setup.md).

## Siguiente orden recomendado

1. Instalar dependencias y arrancar la app `Next.js`.
2. Conectar PostgreSQL y validar las rutas `app/api`.
3. Anadir autenticacion y modelo de usuario real.
4. Implementar el motor de estimacion/calibracion del combustible.
