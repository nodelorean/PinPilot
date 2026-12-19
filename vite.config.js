import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    // three.js (~720 kB min) est isolé dans son propre fichier, mis en cache par le navigateur
    // et chargé uniquement à l'ouverture d'une vue 3D : le seuil d'alerte est relevé en conséquence.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 20 }],
        },
      },
    },
  },
})
