import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FleetSim",
    short_name: "FleetSim",
    description: "Replay seeded warehouse robot simulations under failures.",
    start_url: "/app",
    display: "standalone",
    background_color: "#e7e9df",
    theme_color: "#365a41",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/favicon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
