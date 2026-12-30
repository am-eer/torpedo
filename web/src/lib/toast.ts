interface Toast {
    id: number;
    message: string;
    exiting: boolean;
}

type Listener = () => void;

let toasts: Toast[] = [];
let nextId = 0;

const listeners = new Set<Listener>();

const timers = new Map<number, ReturnType<typeof setTimeout>>();
const exitTimers = new Map<number, ReturnType<typeof setTimeout>>();

const EXIT_DURATION = 200;

function emitChange() {
    listeners.forEach((listener) => listener());
}

export function subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function getSnapshot() {
    return toasts;
}

export function showToast(message: string, duration = 3000) {
    const id = ++nextId;

    toasts = [...toasts, { id, message, exiting: false }];
    emitChange();

    timers.set(
        id,
        setTimeout(() => dismissToast(id), duration),
    );

    return id;
}

export function dismissToast(id: number) {
    const toast = toasts.find((t) => t.id === id);

    if (!toast || toast.exiting) return;

    const timer = timers.get(id);

    if (timer) clearTimeout(timer);
    timers.delete(id);

    toasts = toasts.map((t) => (t.id === id ? { ...t, exiting: true } : t));

    emitChange();

    exitTimers.set(
        id,
        setTimeout(() => {
            toasts = toasts.filter((t) => t.id !== id);
            exitTimers.delete(id);
            emitChange();
        }, EXIT_DURATION),
    );
}
