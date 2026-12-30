import { useSyncExternalStore } from "react";
import { subscribe, getSnapshot, dismissToast } from "../lib/toast";

export default function Toaster() {
    const toasts = useSyncExternalStore(subscribe, getSnapshot);

    return (
        <div
            className="fixed top-5 right-5 z-50 flex w-80 max-w-[calc(100vw-2.5rem)] flex-col gap-3"
            aria-live="polite"
            aria-atomic="false"
        >
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    role="status"
                    className={`
            flex items-center justify-between gap-3
            rounded-lg bg-neutral-950 px-4 py-3
            text-sm text-white shadow-lg
            transition-[opacity,translate]
            duration-200 ease-out
            starting:opacity-0
            starting:-translate-y-3
            motion-reduce:transition-none
            ${
                toast.exiting
                    ? "opacity-0 -translate-y-3 pointer-events-none"
                    : "opacity-100 translate-y-0"
            }
          `}
                >
                    <span>{toast.message}</span>

                    <button
                        onClick={() => dismissToast(toast.id)}
                        className="shrink-0 text-neutral-400 hover:text-white"
                        aria-label="Dismiss notification"
                    >
                        ✕
                    </button>
                </div>
            ))}
        </div>
    );
}
