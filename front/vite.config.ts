import { networkInterfaces } from 'node:os';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const PORT = 5173;

// Adresses du poste sur le réseau local (Wi-Fi, Ethernet), affichées sur l'écran de l'animateur.
// Les cartes virtuelles (WSL, Docker, VirtualBox…) sont exclues : les téléphones ne peuvent pas les joindre.
const lanUrls = Object.entries(networkInterfaces())
  .filter(([name]) => !/vEthernet|WSL|Docker|VirtualBox|VMware|Hyper-V/i.test(name))
  .flatMap(([, addresses]) => addresses ?? [])
  .filter((address) => address.family === 'IPv4' && !address.internal)
  .map((address) => `http://${address.address}:${PORT}`);

export default defineConfig({
  plugins: [svelte(), tailwindcss()],
  define: { __LAN_URLS__: JSON.stringify(lanUrls) },
  server: {
    host: true, // écoute sur toutes les cartes réseau : accessible depuis les téléphones du même Wi-Fi
    port: PORT,
    strictPort: true, // port occupé → erreur claire, plutôt qu'un autre port que l'écran n'afficherait pas
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': { target: 'http://localhost:3000', ws: true },
    },
  },
});
