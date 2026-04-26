import {
  createVehicle,
  setActiveVehicleForUser,
  updateVehicleConfiguration
} from "@/app/actions";
import { EditIcon } from "@/components/icons";
import { ScreenPage } from "@/components/app-shell";
import { getDashboardSnapshot } from "@/lib/data/dashboard";

type MotoProps = {
  searchParams?: Promise<{
    userId?: string;
    vehicleId?: string;
    edit?: string;
    add?: string;
  }>;
};

export default async function MotoPage({ searchParams }: MotoProps) {
  const resolvedSearchParams = (await searchParams) ?? {};
  const isEditMode = resolvedSearchParams.edit === "1";
  const showAddForm = resolvedSearchParams.add === "1";
  const snapshot = await getDashboardSnapshot({
    userId: resolvedSearchParams.userId,
    vehicleId: resolvedSearchParams.vehicleId
  });
  const selectedUser = snapshot.selectedUser;

  return (
    <ScreenPage
      current="moto"
      query={{
        userId: selectedUser?.id,
        vehicleId: snapshot.filters.vehicleId
      }}
      title="Moto"
    >
      {selectedUser ? (
        <div className="contextBar">
          <strong>{selectedUser.name}</strong>
          <span>{selectedUser.email}</span>
        </div>
      ) : (
        <p className="emptyState">Primero elige un usuario.</p>
      )}

      {selectedUser ? (
        <>
          <section className="sectionBlock">
            <p className="sectionLabel">Asociadas</p>

            {snapshot.vehicles.length > 0 ? (
              <ul className="simpleList">
                {snapshot.vehicles.map((vehicle) => (
                  <li key={vehicle.id}>
                    <div className="listLink listLinkEdit">
                      <div className="listLinkHead">
                        <div className="listLinkTitle">
                          <strong>{vehicle.name}</strong>
                          {vehicle.isActive ? <span className="activePill">Activa</span> : null}
                        </div>

                        <div className="listLinkActions">
                          <form action={setActiveVehicleForUser}>
                            <input name="userId" type="hidden" value={selectedUser.id} />
                            <input name="vehicleId" type="hidden" value={vehicle.id} />
                            <button className="secondaryButton selectBikeButton" type="submit">
                              {vehicle.isActive ? "En uso" : "Seleccionar"}
                            </button>
                          </form>

                          <a
                            className="editBadge"
                            aria-label={`Editar ${vehicle.name}`}
                            href={`/moto?userId=${selectedUser.id}&vehicleId=${vehicle.id}&edit=1`}
                          >
                            <EditIcon className="cardIcon" />
                          </a>
                        </div>
                      </div>
                      <span>{vehicle.meta}</span>
                      <span>{vehicle.remaining}</span>
                      <span>{vehicle.baseConsumption}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="emptyState">Sin motos. Añade la primera al final de la pantalla.</p>
            )}
          </section>

          {snapshot.selectedVehicle && isEditMode ? (
            <section className="sectionBlock sectionBlockMuted">
              <p className="sectionLabel">Ajuste de moto</p>

              <div className="contextBar">
                <strong>{snapshot.selectedVehicle.name}</strong>
                <span>
                  Depósito {snapshot.selectedVehicle.tankCapacity} · Consumo base {snapshot.selectedVehicle.baseConsumption}
                </span>
              </div>

              <form action={updateVehicleConfiguration} className="simpleForm">
                <input name="userId" type="hidden" value={selectedUser.id} />
                <input name="vehicleId" type="hidden" value={snapshot.selectedVehicle.id} />
                <input name="nickname" placeholder="Alias" />
                <input min="1" name="tankCapacityL" placeholder="Depósito litros" step="0.1" type="number" />
                <input
                  min="0.1"
                  name="estimatedConsumptionL100"
                  placeholder="Consumo real L/100 km"
                  required
                  step="0.1"
                  type="number"
                />

                <button className="secondaryButton secondaryButtonAccent" type="submit">
                  Guardar ajustes
                </button>

                <a className="secondaryButton cancelButton secondaryButtonMuted" href={`/moto?userId=${selectedUser.id}`}>
                  Volver
                </a>
              </form>
            </section>
          ) : null}

          <section className="sectionBlock sectionBlockMuted">
            <p className="sectionLabel">Añadir moto</p>

            <a className="primaryButton" href={`/moto?userId=${selectedUser.id}&add=1`}>
              Añadir moto
            </a>

            {showAddForm ? (
              <form action={createVehicle} className="simpleForm">
                <input name="userId" type="hidden" value={selectedUser.id} />

                <select name="templateId" defaultValue="">
                  <option value="">Lista predefinida</option>
                  {snapshot.templates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>

                <input name="nickname" placeholder="Alias" />
                <input name="brand" placeholder="Marca manual" />
                <input name="model" placeholder="Modelo manual" />
                <input min="1900" name="modelYear" placeholder="Año" type="number" />
                <input min="1" name="tankCapacityL" placeholder="Depósito litros" step="0.1" type="number" />
                <input
                  min="0.1"
                  name="estimatedConsumptionL100"
                  placeholder="Consumo estimado L/100 km"
                  required
                  step="0.1"
                  type="number"
                />

                <button className="primaryButton" type="submit">
                  Guardar
                </button>

                <a className="secondaryButton cancelButton" href={`/moto?userId=${selectedUser.id}`}>
                  Cancelar
                </a>
              </form>
            ) : null}
          </section>
        </>
      ) : null}
    </ScreenPage>
  );
}
