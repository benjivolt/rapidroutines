import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { getUserData } from "@/features/user-data";
import { useAuth } from "@/contexts/auth-context";

const LOCAL_KEY = "rr:mobility-scans";
const MAX_SCANS = 60;

const readLocal = () => {
    try {
        return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
    } catch {
        return [];
    }
};

/** Mobility scan history: saved to the account when signed in, otherwise to this browser. */
export function useMobilityScans() {
    const { isAuthenticated } = useAuth();
    const [scans, setScans] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            setLoading(true);
            if (!isAuthenticated) {
                setScans(readLocal());
                setLoading(false);
                return;
            }
            try {
                const data = await getUserData();
                if (!cancelled) setScans(Array.isArray(data.mobilityScans) ? data.mobilityScans : []);
            } catch {
                if (!cancelled) setScans([]);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isAuthenticated]);

    const addScan = useCallback(
        async (scan) => {
            const entry = { id: `${Date.now()}`, timestamp: new Date().toISOString(), ...scan };
            const next = [...scans, entry].slice(-MAX_SCANS);
            setScans(next);
            if (!isAuthenticated) {
                try {
                    localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
                } catch {
                    /* ignore */
                }
                return true;
            }
            try {
                await axios.post("/api/user-data/save-data", { dataType: "mobilityScans", data: next });
                return true;
            } catch {
                return false;
            }
        },
        [isAuthenticated, scans],
    );

    return { scans, addScan, loading };
}
