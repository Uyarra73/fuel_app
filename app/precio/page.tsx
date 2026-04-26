import { attachFuelPrice } from "@/app/actions";
import { ScreenPage } from "@/components/app-shell";
import { getDashboardSnapshot } from "@/lib/data/dashboard";

type PrecioProps = {
  searchParams?: Promise<{
    userId?: string;
    vehicleId?: string;
    eventId?: string;
    from?: string;
    to?: string;
  }>;
};

export default async function PrecioPage({ searchParams }: PrecioProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const snapshot = await getDashboardSnapshot({
    userId: resolvedSearchParams.userId,
    vehicleId: resolvedSearchParams.vehicleId,
    from: resolvedSearchParams.from,
    to: resolvedSearchParams.to
  });

  return (
    <ScreenPage
      current="precio"
      query={{
        userId: snapshot.filters.userId,
        vehicleId: snapshot.selectedVehicle?.id ?? snapshot.filters.vehicleId
      }}
      title="Precio"
    >
      {snapshot.lastEvent ? (
        <div className="contextBar">
          <strong>{snapshot.lastEvent.title}</strong>
          <span>{snapshot.lastEvent.liters}</span>
        </div>
      ) : (
        <p className="emptyState">Primero registra un repostaje.</p>
      )}

      {resolvedSearchParams.eventId && snapshot.selectedVehicle ? (
        <>
          <form action={attachFuelPrice} className="simpleForm">
            <input name="eventId" type="hidden" value={resolvedSearchParams.eventId} />
            <input name="userId" type="hidden" value={snapshot.filters.userId ?? ""} />
            <input name="vehicleId" type="hidden" value={snapshot.selectedVehicle.id} />
            <input name="priceTotal" placeholder="Importe EUR" step="0.01" type="number" />
            <button className="primaryButton" type="submit">
              Siguiente
            </button>
          </form>

          <form action="/precio" className="simpleForm secondaryForm">
            <input name="userId" type="hidden" value={snapshot.filters.userId ?? ""} />
            <input name="vehicleId" type="hidden" value={snapshot.selectedVehicle.id} />
            <input defaultValue={snapshot.spending.from} name="from" type="date" />
            <input defaultValue={snapshot.spending.to} name="to" type="date" />
            <button className="secondaryButton" type="submit">
              Filtrar gasto
            </button>
          </form>

          <div className="remainingCard">
            <span>Gasto</span>
            <strong>{snapshot.spending.totalSpent}</strong>
            <small>{snapshot.spending.totalLiters}</small>
          </div>
        </>
      ) : null}
    </ScreenPage>
  );
}
