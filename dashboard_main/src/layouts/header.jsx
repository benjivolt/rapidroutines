import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { LogOut, PanelLeft, User } from "lucide-react";
import PropTypes from "prop-types";
import { useAuth } from "@/contexts/auth-context";
import { useClickOutside } from "@/hooks/use-click-outside";

const initials = (name = "") =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("") || "U";

export const Header = ({ collapsed, setCollapsed }) => {
    const { isAuthenticated, user, logout } = useAuth();
    const [open, setOpen] = useState(false);
    const menuRef = useRef(null);
    const buttonRef = useRef(null);

    useClickOutside([menuRef, buttonRef], () => setOpen(false));

    return (
        <header className="relative z-10 flex h-14 items-center justify-between border-b border-line bg-canvas/90 px-3 backdrop-blur sm:px-4">
            <button type="button" className="btn-ghost size-9" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
                <PanelLeft size={18} strokeWidth={1.5} />
            </button>

            {isAuthenticated ? (
                <div className="relative">
                    <button
                        type="button"
                        ref={buttonRef}
                        onClick={() => setOpen(!open)}
                        aria-haspopup="menu"
                        aria-expanded={open}
                        aria-label="Account menu"
                        className="grid size-8 place-items-center rounded-full border border-line-strong bg-raised text-xs text-fg transition-colors hover:bg-raised-2"
                    >
                        {initials(user?.name)}
                    </button>

                    {open && (
                        <div
                            ref={menuRef}
                            role="menu"
                            className="absolute right-0 top-full mt-2 w-60 origin-top-right animate-cue-in overflow-hidden rounded-xl border border-line-strong bg-surface p-1 shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
                        >
                            <div className="px-3 py-2">
                                <p className="truncate text-sm text-fg">{user?.name || "Account"}</p>
                                <p className="truncate text-xs text-fg-3">{user?.email}</p>
                            </div>
                            <div className="my-1 h-px bg-line" />
                            <Link to="/profile" role="menuitem" className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm text-fg-2 hover:bg-raised hover:text-fg" onClick={() => setOpen(false)}>
                                <User size={16} strokeWidth={1.5} /> Profile
                            </Link>
                            <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                    logout();
                                    setOpen(false);
                                }}
                                className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm text-fg-2 hover:bg-raised hover:text-fg"
                            >
                                <LogOut size={16} strokeWidth={1.5} /> Sign out
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex items-center gap-1">
                    <Link to="/login" className="btn-ghost h-8 px-3 text-sm">
                        Sign in
                    </Link>
                    <Link to="/signup" className="btn-primary h-8 px-3">
                        Create account
                    </Link>
                </div>
            )}
        </header>
    );
};

Header.propTypes = {
    collapsed: PropTypes.bool,
    setCollapsed: PropTypes.func,
};
