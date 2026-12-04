import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { AuthShell, Field, FormError } from "@/components/auth/auth-shell";

const ForgotPasswordPage = () => {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);
    const { forgotPassword, isLoading, error, setError } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        if (!email.trim()) {
            setError("Enter the email address you signed up with.");
            return;
        }
        try {
            setSent(Boolean(await forgotPassword(email.trim())));
        } catch (err) {
            setError(err?.message || "Could not send the reset email. Please try again.");
        }
    };

    const back = (
        <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
    );

    if (sent) {
        return (
            <AuthShell title="Check your inbox" footer={back}>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900 animate-fade-in">
                    <MailCheck className="h-6 w-6 text-emerald-600" />
                    <p className="mt-3">
                        If an account exists for <strong>{email}</strong>, a reset link is on its way. It can take a few minutes to arrive and expires after one hour.
                    </p>
                    <p className="mt-2 text-emerald-800">Nothing yet? Check your spam folder.</p>
                </div>
                <button type="button" onClick={() => setSent(false)} className="btn-secondary mt-4 w-full">
                    Use a different email
                </button>
            </AuthShell>
        );
    }

    return (
        <AuthShell title="Reset your password" subtitle="Enter your email and we'll send you a link to choose a new password." footer={back}>
            <FormError>{error}</FormError>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Field
                    id="email"
                    label="Email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={isLoading}
                />
                <button type="submit" disabled={isLoading} className="btn-primary h-11 w-full">
                    {isLoading ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Sending…
                        </>
                    ) : (
                        "Send reset link"
                    )}
                </button>
            </form>
        </AuthShell>
    );
};

export default ForgotPasswordPage;
