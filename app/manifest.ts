import type { MetadataRoute } from "next";

// Installable child app ("Add to home screen"). Starts on the card screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AQUANEX سبّاح",
    short_name: "AQUANEX",
    lang: "ar",
    dir: "rtl",
    start_url: "/kid",
    scope: "/kid",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0a2540",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
