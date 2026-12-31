import { createElement, KeyboardEvent, MouseEvent, ReactElement, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ModalDialogContainerProps } from "../typings/ModalDialogProps";

const FOCUSABLE =
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function focusables(root: HTMLElement): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(e => e.getClientRects().length > 0);
}

/** Dialog that keeps the keyboard focus inside while open and gives it back when it closes. */
export function ModalDialog(props: ModalDialogContainerProps): ReactElement | null {
    return props.open.value ? <OpenDialog {...props} /> : null;
}

function OpenDialog(props: ModalDialogContainerProps): ReactElement {
    const ref = useRef<HTMLElement>(null);
    const { initialFocus } = props;

    useEffect(() => {
        const opener = document.activeElement as HTMLElement | null;
        const dialog = ref.current;
        const timer = window.setTimeout(() => {
            if (dialog && !dialog.contains(document.activeElement)) {
                const wanted = initialFocus ? dialog.querySelector<HTMLElement>(initialFocus) : null;
                (wanted ?? focusables(dialog)[0] ?? dialog).focus({ preventScroll: true });
            }
        }, 30);
        document.body.classList.add("dialog-open");
        return () => {
            window.clearTimeout(timer);
            if (!document.querySelector("[data-gp-dialog]")) {
                document.body.classList.remove("dialog-open");
            }
            if (opener?.isConnected) {
                opener.focus({ preventScroll: true });
            }
        };
    }, [initialFocus]);

    const dismiss = (): void => {
        if (props.dismissable.value && props.onDismiss?.canExecute) {
            props.onDismiss.execute();
        }
    };
    const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
        if (event.key === "Escape") {
            event.stopPropagation();
            dismiss();
        } else if (event.key === "Tab" && ref.current) {
            const items = focusables(ref.current);
            const first = items[0] ?? ref.current;
            const last = items[items.length - 1] ?? ref.current;
            const at = document.activeElement;
            if (event.shiftKey && (at === first || at === ref.current)) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && at === last) {
                event.preventDefault();
                first.focus();
            }
        }
    };
    const dialog = createElement(
        props.tag,
        {
            ref,
            id: props.dialogId || undefined,
            className: `${props.dialogClass} ${props.class}`.trim(),
            role: props.alert ? "alertdialog" : "dialog",
            "aria-modal": true,
            "aria-label": props.label?.value,
            tabIndex: -1,
            "data-gp-dialog": "",
            onKeyDown
        },
        props.content
    );
    const host = document.getElementById("root") ?? document.body;
    if (props.scrimClass) {
        return createPortal(
            <div className="gp-portal">
                <div className={props.scrimClass} onClick={dismiss} aria-hidden="true" />
                {dialog}
            </div>,
            host
        );
    }
    const onOverlay = (event: MouseEvent): void => {
        if (event.target === event.currentTarget) {
            dismiss();
        }
    };
    return createPortal(
        <div className={props.overlayClass} onClick={onOverlay}>
            {dialog}
        </div>,
        host
    );
}
