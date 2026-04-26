import { AppHeader, MainMenu } from "@/components/app-shell";

export default function HomePage() {
  return (
    <main className="simpleShell">
      <AppHeader />

      <section className="homeHero">
        <h1 className="homeTitle">Fuel App</h1>
        <p className="homeLead">Instrumentacion sobria para combustible, gasto y viaje.</p>
      </section>

      <section className="homePanel">
        <div className="heroBadge">Panel principal</div>
        <strong className="homePanelTitle">Selecciona una función</strong>
      </section>

      <MainMenu />
    </main>
  );
}
