import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Finright",
    short_name: "Finright",
    description: "PF withdrawals and rejected claims, handled by experts.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbfaf7",
    theme_color: "#2e3a67",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
