import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default {
  base: "/ticketApp-vue-app/", // 👈 replace with your actual repo name
  plugins: [vue()],
};

