import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import axios from "axios";
import { getUserData } from "@/features/user-data";
import { useAuth } from "./auth-context";

const LOCAL_KEY = "rr:rapidtree";
const RapidTreeContext = createContext(undefined);

const readLocal = () => {
    try {
        const v = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}");
        return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch {
        return {};
    }
};

/** RapidTree progress: saved to the account when signed in, otherwise to this browser. */
export const RapidTreeProvider = ({ children }) => {
    const [treeProgress, setTreeProgress] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const { isAuthenticated } = useAuth();

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setIsLoading(true);
            if (!isAuthenticated) {
                setTreeProgress(readLocal());
                setIsLoading(false);
                return;
            }
            try {
                const data = await getUserData();
                if (!cancelled) setTreeProgress(data.rapidTreeProgress || {});
            } catch {
                if (!cancelled) setTreeProgress({});
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isAuthenticated]);

    const updateTreeProgress = useCallback(
        async (next) => {
            setTreeProgress(next);
            if (!isAuthenticated) {
                try {
                    localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
                } catch {
                    /* storage full or blocked */
                }
                return true;
            }
            try {
                await axios.post("/api/user-data/save-data", { dataType: "rapidTreeProgress", data: next });
                return true;
            } catch {
                return false;
            }
        },
        [isAuthenticated],
    );

    const resetTreeProgress = useCallback(() => updateTreeProgress({}), [updateTreeProgress]);

    const value = useMemo(() => ({ treeProgress, updateTreeProgress, resetTreeProgress, isLoading }), [treeProgress, updateTreeProgress, resetTreeProgress, isLoading]);
    return <RapidTreeContext.Provider value={value}>{children}</RapidTreeContext.Provider>;
};

RapidTreeProvider.propTypes = { children: PropTypes.node.isRequired };

export const useRapidTree = () => {
    const ctx = useContext(RapidTreeContext);
    if (ctx === undefined) throw new Error("useRapidTree must be used within a RapidTreeProvider");
    return ctx;
};

export default RapidTreeContext;
