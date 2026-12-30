import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ClerkProvider } from "@clerk/nextjs";
import { ConvexClientProvider } from "@/components/providers/convex-client-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { PullToRefresh } from "@/components/pwa/pull-to-refresh";
import "./globals.css";

const bricolage = localFont({
  src: "./fonts/bricolage-grotesque.woff2",
  variable: "--font-display",
  weight: "200 800",
  display: "swap",
});

const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans.woff2",
  variable: "--font-body",
  weight: "200 800",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono.woff2",
  variable: "--font-code",
  weight: "100 800",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lappd.w4vy.xyz"),
  title: {
    default: "LaPpD — Receipts or It Didn't Happen",
    template: "%s | LaPpD",
  },
  description:
    "Turn your group chat's fake hustle talk into a verified side-hustle race. Drop encrypted receipts, call cap on your friends, and lap the squad.",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    url: "https://lappd.w4vy.xyz",
    siteName: "LaPpD",
    title: "LaPpD — Talk less. Show the receipt. Lap your friends.",
    description:
      "Private side-hustle earnings arenas across 50+ currencies. Encrypted self-destructing receipts, peer verification, unfiltered overtake alerts, and disappearing squad chat.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "LaPpD — Side-Hustle Earnings Arena Preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LaPpD — Talk less. Show the receipt. Lap your friends.",
    description:
      "Turn your group chat's fake hustle talk into a verified side-hustle race. Drop encrypted receipts, call cap, and lap your friends.",
    images: ["/og-image.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "LaPpD",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF8F5" },
    { media: "(prefers-color-scheme: dark)", color: "#09090B" },
  ],
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('lappd-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored === 'dark' || (stored !== 'light' && prefersDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
  } catch (e) {}
  window.addEventListener('beforeinstallprompt', function(e) {
    e.preventDefault();
    window.__lappdInstallPrompt = e;
    window.dispatchEvent(new Event('lappd-install-ready'));
  });
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
      afterSignOutUrl="/"
    >
      <html
        lang="en"
        suppressHydrationWarning
        className={`${bricolage.variable} ${jakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
      >
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        </head>
        <body className="min-h-full flex flex-col bg-background text-foreground">
          <ThemeProvider>
            <PullToRefresh />
            <ConvexClientProvider>{children}</ConvexClientProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
