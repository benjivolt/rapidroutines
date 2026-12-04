export default {
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
    theme: {
        extend: {
            colors: {
                primary: "#1e628c",
                brand: {
                    50: "#eef7fc",
                    100: "#d6ecf7",
                    200: "#acd7ee",
                    300: "#76bbe0",
                    400: "#3f98cb",
                    500: "#1e7bb0",
                    600: "#1e628c",
                    700: "#1b5072",
                    800: "#1a425d",
                    900: "#17364c",
                    950: "#0e2232",
                },
            },
            fontFamily: {
                sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
            },
            keyframes: {
                "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
                "rise-in": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
                pop: { "0%": { transform: "scale(1)" }, "35%": { transform: "scale(1.18)" }, "100%": { transform: "scale(1)" } },
                "cue-in": { from: { opacity: "0", transform: "translateY(-6px) scale(.98)" }, to: { opacity: "1", transform: "none" } },
                shimmer: { from: { backgroundPosition: "200% 0" }, to: { backgroundPosition: "-200% 0" } },
            },
            animation: {
                "fade-in": "fade-in .35s ease-out both",
                "rise-in": "rise-in .45s cubic-bezier(.2,.7,.2,1) both",
                pop: "pop .38s cubic-bezier(.2,.7,.2,1)",
                "cue-in": "cue-in .25s ease-out both",
                shimmer: "shimmer 1.6s linear infinite",
            },
        },
    },
    plugins: [],
};
