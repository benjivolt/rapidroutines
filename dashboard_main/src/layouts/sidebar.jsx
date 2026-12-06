import { forwardRef, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import PropTypes from "prop-types";
import { Play, ShieldCheck } from "lucide-react";
import { navbarLinks } from "@/constants";
import mark from "@/assets/mark.png";
import { cn } from "@/utils/cn";

export const Sidebar = forwardRef(({ collapsed }, ref) => {
    const location = useLocation();
    const listRef = useRef(null);
    const [marker, setMarker] = useState(null);

    // One marker slides to the active page instead of each link painting its own background.
    useLayoutEffect(() => {
        const list = listRef.current;
        const el = list?.querySelector('[aria-current="page"]');
        if (!el) return setMarker(null);
        const a = el.getBoundingClientRect();
        const b = list.getBoundingClientRect();
        setMarker({ top: a.top - b.top + list.scrollTop, left: a.left - b.left, width: a.width, height: a.height });
    }, [location.pathname, collapsed]);

    return (
        <aside
            ref={ref}
            aria-label="Main navigation"
            className={cn(
                "fixed z-[100] flex h-full w-[248px] flex-col overflow-x-hidden border-r border-line bg-sunken [transition:_width_300ms_cubic-bezier(0.22,1,0.36,1),_left_300ms_cubic-bezier(0.22,1,0.36,1)]",
                collapsed ? "md:w-16 md:items-center" : "md:w-[248px]",
                collapsed ? "max-md:-left-full" : "max-md:left-0",
            )}
        >
            <div className={cn("flex h-14 shrink-0 items-center", collapsed ? "md:px-0" : "px-5")}>
                <a href="/" aria-label="RapidRoutines home" className="flex items-center gap-2.5 rounded-md">
                    <img src={mark} alt="" width={22} height={22} className="h-[22px] w-[22px]" />
                    {!collapsed && (
                        <span className="font-display text-[17px] font-semibold tracking-[-0.01em] text-fg [font-stretch:88%]">RapidRoutines</span>
                    )}
                </a>
            </div>

            <div className={cn("pt-2", collapsed ? "px-0" : "px-3")}>
                <Link
                    to="/repbot"
                    className={cn("btn-primary w-full", collapsed && "md:size-9 md:w-9 md:px-0")}
                    title={collapsed ? "Start a set" : undefined}
                >
                    <Play size={14} strokeWidth={2} className="fill-current" aria-hidden="true" />
                    {!collapsed && "Start a set"}
                </Link>
            </div>

            <div ref={listRef} className="relative flex w-full flex-1 flex-col overflow-y-auto overflow-x-hidden px-3 pb-4 pt-1 [scrollbar-width:_thin]">
                {marker && (
                    <span
                        aria-hidden="true"
                        className="absolute rounded-lg bg-raised shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] transition-[top,left,width,height] duration-300 ease-out"
                        style={marker}
                    >
                        <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent" />
                    </span>
                )}
                {navbarLinks.map((group, gi) => (
                    <nav key={gi} aria-label={group.title || "Overview"} className={cn("sidebar-group", collapsed && "md:items-center")}>
                        {group.title && !collapsed && <p className="sidebar-group-title">{group.title}</p>}
                        {group.title && collapsed && <div className="mx-auto my-3 h-px w-6 bg-line" />}
                        {!group.title && <div className="h-3" />}
                        {group.links.map((link) => {
                            const active = location.pathname === link.path;
                            return (
                                <Link
                                    key={link.label}
                                    to={link.path}
                                    aria-current={active ? "page" : undefined}
                                    className={cn("sidebar-item hover:bg-white/[0.03]", collapsed && "md:w-9 md:justify-center md:px-0", active && "active hover:bg-transparent")}
                                    title={collapsed ? link.label : undefined}
                                >
                                    <link.icon size={16} strokeWidth={1.5} className="flex-shrink-0" aria-hidden="true" />
                                    {!collapsed && <span className="flex-1 whitespace-nowrap">{link.label}</span>}
                                </Link>
                            );
                        })}
                    </nav>
                ))}
            </div>
            {!collapsed && (
                <div className="flex items-start gap-2.5 border-t border-line px-5 py-4 text-xs leading-5 text-fg-3">
                    <ShieldCheck size={14} strokeWidth={1.5} className="mt-[3px] shrink-0" aria-hidden="true" />
                    <span>Pose tracking runs on this device. Video never leaves it.</span>
                </div>
            )}
        </aside>
    );
});

Sidebar.displayName = "Sidebar";

Sidebar.propTypes = {
    collapsed: PropTypes.bool,
};
