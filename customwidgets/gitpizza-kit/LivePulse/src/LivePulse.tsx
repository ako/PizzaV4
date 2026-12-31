import { ReactElement, useEffect, useRef } from "react";
import { LivePulseContainerProps } from "../typings/LivePulseProps";

/** Runs an action on a fixed interval; quiet in a background tab, immediate when the tab returns. */
export function LivePulse(props: LivePulseContainerProps): ReactElement | null {
    const action = useRef(props.onPulse);
    action.current = props.onPulse;
    const active = props.active?.value ?? true;
    const { intervalMs, runOnLoad } = props;

    useEffect(() => {
        if (!active) {
            return;
        }
        const pulse = (): void => {
            const current = action.current;
            if (!document.hidden && current?.canExecute && !current.isExecuting) {
                current.execute();
            }
        };
        const timer = window.setInterval(pulse, Math.max(250, intervalMs));
        const first = runOnLoad ? window.setTimeout(pulse, 0) : undefined;
        document.addEventListener("visibilitychange", pulse);
        return () => {
            window.clearInterval(timer);
            window.clearTimeout(first);
            document.removeEventListener("visibilitychange", pulse);
        };
    }, [active, intervalMs, runOnLoad]);

    return null;
}
