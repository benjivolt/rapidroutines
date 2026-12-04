// Mirrors PASSWORD_RE in backend/lib/validate.js. Keep the two in step.
export const PASSWORD_RULES = [
    { id: "length", label: "8+ characters", test: (pw) => pw.length >= 8 && pw.length <= 128 },
    { id: "lower", label: "Lowercase letter", test: (pw) => /[a-z]/.test(pw) },
    { id: "upper", label: "Uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
    { id: "number", label: "Number", test: (pw) => /\d/.test(pw) },
    { id: "symbol", label: "Symbol", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export const checkPassword = (pw = "") => PASSWORD_RULES.map((r) => ({ ...r, ok: r.test(pw) }));
export const isValidPassword = (pw = "") => PASSWORD_RULES.every((r) => r.test(pw));
