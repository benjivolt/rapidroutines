import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * A number that counts up to its value the first time it renders, then follows changes
 * directly. Used once per screen, on the figures that open it.
 */
export function CountUp({ value, format = (v) => v.toLocaleString(), duration = 900, delay = 0 }) {
    const [shown, setShown] = useState(() => (reduced() ? value : 0));
    const done = useRef(reduced());

    useEffect(() => {
        if (done.current || typeof value !== "number") {
            setShown(value);
            return undefined;
        }
        let raf = 0;
        const start = performance.now() + delay;
        const tick = (now) => {
            const p = Math.min(1, Math.max(0, (now - start) / duration));
            const eased = 1 - (1 - p) ** 4;
            setShown(Math.round(value * eased));
            if (p < 1) raf = requestAnimationFrame(tick);
            else done.current = true;
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [value, duration, delay]);

    return typeof shown === "number" ? format(shown) : shown;
}

CountUp.propTypes = { value: PropTypes.number, format: PropTypes.func, duration: PropTypes.number, delay: PropTypes.number };
