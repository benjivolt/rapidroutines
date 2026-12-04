import { forwardRef } from "react";
import { Link, useLocation } from "react-router-dom";
import PropTypes from "prop-types";
import { navbarLinks } from "@/constants";
import mark from "@/assets/mark.png";
import { cn } from "@/utils/cn";

export const Sidebar = forwardRef(({ collapsed }, ref) => {
    const location = useLocation();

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
                    {!collapsed && <span className="text-[15px] font-medium tracking-[-0.01em] text-fg">RapidRoutines</span>}
                </a>
            </div>
            <div className="flex w-full flex-1 flex-col overflow-y-auto overflow-x-hidden px-3 pb-4 pt-2 [scrollbar-width:_thin]">
                {navbarLinks.map((group, gi) => (
                    <nav key={gi} aria-label={group.title || "Overview"} className={cn("sidebar-group", collapsed && "md:items-center")}>
                        {group.title && !collapsed && <p className="sidebar-group-title">{group.title}</p>}
                        {group.title && collapsed && <div className="mx-auto my-3 h-px w-6 bg-line" />}
                        {group.links.map((link) => {
                            const active = location.pathname === link.path;
                            return (
                                <Link
                                    key={link.label}
                                    to={link.path}
                                    aria-current={active ? "page" : undefined}
                                    className={cn("sidebar-item", collapsed && "md:w-9 md:justify-center md:px-0", active && "active")}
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
                <div className="border-t border-line px-5 py-4 text-xs text-fg-3">
                    Video stays on your device
                </div>
            )}
        </aside>
    );
});

Sidebar.displayName = "Sidebar";

Sidebar.propTypes = {
    collapsed: PropTypes.bool,
};
