import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";
import { GoogleOAuthProvider } from "@react-oauth/google";

export const metadata: Metadata = {
  title: "Fimiku | Safe & Soft Food-Grade Silicone Baby Essentials",
  description:
    "Direct manufacturer of 100% food-grade platinum silicone baby products. Teething toys, self-feeding plates, sensory play, and baby essentials.",
  keywords: [
    "baby silicone",
    "food grade silicone teether",
    "baby feeding suction plate",
    "Fimiku baby brand",
    "safe baby products India",
  ],
  verification: {
    google: "Isl8kDLoHL4E2P829PW6_9jmluoXsWKrhJcP8WznV6w",
  },
  icons: {
    icon: "/logo-icon.png",
    apple: "/logo-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#8044F0",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const googleClientId =
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";

  const appContent = (
    <AuthProvider>
      <CartProvider>
        <div className="relative flex min-h-screen w-full flex-col">
          <Navbar />

          <main className="flex-1 pb-16 md:pb-0">
            {children}
          </main>

          <Footer />
          <MobileBottomNav />
        </div>
      </CartProvider>
    </AuthProvider>
  );

  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen flex flex-col antialiased">

        {/* Google Tag Manager - Fimiku */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-KT6L3J67"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>

        <Script
          id="google-tag-manager"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){
                w[l]=w[l]||[];
                w[l].push({
                  'gtm.start': new Date().getTime(),
                  event:'gtm.js'
                });
                var f=d.getElementsByTagName(s)[0],
                    j=d.createElement(s),
                    dl=l!=='dataLayer'?'&l='+l:'';
                j.async=true;
                j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;
                f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','GTM-KT6L3J67');
            `,
          }}
        />

        {googleClientId ? (
          <GoogleOAuthProvider clientId={googleClientId}>
            {appContent}
          </GoogleOAuthProvider>
        ) : (
          appContent
        )}
      </body>
    </html>
  );
}