import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LaPpD — Side-Hustle Earnings Arena",
    short_name: "LaPpD",
    description:
      "Track side-hustle earnings head-to-head with friends. Upload encrypted receipts, verify payouts, and race to the top.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#09090B",
    theme_color: "#6366F1",
    categories: ["finance", "productivity", "social"],
    icons: [
      {
        src: "/lappd-logo.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/lappd-logo.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
