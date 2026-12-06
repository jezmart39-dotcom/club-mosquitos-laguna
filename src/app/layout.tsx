import type { Metadata } from "next";
import { Plus_Jakarta_Sans, UnifrakturMaguntia } from "next/font/google";
import { SmoothScrollProvider } from "@/components/layout/SmoothScrollProvider";
import { AccountProvider } from "@/modules/account/AccountProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const unifrakturMaguntia = UnifrakturMaguntia({
  variable: "--font-old-english",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Club Mosquitos Laguna | Sitio Oficial",
  description:
    "Por ti todo, sin ti nada. Portal oficial del Club Mosquitos Laguna: próximos partidos, tabla general, plantilla, abonos y boletos digitales.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${plusJakartaSans.variable} ${unifrakturMaguntia.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#040B07] font-sans text-white selection:bg-[#00A84F]/40 selection:text-white">
        <SmoothScrollProvider>
          <AccountProvider>{children}</AccountProvider>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
