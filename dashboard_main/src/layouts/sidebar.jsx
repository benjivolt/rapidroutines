import { forwardRef } from "react";
import { Link, useLocation } from "react-router-dom";
import PropTypes from "prop-types";
import { navbarLinks } from "@/constants";
import logoLight from "@/assets/main_logo.png";
import faviconLight from "@/assets/favicon.png";
import { cn } from "@/utils/cn";

export const Sidebar = forwardRef(({ collapsed }, ref) => {
    const location = useLocation();

    return (
        <aside
            ref={ref}
            aria-label="Main navigation"
            className={cn(
                "fixed z-[100] flex h-full w-[248px] flex-col overflow-x-hidden border-r border-slate-200 bg-white [transition:_width_300ms_cubic-bezier(0.4,_0,_0.2,_1),_left_300ms_cubic-bezier(0.4,_0,_0.2,_1)]",
                collapsed ? "md:w-[72px] md:items-center" : "md:w-[248px]",
                collapsed ? "max-md:-left-full" : "max-md:left-0",
            )}
        >
            <div className="flex h-[60px] shrink-0 items-center px-4">
                <a href="https://rapidroutines.org/" aria-label="RapidRoutines home">
                    <img
                        src={collapsed ? faviconLight : logoLight}
                        alt="RapidRoutines"
                        width={collapsed ? 32 : 168}
                        className={collapsed ? "h-8 w-8" : "h-auto max-h-9 w-auto"}
                    />
                </a>
            </div>
            <div className="flex w-full flex-1 flex-col gap-y-3 overflow-y-auto overflow-x-hidden px-3 pb-3 [scrollbar-width:_thin]">
                {navbarLinks.map((group) => (
                    <nav key={group.title} aria-label={group.title} className={cn("sidebar-group", collapsed && "md:items-center")}>
                        {!collapsed && <p className="sidebar-group-title">{group.title}</p>}
                        {group.links.map((link) => {
                            const active = location.pathname === link.path;
                            return (
                                <Link
                                    key={link.label}
                                    to={link.path}
                                    aria-current={active ? "page" : undefined}
                                    className={cn("sidebar-item", collapsed && "md:w-11 md:justify-center md:px-0", active && "active")}
                                    title={collapsed ? link.label : undefined}
                                >
                                    <link.icon size={20} className="flex-shrink-0" aria-hidden="true" />
                                    {!collapsed && <span className="flex-1 whitespace-nowrap">{link.label}</span>}
                                    {!collapsed && link.badge && (
                                        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">{link.badge}</span>
                                    )}
                                </Link>
                            );
                        })}
                    </nav>
                ))}
            </div>
        </aside>
    );
});

Sidebar.displayName = "Sidebar";

Sidebar.propTypes = {
    collapsed: PropTypes.bool,
};
