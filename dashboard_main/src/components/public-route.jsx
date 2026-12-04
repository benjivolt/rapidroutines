import { Navigate } from "react-router-dom";
import PropTypes from "prop-types";
import { useAuth } from "@/contexts/auth-context";

/** Sign-in pages: full screen, without the app shell. Signed-in visitors go to the dashboard. */
export const PublicRoute = ({ children }) => {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-canvas">
                <div
                    className="h-9 w-9 animate-spin rounded-full border-2 border-fg-3 border-t-transparent"
                    role="status"
                    aria-label="Loading"
                />
            </div>
        );
    }

    if (isAuthenticated) return <Navigate to="/" replace />;

    return children;
};

PublicRoute.propTypes = {
    children: PropTypes.node.isRequired,
};
