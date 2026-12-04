import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { AuthShell, Field, FormError } from "@/components/auth/auth-shell";
import { PasswordChecklist } from "@/components/auth/password-checklist";
import { isValidPassword } from "@/features/auth/password";

const ResetPasswordPage = () => {
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [done, setDone] = useState(false);
    const [errors, setErrors] = useState({});
    const { resetPassword, isLoading, error, setError } = useAuth();
    const navigate = useNavigate();
    const { token } = useParams();

    useEffect(() => {
        if (!token) navigate("/forgot-password");
    }, [token, navigate]);

    useEffect(() => {
        if (!done) return undefined;
        const id = setTimeout(() => navigate("/login"), 3000);
        return () => clearTimeout(id);
    }, [done, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        const errs = {};
        if (!isValidPassword(password)) errs.password = "Your password needs to meet every requirement below.";
        if (password !== confirm) errs.confirm = "The passwords don't match.";
        setErrors(errs);
        if (Object.keys(errs).length) return;
        if (await resetPassword(token, password)) setDone(true);
    };

    if (done) {
        return (
            <AuthShell title="Password updated">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900 animate-fade-in">
                    <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                    <p className="mt-3">You can now sign in with your new password. Taking you there now…</p>
                </div>
                <Link to="/login" className="btn-primary mt-4 w-full">
                    Sign in
                </Link>
            </AuthShell>
        );
    }

    const toggle = (
        <button
            type="button"
            className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:text-slate-700"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
        >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
    );

    return (
        <AuthShell
            title="Choose a new password"
            footer={
                <Link to="/login" className="font-medium text-brand-700 hover:underline">
                    Back to sign in
                </Link>
            }
        >
            <FormError>{error}</FormError>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                    <Field
                        id="password"
                        label="New password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                        error={errors.password}
                        right={toggle}
                    />
                    <PasswordChecklist password={password} />
                </div>
                <Field
                    id="confirm"
                    label="Confirm new password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    disabled={isLoading}
                    error={errors.confirm}
                />
                <button type="submit" disabled={isLoading} className="btn-primary h-11 w-full">
                    {isLoading ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Updating…
                        </>
                    ) : (
                        "Update password"
                    )}
                </button>
            </form>
        </AuthShell>
    );
};

export default ResetPasswordPage;
