import { Activity, BookOpen, CalendarRange, LayoutGrid, MessageSquare, ScanLine, Timer, TreePine } from "lucide-react";

export const navbarLinks = [
    {
        title: null,
        links: [{ label: "Dashboard", icon: LayoutGrid, path: "/" }],
    },
    {
        title: "Train",
        links: [
            { label: "RepBot", icon: Activity, path: "/repbot" },
            { label: "HoldBot", icon: Timer, path: "/holdbot" },
            { label: "Mobility Scan", icon: ScanLine, path: "/mobility" },
            { label: "Coach", icon: MessageSquare, path: "/chatbot" },
        ],
    },
    {
        title: "Plan",
        links: [
            { label: "Planner", icon: CalendarRange, path: "/planner" },
            { label: "Library", icon: BookOpen, path: "/library" },
            { label: "RapidTree", icon: TreePine, path: "/rapidtree" },
        ],
    },
];
