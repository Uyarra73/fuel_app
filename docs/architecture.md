# Arquitectura Inicial

## Objetivo

Construir una PWA que estime el combustible restante en motos sin aforador usando eventos manuales, trayectos y calibracion progresiva.

## Arquitectura recomendada para Vercel

Como objetivo de despliegue, la arquitectura recomendada pasa a ser:

- `Next.js` con `App Router` como frontend y backend unificados
- `Vercel Functions` para operaciones servidoras
- `Postgres` gestionado externamente e integrado con Vercel
- PWA instalable sobre Next.js

Esto evita mantener un servidor Express separado y encaja mejor con el modelo de despliegue de Vercel.

## Capas

### 1. Catalogo de motos

`motorcycle_templates` ofrece una base inicial para:

- capacidad del deposito,
- reserva aproximada,
- consumos orientativos,
- estado conocido del aforador,
- trazabilidad de fuente y confianza.

Esto permite que el usuario no empiece desde cero.

### 2. Vehiculo del usuario

`vehicles` representa la moto real del usuario. Puede partir de una plantilla, pero sus datos son independientes.

### 3. Estado del combustible

`fuel_events` es la fuente de verdad historica.

`fuel_state` es una proyeccion materializada del estado actual:

- litros estimados,
- autonomia estimada,
- nivel de confianza.

### 4. Trayectos y GPS

`trips` resume el trayecto.

`trip_points` guarda muestras GPS opcionales para:

- reconstruccion del recorrido,
- velocidad media y maxima,
- modelo de consumo por tramos,
- futuras vistas analiticas.

### 5. Parametros del modelo

`model_parameters` separa:

- parametros por plantilla,
- parametros ajustados para una moto concreta.

## Distribucion tecnica recomendada

### 1. Web app

Una sola app `Next.js`:

- landing y panel web en escritorio
- interfaz movil para uso en ruta
- instalable como PWA

### 2. Backend dentro de Next.js

En lugar de `Node/Express` separado:

- `app/api/templates/route.ts`
- `app/api/vehicles/route.ts`
- `app/api/fuel-events/route.ts`
- `app/api/trips/route.ts`

Y, donde tenga sentido, acciones de servidor para operaciones ligadas a formularios.

### 3. Base de datos

Mantener PostgreSQL como base principal porque sigue encajando muy bien con:

- eventos historicos,
- trayectos,
- parametros calibrados,
- consultas analiticas posteriores.

### 4. Procesamiento

Separar claramente dos tipos de trabajo:

- lectura/escritura interactiva de baja latencia desde rutas API
- recalculos, calibracion y tareas periodicas mediante jobs

En Vercel, la calibracion diferida y recalculos globales encajan mejor como tareas programadas que como logica pesada en cada request.

## Flujo principal

1. El usuario crea un vehiculo desde plantilla o manualmente.
2. Marca `FULL_REFILL` al llenar el deposito.
3. Durante la ruta se crean `trips` y `trip_points`.
4. El backend estima `estimated_fuel_used_l`.
5. Se actualiza `fuel_state`.
6. En nuevos repostajes, el sistema corrige y calibra parametros.

## Replanteamiento del backend actual

El backend Express que definimos sigue siendo util como prototipo de dominio y contratos, pero ya no deberia ser la arquitectura objetivo de produccion si vamos a desplegar en Vercel.

La idea correcta ahora es:

1. conservar el esquema PostgreSQL;
2. reutilizar los contratos REST ya pensados;
3. migrar esos endpoints a `Next.js Route Handlers`;
4. dejar Express solo como referencia temporal o descartarlo despues.

## Decision importante

La lista de motos sin aforador es util como arranque, pero no debe bloquear la app.

Por eso el sistema soporta:

- `HAS_GAUGE`
- `NO_GAUGE`
- `UNKNOWN`

Asi podemos cargar modelos con informacion incompleta y mejorar la base con el tiempo.
