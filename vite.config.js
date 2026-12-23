import { resolve } from 'path'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        products: resolve(__dirname, 'products.html'),
        founders: resolve(__dirname, 'founders-circle.html'),
        birds: resolve(__dirname, 'winged-wonders.html'),
        guardians: resolve(__dirname, 'little-guardians.html'),
        admin: resolve(__dirname, 'admin.html'),
        admin_dir: resolve(__dirname, 'admin/index.html'),
        thomas: resolve(__dirname, 'profile-thomas.html'),
        salim: resolve(__dirname, 'profile-salim.html'),
        george: resolve(__dirname, 'profile-george.html'),
        anil: resolve(__dirname, 'profile-anil.html'),
        varughese: resolve(__dirname, 'profile-varughese.html'),
        shiva: resolve(__dirname, 'profile-shiva.html'),
        suhail: resolve(__dirname, 'profile-suhail.html'),
        john: resolve(__dirname, 'profile-john.html'),
      }
    }
  }
})
