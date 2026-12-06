import { useMediaQuery } from "@uidotdev/usehooks";
import { useClickOutside } from "@/hooks/use-click-outside";
import { Sidebar } from "@/layouts/sidebar";
import { Header } from "@/layouts/header";
import { cn } from "@/utils/cn";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { navbarLinks } from "@/constants";
import PropTypes from "prop-types";

const Layout = ({ children }) => {
    const isDesktopDevice = useMediaQuery("(min-width: 768px)");
    const [collapsed, setCollapsed] = useState(!isDesktopDevice);
    const sidebarRef = useRef(null);
    const { pathname } = useLocation();

    useEffect(() => {
        const link = navbarLinks.flatMap((g) => g.links).find((l) => l.path === pathname);
        document.title = link && link.path !== "/" ? `${link.label} · RapidRoutines` : "Dashboard · RapidRoutines";
    }, [pathname]);

    useEffect(() => {
        setCollapsed(!isDesktopDevice);
    }, [isDesktopDevice]);

    useClickOutside([sidebarRef], () => {
        if (!isDesktopDevice && !collapsed) {
            setCollapsed(true);
        }
    });

    return (
        <div className="min-h-screen bg-canvas">
            <div
                className={cn(
                    "pointer-events-none fixed inset-0 -z-10 bg-black opacity-0 transition-opacity",
                    !collapsed && "max-md:pointer-events-auto max-md:z-50 max-md:opacity-60",
                )}
            />
            <Sidebar
                ref={sidebarRef}
                collapsed={collapsed}
            />
            <div className={cn("transition-[margin] duration-300", collapsed ? "md:ml-16" : "md:ml-[248px]")}>
                <Header
                    collapsed={collapsed}
                    setCollapsed={setCollapsed}
                />
                <main className="h-[calc(100vh-56px)] overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:px-8 lg:py-8">
                    <div key={pathname} className="animate-fade-in">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
};

Layout.propTypes = {
    children: PropTypes.node.isRequired
};

export default Layout;
