import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The AI Rankers | SEO Client Portal",
  description: "Client portal and agency workspace for SEO reporting and delivery operations.",
  manifest: "/manifest.json",
  themeColor: "#2a165b",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AI Rankers",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.webp" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`}} />
        <script dangerouslySetInnerHTML={{ __html: `if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})`}} />
      </head>
      <body>{children}</body>
    </html>
  );
}
