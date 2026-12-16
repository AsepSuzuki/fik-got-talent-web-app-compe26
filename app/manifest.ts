import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sibermula",
    short_name: "sibermula",
    description:
      "Satu soal CTF kecil setiap hari untuk pemula, dikerjakan di terminal Linux yang berjalan di browser.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#141b1e",
    theme_color: "#141b1e",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
