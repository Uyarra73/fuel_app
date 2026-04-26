import Link from "next/link";
import type { ReactNode } from "react";
import {
  BikeIcon,
  CoinIcon,
  FuelIcon,
  GaugeIcon,
  RiderIcon
} from "@/components/icons";

const menuItems = [
  { key: "usuario", href: "/usuario", label: "Usuario", Icon: RiderIcon },
  { key: "moto", href: "/moto", label: "Moto", Icon: BikeIcon },
  { key: "repostaje", href: "/repostaje", label: "Repostaje", Icon: FuelIcon },
  { key: "precio", href: "/precio", label: "Precio", Icon: CoinIcon },
  { key: "viaje", href: "/viaje", label: "Viaje", Icon: GaugeIcon }
];

function withQuery(href: string, query?: { userId?: string | null; vehicleId?: string | null }) {
  if (!query?.userId && !query?.vehicleId) {
    return href;
  }

  const searchParams = new URLSearchParams();

  if (query.userId) {
    searchParams.set("userId", query.userId);
  }

  if (query.vehicleId) {
    searchParams.set("vehicleId", query.vehicleId);
  }

  const suffix = searchParams.toString();
  return suffix ? `${href}?${suffix}` : href;
}

export function AppLogo() {
  return (
    <div className="brandMark">
      <span className="brandGlyph">F</span>
    </div>
  );
}

export function AppHeader() {
  return (
    <header className="appHeader">
      <Link className="brandBlock" href="/">
        <AppLogo />
        <div>
          <strong className="brandTitle">Fuel App</strong>
          <span className="brandSubtitle">Motor fuel instrument</span>
        </div>
      </Link>
    </header>
  );
}

export function MainMenu() {
  return (
    <nav className="mainMenu" aria-label="Menú principal">
      {menuItems.map(({ href, label, Icon }) => (
        <Link key={href} className="menuCard" href={href}>
          <span className="menuIcon">
            <Icon className="cardIcon" />
          </span>
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function FlowTabs({
  current,
  query
}: {
  current?: string;
  query?: { userId?: string | null; vehicleId?: string | null };
}) {
  return (
    <nav className="flowTabs" aria-label="Flujo">
      {menuItems.map(({ key, href, label }) => (
        <Link
          key={href}
          className={`flowTab${current === key ? " flowTabActive" : ""}`}
          href={withQuery(href, query)}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function ScreenPage({
  title,
  current,
  query,
  children
}: {
  title: string;
  current?: string;
  query?: { userId?: string | null; vehicleId?: string | null };
  children: ReactNode;
}) {
  return (
    <main className="simpleShell">
      <AppHeader />
      <FlowTabs current={current} query={query} />
      <section className="singleScreen">
        <div className="screenTitleRow">
          <h1 className="screenTitle">{title}</h1>
          <Link className="menuBack" href="/">
            Menú
          </Link>
        </div>
        {children}
      </section>
      <footer className="appFooter">
        <span>Fuel App</span>
        <span>Road instrument</span>
      </footer>
    </main>
  );
}
