import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const font = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"] });

export const metadata = {
  title: "Aster - Sesli Günlük Görev Çıkarıcı",
  description: "Gününü anlat, Aster görevlerini çıkarsın.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body className={`${font.className} min-h-screen antialiased`}>{children}</body>
    </html>
  );
}
