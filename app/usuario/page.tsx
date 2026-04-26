import { createAccount } from "@/app/actions";
import { ScreenPage } from "@/components/app-shell";
import { getDashboardSnapshot } from "@/lib/data/dashboard";

export default async function UsuarioPage() {
  const snapshot = await getDashboardSnapshot();

  return (
    <ScreenPage current="usuario" title="Usuario">
      <section className="sectionBlock">
        <p className="sectionLabel">Registrados</p>

        {snapshot.users.length > 0 ? (
          <ul className="simpleList">
            {snapshot.users.map((user) => (
              <li key={user.id}>
                <a className="listLink" href={`/moto?userId=${user.id}`}>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="emptyState">Sin usuarios. Crea el primero para comenzar.</p>
        )}
      </section>

      <section className="sectionBlock sectionBlockMuted">
        <p className="sectionLabel">Añadir usuario</p>

        <form action={createAccount} className="simpleForm">
          <input name="displayName" placeholder="Nombre" required />
          <input name="email" placeholder="Email" type="email" required />
          <button className="primaryButton" type="submit">
            Crear
          </button>
        </form>
      </section>
    </ScreenPage>
  );
}
