import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fuel App",
  description: "PWA para estimar combustible restante en motos sin aforador",
  manifest: "/manifest.webmanifest"
};

export const viewport: Viewport = {
  themeColor: "#d96f32"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-ES">
      <body>{children}</body>
    </html>
  );
}
