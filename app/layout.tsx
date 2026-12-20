import "./globals.css";
import Header from "@/components/header";
import { Montserrat, Quicksand } from "next/font/google";

export const metadata = {
  title: "Recipes and Foods App",
  description: "A collection of recipes and foods.",
  icons: {
    icon: "/favicon.ico",
  },
};
const quicksand = Quicksand({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-sans",
});
const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-display",
});
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${quicksand.variable} ${montserrat.variable}`}>
        <Header />
        {children}
      </body>
    </html>
  );
}
