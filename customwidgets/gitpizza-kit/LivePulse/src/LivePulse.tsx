import { ReactElement, useEffect, useRef } from "react";
import { LivePulseContainerProps } from "../typings/LivePulseProps";

/** Runs an action on a fixed interval; quiet in a background tab, immediate when the tab returns. */
export function LivePulse(props: LivePulseContainerProps): ReactElement | null {
    const action = useRef(props.onPulse);
    action.current = props.onPulse;
    const active = props.active?.value ?? true;
    const { intervalMs, runOnLoad } = props;
    const firstRun = useRef(runOnLoad);
    const canStart = active && (props.onPulse?.canExecute ?? false);

    // The action cannot run before its arguments are loaded, so the first run waits for that.
    useEffect(() => {
        if (firstRun.current && canStart) {
            firstRun.current = false;
            action.current?.execute();
        }
    }, [canStart]);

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
        document.addEventListener("visibilitychange", pulse);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", pulse);
        };
    }, [active, intervalMs]);

    return null;
}
