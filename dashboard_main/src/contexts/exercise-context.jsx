import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import axios from "axios";
import { MAX_LOG_ENTRIES } from "@/features/workouts/log";
import { getUserData } from "@/features/user-data";
import { useAuth } from "./auth-context";

const ExerciseContext = createContext({});
const LOCAL_KEY = "rr:exercise-log";

const readLocal = () => {
    try {
        const v = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
};

/**
 * The training log every camera tool writes to. Saved to the account when signed in; otherwise
 * kept in this browser so the dashboard and the coach's comparisons work without an account.
 */
export const ExerciseProvider = ({ children }) => {
    const [exercises, setExercises] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const { isAuthenticated } = useAuth();
    const listRef = useRef(exercises);
    listRef.current = exercises;

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setIsLoading(true);
            if (!isAuthenticated) {
                setExercises(readLocal());
                setIsLoading(false);
                return;
            }
            try {
                const data = await getUserData();
                if (!cancelled) setExercises(Array.isArray(data.exerciseLog) ? data.exerciseLog : []);
            } catch {
                if (!cancelled) setExercises([]);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isAuthenticated]);

    const persist = useCallback(
        async (next) => {
            listRef.current = next;
            setExercises(next);
            if (!isAuthenticated) {
                try {
                    localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
                    return true;
                } catch {
                    return false;
                }
            }
            try {
                await axios.post("/api/user-data/save-data", { dataType: "exerciseLog", data: next });
                return true;
            } catch {
                return false;
            }
        },
        [isAuthenticated],
    );

    const addExercise = useCallback(
        (entry) =>
            persist(
                [
                    ...listRef.current,
                    { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, timestamp: new Date().toISOString(), ...entry },
                ].slice(-MAX_LOG_ENTRIES),
            ),
        [persist],
    );

    const deleteAllExercises = useCallback(() => persist([]), [persist]);

    const value = useMemo(
        () => ({ exercises, addExercise, deleteAllExercises, isLoading, local: !isAuthenticated }),
        [exercises, addExercise, deleteAllExercises, isLoading, isAuthenticated],
    );
    return <ExerciseContext.Provider value={value}>{children}</ExerciseContext.Provider>;
};

ExerciseProvider.propTypes = { children: PropTypes.node.isRequired };

export const useExercises = () => useContext(ExerciseContext);
