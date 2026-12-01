import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The AI Rankers | SEO Client Portal",
  description: "Client portal and agency workspace for SEO reporting and delivery operations.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
