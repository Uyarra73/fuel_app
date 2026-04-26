import { ScreenPage } from "@/components/app-shell";
import { getDashboardSnapshot } from "@/lib/data/dashboard";
import { TripClient } from "@/app/viaje/trip-client";

type ViajeProps = {
  searchParams?: Promise<{
    userId?: string;
    vehicleId?: string;
  }>;
};

export default async function ViajePage({ searchParams }: ViajeProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const snapshot = await getDashboardSnapshot({
    userId: resolvedSearchParams.userId,
    vehicleId: resolvedSearchParams.vehicleId
  });

  return (
    <ScreenPage
      current="viaje"
      query={{
        userId: snapshot.filters.userId,
        vehicleId: snapshot.selectedVehicle?.id ?? snapshot.filters.vehicleId
      }}
      title="Viaje"
    >
      {snapshot.selectedVehicle ? (
        <>
          {snapshot.selectedVehicle.lowFuel ? (
            <div className="warningCard">
              <strong>Reserva baja</strong>
              <span>Quedan menos de 4 litros en el depósito.</span>
            </div>
          ) : null}
          <TripClient vehicle={snapshot.selectedVehicle} />
        </>
      ) : (
        <p className="emptyState">Primero completa usuario, moto, repostaje y precio.</p>
      )}
    </ScreenPage>
  );
}
