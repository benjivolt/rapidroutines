import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { getUserData } from "@/features/user-data";
import { useAuth } from "@/contexts/auth-context";

const LOCAL_KEY = "rr:plan";
const MAX_LOG = 400;

const readLocal = () => {
    try {
        const v = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
        return v && typeof v === "object" ? v : null;
    } catch {
        return null;
    }
};

/** The workout plan: saved to the account when signed in, otherwise to this browser. */
export function usePlan() {
    const { isAuthenticated } = useAuth();
    const [plan, setPlanState] = useState(null);
    const [loading, setLoading] = useState(true);
    const ref = useRef(plan);
    ref.current = plan;

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            if (!isAuthenticated) {
                setPlanState(readLocal());
                setLoading(false);
                return;
            }
            try {
                const data = await getUserData();
                if (!cancelled) setPlanState(data.workoutPlan && typeof data.workoutPlan === "object" ? data.workoutPlan : null);
            } catch {
                if (!cancelled) setPlanState(null);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isAuthenticated]);

    const save = useCallback(
        async (next) => {
            if (next?.log) next = { ...next, log: next.log.slice(-MAX_LOG) };
            setPlanState(next);
            if (!isAuthenticated) {
                try {
                    if (next) localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
                    else localStorage.removeItem(LOCAL_KEY);
                } catch {
                    /* storage full or blocked */
                }
                return true;
            }
            try {
                await axios.post("/api/user-data/save-data", { dataType: "workoutPlan", data: next || {} });
                return true;
            } catch {
                return false;
            }
        },
        [isAuthenticated],
    );

    const logSession = useCallback((entry) => (ref.current ? save({ ...ref.current, log: [...(ref.current.log || []), entry] }) : false), [save]);

    // An empty object on the server means "no plan" (the API refuses null bodies).
    const current = plan && plan.start ? plan : null;
    return { plan: current, loading, save, logSession };
}
