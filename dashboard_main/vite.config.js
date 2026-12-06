import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
    plugins: [react()],
    base: "/dashboard/",
    server: {
        port: 3000,
        fs: { allow: [".."] },
        proxy: { "/api": process.env.API_TARGET || "http://localhost:5000" },
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
            "@motion": path.resolve(__dirname, "../packages/motion/src"),
        },
    },
    build: {
        target: "es2022",
        chunkSizeWarningLimit: 700,
        rollupOptions: {
            output: {
                manualChunks: {
                    react: ["react", "react-dom", "react-router-dom"],
                },
            },
        },
    },
});
