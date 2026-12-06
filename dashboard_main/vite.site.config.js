import { defineConfig } from "vite";
import path from "path";

/**
 * Builds the public site's 3D stage into /js/site3d. The entry is small; three.js and the
 * stage load as a separate chunk once the page has painted.
 */
export default defineConfig({
    base: "/js/site3d/",
    publicDir: false,
    resolve: {
        alias: {
            "@motion": path.resolve(__dirname, "../packages/motion/src"),
        },
    },
    build: {
        target: "es2022",
        outDir: path.resolve(__dirname, "../js/site3d"),
        emptyOutDir: true,
        modulePreload: false,
        chunkSizeWarningLimit: 800,
        rollupOptions: {
            input: path.resolve(__dirname, "src/site/main.js"),
            output: {
                entryFileNames: "site3d.js",
                chunkFileNames: "[name]-[hash].js",
            },
        },
    },
});
