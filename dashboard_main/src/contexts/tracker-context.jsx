import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import axios from "axios";
import { getUserData } from "@/features/user-data";
import { useAuth } from "./auth-context";

const LOCAL_KEY = "rr:tracker-log";
export const MAX_TRACKER_ENTRIES = 1500;

const readLocal = () => {
    try {
        const v = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
};

const TrackerContext = createContext(null);

/**
 * Manual workout log ("trackerExercises"). Entries keep the original shape
 * { id, exercise, sets, reps, time, weight, weightUnit, date, timestamp } plus optional notes/rpe.
 * Saved to the account when signed in, otherwise to this browser.
 */
export function TrackerProvider({ children }) {
    const { isAuthenticated } = useAuth();
    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(true);
    const ref = useRef(entries);
    ref.current = entries;

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            if (!isAuthenticated) {
                setEntries(readLocal());
                setLoading(false);
                return;
            }
            try {
                const data = await getUserData();
                if (!cancelled) setEntries(Array.isArray(data.trackerExercises) ? data.trackerExercises : []);
            } catch {
                if (!cancelled) setEntries([]);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isAuthenticated]);

    const persist = useCallback(
        async (next) => {
            setEntries(next);
            if (!isAuthenticated) {
                try {
                    localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
                } catch {
                    /* storage full or blocked */
                }
                return true;
            }
            try {
                await axios.post("/api/user-data/save-data", { dataType: "trackerExercises", data: next });
                return true;
            } catch {
                return false;
            }
        },
        [isAuthenticated],
    );

    const addEntries = useCallback(
        (items) => {
            const stamp = Date.now();
            const made = items.map((it, i) => ({ id: `${stamp}-${i}`, timestamp: new Date().toISOString(), ...it }));
            return persist([...ref.current, ...made].slice(-MAX_TRACKER_ENTRIES));
        },
        [persist],
    );
    const removeEntries = useCallback((ids) => persist(ref.current.filter((e) => !ids.includes(e.id))), [persist]);

    const value = useMemo(() => ({ entries, loading, addEntries, removeEntries }), [entries, loading, addEntries, removeEntries]);
    return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>;
}

TrackerProvider.propTypes = { children: PropTypes.node.isRequired };

export function useTracker() {
    const ctx = useContext(TrackerContext);
    if (!ctx) throw new Error("useTracker must be used inside TrackerProvider");
    return ctx;
}
