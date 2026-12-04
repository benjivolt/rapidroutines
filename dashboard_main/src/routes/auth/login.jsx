import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { AuthShell, Field, FormError } from "@/components/auth/auth-shell";

const LoginPage = () => {
    const [email, setEmail] = useState(() => localStorage.getItem("rememberedEmail") || "");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem("rememberedEmail")));
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const { login, isLoading, error, setError } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from || "/";

    useEffect(() => {
        setError(null);
        setFieldErrors({});
    }, [email, password, setError]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting) return;
        const errs = {};
        if (!email.trim()) errs.email = "Enter your email address.";
        if (!password) errs.password = "Enter your password.";
        setFieldErrors(errs);
        if (Object.keys(errs).length) return;

        try {
            setIsSubmitting(true);
            const result = await login(email.trim(), password);
            if (result.success) {
                if (rememberMe) localStorage.setItem("rememberedEmail", email.trim());
                else localStorage.removeItem("rememberedEmail");
                navigate(from, { replace: true });
            }
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const busy = isSubmitting || isLoading;

    return (
        <AuthShell
            title="Welcome back"
            subtitle="Sign in to see your sets, debriefs and coach notes"
            footer={
                <>
                    New to RapidRoutines?{" "}
                    <Link
                        to="/signup"
                        className="font-medium text-accent hover:underline"
                    >
                        Create an account
                    </Link>
                    <Link
                        to="/"
                        className="mt-2 block text-fg-3 hover:text-fg"
                    >
                        Continue as guest
                    </Link>
                </>
            }
        >
            <FormError>{error}</FormError>
            <form
                onSubmit={handleSubmit}
                className="space-y-4"
                noValidate
            >
                <Field
                    id="email"
                    label="Email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={busy}
                    error={fieldErrors.email}
                />
                <Field
                    id="password"
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={busy}
                    error={fieldErrors.password}
                    hint={
                        <Link
                            to="/forgot-password"
                            className="text-xs font-medium text-accent hover:underline"
                        >
                            Forgot password?
                        </Link>
                    }
                    right={
                        <button
                            type="button"
                            className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-fg-3 hover:text-fg-2"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    }
                />
                <label className="flex items-center gap-2 text-sm text-fg-2">
                    <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-line-strong text-accent focus:ring-accent"
                    />
                    Remember my email
                </label>
                <button
                    type="submit"
                    disabled={busy}
                    className="btn-primary h-11 w-full"
                >
                    {busy ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
                        </>
                    ) : (
                        "Sign in"
                    )}
                </button>
            </form>
        </AuthShell>
    );
};

export default LoginPage;
