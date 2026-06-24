import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Gatekeeper",
  description: "Authentication and dashboard application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
