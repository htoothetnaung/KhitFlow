import type { Metadata } from "next";
import "../styles/tokens.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "KhitFlow — Human, meet Flow.",
  description:
    "Automate Messenger, Viber, Telegram, and WhatsApp operations in Myanmar and English with fast TypeSafe Jev routing, Google ADK 2.0 workflows, and 1-click staff approval.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&family=Noto+Sans+Myanmar:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
