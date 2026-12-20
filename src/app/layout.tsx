import { Suspense } from "react";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import { LibraryProvider } from "@/components/LibraryProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArdStreaming – Watch Movies & Shows Online",
  description: "Stream the latest trending movies and shows in cinematic quality.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Inter font — avoids Turbopack next/font/google resolution bug */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4830968010691838"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <LibraryProvider>
          <Suspense fallback={<header className="site-header" />}>
            <Navbar />
          </Suspense>
          <main className="site-main">{children}</main>
        </LibraryProvider>
        <footer className="site-footer">
          <div className="page-width site-footer-inner">
            <span>ArdStreaming</span>
            <span>Movie and TV metadata from TMDB</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
