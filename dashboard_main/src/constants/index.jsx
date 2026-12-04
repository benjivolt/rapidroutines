import { Activity, BookOpen, Dumbbell, Home, MessageSquare, ScanLine, Timer, TreePine } from "lucide-react";

export const navbarLinks = [
    {
        title: "Overview",
        links: [{ label: "Dashboard", icon: Home, path: "/" }],
    },
    {
        title: "Train with AI",
        links: [
            { label: "RepBot", icon: Activity, path: "/repbot", badge: "30 moves" },
            { label: "HoldBot", icon: Timer, path: "/holdbot", badge: "New" },
            { label: "Mobility Scan", icon: ScanLine, path: "/mobility", badge: "New" },
            { label: "ChatBot", icon: MessageSquare, path: "/chatbot" },
        ],
    },
    {
        title: "Plan & progress",
        links: [
            { label: "Library", icon: BookOpen, path: "/library" },
            { label: "Exercise Tracker", icon: Dumbbell, path: "/exercise-tracker" },
            { label: "RapidTree", icon: TreePine, path: "/rapidtree" },
        ],
    },
];
