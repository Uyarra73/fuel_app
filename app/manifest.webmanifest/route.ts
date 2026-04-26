import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    name: "Fuel App",
    short_name: "FuelApp",
    description: "PWA para motos sin aforador con estimacion de combustible restante",
    start_url: "/",
    display: "standalone",
    background_color: "#f5efe4",
    theme_color: "#d96f32",
    lang: "es",
    icons: []
  });
}
