// Graphite ramp + one accent (the RapidRoutines blue, lifted for dark surfaces).
// Surfaces and text stay neutral; color lives in the accent, charts and the pose overlay.
export default {
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
    theme: {
        extend: {
            colors: {
                sunken: "#0f0f10",
                canvas: "#141415",
                surface: "#19191b",
                raised: { DEFAULT: "#212123", 2: "#2a2a2d" },
                line: { DEFAULT: "rgb(237 237 237 / 0.08)", strong: "rgb(237 237 237 / 0.14)" },
                fg: { DEFAULT: "#ededed", 2: "#a1a1a6", 3: "#85858b" },
                accent: { DEFAULT: "#4a9fd4", strong: "#6db3e0", ink: "#08131b", soft: "rgb(74 159 212 / 0.12)" },
                positive: { DEFAULT: "#4cc38a", soft: "rgb(76 195 138 / 0.12)" },
                negative: { DEFAULT: "#e5484d", soft: "rgb(229 72 77 / 0.12)" },
                caution: { DEFAULT: "#e2a336", soft: "rgb(226 163 54 / 0.12)" },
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
                sans: ["Geist Variable", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
                display: ["Archivo Variable", "Geist Variable", "ui-sans-serif", "system-ui", "sans-serif"],
                mono: ["Geist Mono Variable", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
            },
            fontSize: {
                "2xs": ["11px", "16px"],
            },
            transitionTimingFunction: {
                out: "cubic-bezier(0.22, 1, 0.36, 1)",
            },
            keyframes: {
                "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
                "rise-in": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
                pop: { "0%": { transform: "scale(1)" }, "35%": { transform: "scale(1.08)" }, "100%": { transform: "scale(1)" } },
                "cue-in": { from: { opacity: "0", transform: "translateY(-4px)" }, to: { opacity: "1", transform: "none" } },
                shimmer: { from: { backgroundPosition: "200% 0" }, to: { backgroundPosition: "-200% 0" } },
                "roll-in": { from: { transform: "translateY(55%)", opacity: "0", filter: "blur(2px)" }, to: { transform: "none", opacity: "1", filter: "none" } },
                "lights-on": { "0%": { opacity: "0" }, "30%": { opacity: ".55" }, "38%": { opacity: ".2" }, "100%": { opacity: "1" } },
                "sweep": { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(100%)" } },
            },
            animation: {
                "fade-in": "fade-in .2s cubic-bezier(0.22, 1, 0.36, 1) both",
                "rise-in": "rise-in .4s cubic-bezier(0.22, 1, 0.36, 1) both",
                pop: "pop .3s cubic-bezier(0.22, 1, 0.36, 1)",
                "cue-in": "cue-in .2s cubic-bezier(0.22, 1, 0.36, 1) both",
                shimmer: "shimmer 1.6s linear infinite",
                "roll-in": "roll-in .32s cubic-bezier(0.22, 1, 0.36, 1) both",
                "lights-on": "lights-on 1.1s cubic-bezier(0.22, 1, 0.36, 1) both",
                sweep: "sweep 2.4s cubic-bezier(0.65, 0, 0.35, 1) infinite",
            },
        },
    },
    plugins: [],
};
