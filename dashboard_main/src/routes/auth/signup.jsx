import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { AuthShell, Field, FormError } from "@/components/auth/auth-shell";
import { PasswordChecklist } from "@/components/auth/password-checklist";
import { isValidPassword } from "@/features/auth/password";

const TERMS_URL = "https://docs.google.com/document/d/18YQf-p_lAWLWkv4xXltvtJMY8fW0MRn5ur2BUNjhdHE/edit?tab=t.lx86jybafkpq";
const PRIVACY_URL = "https://docs.google.com/document/d/18YQf-p_lAWLWkv4xXltvtJMY8fW0MRn5ur2BUNjhdHE/edit?tab=t.0";

const SignupPage = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const { signup, error, setError, isLoading } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        setError(null);
    }, [name, email, password, setError]);

    const validate = () => {
        const e = {};
        if (!name.trim()) e.name = "Enter your name.";
        if (!email.trim()) e.email = "Enter your email address.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "That email address doesn't look right.";
        if (!isValidPassword(password)) e.password = "Your password needs to meet every requirement below.";
        if (!termsAccepted) e.terms = "Please accept the Terms of Service and Privacy Policy.";
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isSubmitting || !validate()) return;
        try {
            setIsSubmitting(true);
            if (await signup(name.trim(), email.trim(), password)) navigate("/");
        } catch {
            setError("Something went wrong. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const busy = isSubmitting || isLoading;

    return (
        <AuthShell
            title="Create your account"
            subtitle="Free forever. Save your sets, track streaks and unlock skills."
            footer={
                <>
                    Already have an account?{" "}
                    <Link to="/login" className="font-semibold text-brand-700 hover:underline">
                        Sign in
                    </Link>
                </>
            }
        >
            <FormError>{error}</FormError>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Field id="name" label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} error={errors.name} placeholder="Alex" />
                <Field
                    id="email"
                    label="Email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={busy}
                    error={errors.email}
                    placeholder="you@example.com"
                />
                <div>
                    <Field
                        id="password"
                        label="Password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={busy}
                        error={errors.password}
                        right={
                            <button
                                type="button"
                                className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:text-slate-700"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        }
                    />
                    <PasswordChecklist password={password} />
                </div>

                <label className="flex items-start gap-2.5 text-sm text-slate-600">
                    <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        disabled={busy}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        aria-invalid={errors.terms ? "true" : undefined}
                    />
                    <span>
                        I agree to the{" "}
                        <a href={TERMS_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 hover:underline">
                            Terms of Service
                        </a>{" "}
                        and{" "}
                        <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 hover:underline">
                            Privacy Policy
                        </a>
                        .
                    </span>
                </label>
                {errors.terms && <p className="-mt-2 text-xs text-rose-600">{errors.terms}</p>}

                <button type="submit" disabled={busy} className="btn-primary h-11 w-full">
                    {busy ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Creating account…
                        </>
                    ) : (
                        <>
                            <Check className="h-4 w-4" /> Create account
                        </>
                    )}
                </button>
            </form>
        </AuthShell>
    );
};

export default SignupPage;
