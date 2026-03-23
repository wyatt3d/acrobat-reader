import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Acrobat Reader — PDF Viewer",
  description: "A browser-based PDF reader with professional tools",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
