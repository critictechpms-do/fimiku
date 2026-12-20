
import type { Metadata, Viewport } from "next";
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
