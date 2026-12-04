import { lazy as reactLazy, Suspense } from "react";

// After a deploy, an open tab may ask for route chunks that no longer exist.
// Reload once to pick up the new build instead of showing a blank page.
const lazy = (load) =>
    reactLazy(() =>
        load().catch((err) => {
            const key = "rr:chunk-reload";
            if (!sessionStorage.getItem(key)) {
                sessionStorage.setItem(key, "1");
                window.location.reload();
                return new Promise(() => {});
            }
            throw err;
        }).then((mod) => {
            sessionStorage.removeItem("rr:chunk-reload");
            return mod;
        }),
    );
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import PropTypes from "prop-types";
import Layout from "@/routes/layout";
import DashboardPage from "@/routes/dashboard/page";
import LoginPage from "@/routes/auth/login";
import SignupPage from "@/routes/auth/signup";
import ForgotPasswordPage from "@/routes/auth/forgot-password";
import ResetPasswordPage from "@/routes/auth/reset-password";
import { ProtectedRoute } from "@/components/protected-route";
import { PublicRoute } from "@/components/public-route";
import { useAuth } from "@/contexts/auth-context";

// Camera tools and heavier pages load on demand so the dashboard opens fast.
const ChatbotPage = lazy(() => import("@/routes/chatbot/page"));
const RepBotPage = lazy(() => import("@/routes/repbot/page"));
const HoldBotPage = lazy(() => import("@/routes/holdbot/page"));
const MobilityPage = lazy(() => import("@/routes/mobility/page"));
const PlannerPage = lazy(() => import("@/routes/planner/page"));
const LibraryPage = lazy(() => import("@/routes/library/page"));
const RapidTreePage = lazy(() => import("@/routes/rapidtree/page"));
const ProfilePage = lazy(() => import("@/routes/profile/page"));

function PageFallback() {
    return (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
            <div className="skeleton h-8 w-56" />
            <div className="skeleton h-4 w-96 max-w-full" />
            <div className="skeleton mt-2 h-72 w-full" />
        </div>
    );
}

function Page({ children }) {
    return (
        <Layout>
            <Suspense fallback={<PageFallback />}>{children}</Suspense>
        </Layout>
    );
}

Page.propTypes = { children: PropTypes.node.isRequired };

function App() {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-canvas">
                <div className="h-9 w-9 animate-spin rounded-full border-2 border-fg-3 border-t-transparent" role="status" aria-label="Loading" />
            </div>
        );
    }

    return (
        <Router basename="/dashboard">
            <Routes>
                <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
                <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
                <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
                <Route path="/reset-password/:token" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />

                <Route path="/" element={<Page><DashboardPage /></Page>} />
                <Route path="/repbot" element={<Page><RepBotPage /></Page>} />
                <Route path="/holdbot" element={<Page><HoldBotPage /></Page>} />
                <Route path="/mobility" element={<Page><MobilityPage /></Page>} />
                <Route path="/chatbot" element={<Page><ChatbotPage limited={!isAuthenticated} /></Page>} />
                <Route path="/library" element={<Page><LibraryPage limited={!isAuthenticated} /></Page>} />
                <Route path="/planner" element={<Page><PlannerPage /></Page>} />
                <Route path="/exercise-tracker" element={<Navigate to="/planner" replace />} />
                <Route path="/rapidtree" element={<Page><RapidTreePage /></Page>} />
                <Route path="/profile" element={<ProtectedRoute><Page><ProfilePage /></Page></ProtectedRoute>} />

                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </Router>
    );
}

export default App;
