import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";
import { SyncBoot } from "@/components/layout/sync-boot";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
});

export const metadata: Metadata = {
  title: { default: "MAUV Concursos", template: "%s · MAUV Concursos" },
  description: "Não estude mais por tentativa e erro. Estude com estratégia.",
};

export const viewport: Viewport = {
  themeColor: "#17172A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geist.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full">
        <SyncBoot />
        {children}
      </body>
    </html>
  );
}
