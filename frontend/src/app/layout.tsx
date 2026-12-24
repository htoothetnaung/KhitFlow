import type { Metadata } from "next";
import "../styles/tokens.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "KhitFlow — Bilingual AI Automation for Myanmar Businesses",
  description:
    "Automate Messenger, Viber, Telegram, and WhatsApp operations in Myanmar and English with fast Jev routing, simple chat, and 1-click staff approval.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Myanmar:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
