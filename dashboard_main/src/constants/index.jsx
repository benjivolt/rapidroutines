import { Activity, BookOpen, LayoutGrid, ScanLine, Timer } from "lucide-react";

export const navbarLinks = [
    {
        title: null,
        links: [{ label: "Dashboard", icon: LayoutGrid, path: "/" }],
    },
    {
        title: "Camera",
        links: [
            { label: "RepBot", icon: Activity, path: "/repbot" },
            { label: "HoldBot", icon: Timer, path: "/holdbot" },
            { label: "Mobility Scan", icon: ScanLine, path: "/mobility" },
        ],
    },
    {
        title: "Learn",
        links: [{ label: "Library", icon: BookOpen, path: "/library" }],
    },
];
