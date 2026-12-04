import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronsLeft, User, LogIn, UserPlus } from "lucide-react";
import PropTypes from "prop-types";
import { useAuth } from "@/contexts/auth-context";
import userImg from "@/assets/user.png";
import { useClickOutside } from "@/hooks/use-click-outside";

export const Header = ({ collapsed, setCollapsed }) => {
    const { isAuthenticated, user, logout } = useAuth();
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const userMenuRef = useRef(null);
    const userImgRef = useRef(null);

    useClickOutside([userMenuRef, userImgRef], () => {
        setUserMenuOpen(false);
    });

    return (
        <header className="relative z-10 flex h-[60px] items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur">
            <div className="flex items-center gap-x-3">
                <button
                    type="button"
                    className="btn-ghost size-10"
                    onClick={() => setCollapsed(!collapsed)}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                    <ChevronsLeft className={collapsed ? "rotate-180 transition-transform" : "transition-transform"} />
                </button>
            </div>
            
            <div className="flex items-center">
                {isAuthenticated ? (
                    <div className="relative">
                        <button
                            type="button"
                            ref={userImgRef}
                            onClick={() => setUserMenuOpen(!userMenuOpen)}
                            aria-haspopup="menu"
                            aria-expanded={userMenuOpen}
                            aria-label="Account menu"
                            className="block h-9 w-9 overflow-hidden rounded-full border border-slate-200 transition hover:ring-4 hover:ring-slate-100"
                        >
                            <img 
                                src={userImg} 
                                alt={user?.name || "User"} 
                                className="h-full w-full object-cover"
                            />
                        </button>

                        {userMenuOpen && (
                            <div 
                                ref={userMenuRef}
                                role="menu"
                                className="absolute right-0 top-full mt-2 w-56 origin-top-right animate-fade-in overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
                            >
                                <div className="px-4 py-2 border-b border-slate-200">
                                    <p className="text-sm font-medium text-slate-900 truncate">
                                        {user?.name || "User"}
                                    </p>
                                    <p className="text-xs text-slate-500 truncate">
                                        {user?.email}
                                    </p>
                                </div>
                                <Link 
                                    to="/profile" 
                                    className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                                    onClick={() => setUserMenuOpen(false)}
                                >
                                    <User className="h-4 w-4" />
                                    Profile
                                </Link>
                                <button 
                                    onClick={() => {
                                        logout();
                                        setUserMenuOpen(false);
                                    }}
                                    className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                >
                                    <LogIn className="h-4 w-4" />
                                    Sign out
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-2">
                        <Link 
                            to="/login" 
                            className="btn-ghost h-9 px-3 text-sm font-semibold text-slate-700"
                        >
                            <LogIn className="h-4 w-4" />
                            Sign in
                        </Link>
                        <Link 
                            to="/signup" 
                            className="btn-primary h-9 px-3"
                        >
                            <UserPlus className="h-4 w-4" />
                            Create account
                        </Link>
                    </div>
                )}
            </div>
        </header>
    );
};

Header.propTypes = {
    collapsed: PropTypes.bool,
    setCollapsed: PropTypes.func,
};
