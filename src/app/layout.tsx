import type { Metadata, Viewport } from "next";
import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/inter";
import "./globals.css";
import "./poster.css";
import "./lobbies.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { Shell } from "@/components/shell/Shell";

export const metadata: Metadata = {
  title: { default: "VALO INSTANT", template: "%s · VALO INSTANT" },
  description: "Find a Valorant party in seconds and read the whole game: agents, weapons, skins, maps with callouts, ranks and more.",
  applicationName: "VALO INSTANT",
  appleWebApp: { capable: true, title: "VALO INSTANT", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#101012", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">
        <AuthProvider>
          <Shell>{children}</Shell>
        </AuthProvider>
      </body>
    </html>
  );
}
