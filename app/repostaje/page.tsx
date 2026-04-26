import { createFuelEvent, resetFuelToZero } from "@/app/actions";
import { FuelPlusIcon } from "@/components/icons";
import { ScreenPage } from "@/components/app-shell";
import { getDashboardSnapshot } from "@/lib/data/dashboard";

type RepostajeProps = {
  searchParams?: Promise<{
    userId?: string;
    vehicleId?: string;
    add?: string;
  }>;
};

export default async function RepostajePage({ searchParams }: RepostajeProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const showAddForm = resolvedSearchParams.add === "1";
  const snapshot = await getDashboardSnapshot({
    userId: resolvedSearchParams.userId,
    vehicleId: resolvedSearchParams.vehicleId
  });

  return (
    <ScreenPage
      current="repostaje"
      query={{
        userId: snapshot.filters.userId,
        vehicleId: snapshot.selectedVehicle?.id ?? snapshot.filters.vehicleId
      }}
      title="Repostaje"
    >
      {snapshot.selectedVehicle ? (
        <div className="contextBar">
          <strong>{snapshot.selectedVehicle.name}</strong>
          <span>{snapshot.selectedVehicle.meta}</span>
        </div>
      ) : (
        <p className="emptyState">Primero elige una moto.</p>
      )}

      {snapshot.selectedVehicle ? (
        <>
          <section className="sectionBlock">
            <p className="sectionLabel">Estado del depósito</p>

            <div className="remainingCard">
              <span>Nivel estimado</span>
              <strong>{snapshot.selectedVehicle.fuelRemaining}</strong>
              <small>Capacidad {snapshot.selectedVehicle.tankCapacity}</small>
            </div>

            {snapshot.lastEvent ? (
              <div className="contextBar">
                <strong>Último repostaje</strong>
                <span>
                  {snapshot.lastEvent.title} · {snapshot.lastEvent.liters}
                </span>
              </div>
            ) : (
              <p className="emptyState">Sin repostajes previos. El estado actual parte del valor guardado.</p>
            )}

            {snapshot.selectedVehicle.lowFuel ? (
              <div className="warningCard">
                <strong>Reserva baja</strong>
                <span>Quedan menos de 4 litros en el depósito.</span>
              </div>
            ) : null}

            <form action={resetFuelToZero} className="simpleForm">
              <input name="userId" type="hidden" value={snapshot.filters.userId ?? ""} />
              <input name="vehicleId" type="hidden" value={snapshot.selectedVehicle.id} />
              <button className="secondaryButton" type="submit">
                Resetear a cero
              </button>
            </form>
          </section>

          <section className="sectionBlock sectionBlockMuted">
            <p className="sectionLabel">Repostaje</p>

            <a
              className="primaryButton iconButton"
              href={`/repostaje?userId=${snapshot.filters.userId ?? ""}&vehicleId=${snapshot.selectedVehicle.id}&add=1`}
            >
              <FuelPlusIcon className="cardIcon" />
              <span>Añadir repostaje</span>
            </a>

            {showAddForm ? (
              <form action={createFuelEvent} className="simpleForm">
                <input name="userId" type="hidden" value={snapshot.filters.userId ?? ""} />
                <input name="vehicleId" type="hidden" value={snapshot.selectedVehicle.id} />

                <select name="eventType" defaultValue="MANUAL_ADD">
                  <option value="MANUAL_ADD">Añadir litros</option>
                  <option value="FULL_REFILL">Depósito lleno</option>
                </select>

                <input min="0" name="litersAdded" placeholder="Litros" step="0.01" type="number" />

                <button className="primaryButton iconButton" type="submit">
                  <FuelPlusIcon className="cardIcon" />
                  <span>Guardar repostaje</span>
                </button>

                <a
                  className="secondaryButton cancelButton"
                  href={`/repostaje?userId=${snapshot.filters.userId ?? ""}&vehicleId=${snapshot.selectedVehicle.id}`}
                >
                  Cancelar
                </a>
              </form>
            ) : null}
          </section>

          {snapshot.events.length > 0 ? (
            <ul className="simpleList">
              {snapshot.events.slice(0, 3).map((event) => (
                <li key={event.id}>
                  <strong>{event.title}</strong>
                  <span>{event.meta}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="emptyState">Aún no hay repostajes registrados.</p>
          )}
        </>
      ) : null}
    </ScreenPage>
  );
}
