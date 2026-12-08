import type { MetadataRoute } from "next";

// Installable child app ("Add to home screen"). Starts on the card screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AquaLink سبّاح",
    short_name: "AquaLink",
    lang: "ar",
    dir: "rtl",
    start_url: "/kid",
    scope: "/kid",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0a2540",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
