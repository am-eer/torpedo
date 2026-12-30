import { useEffect, useRef } from "react";
import Button from "../../ui/Button";
import { SunMoon, Unplug, X } from "lucide-react";
import { leave } from "../../lib/network";

type OptionsModalProps = {
    open: boolean;
    onClose: () => void;
    ariaLabelledBy?: string;
};

export default function OptionsModal({
    open,
    onClose,
    ariaLabelledBy,
}: OptionsModalProps) {
    const ref = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={ref}
            aria-labelledby={ariaLabelledBy}
            onClose={onClose}
            onClick={(e) => {
                // Fallback backdrop click dismissal when not relying solely on closedby
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
            className="m-auto rounded-lg p-4 pb-5 w-1/6 h-fit open:flex flex-col justify-center items-center gap-4 backdrop:bg-black/50 backdrop:backdrop-blur-sm"
        >
            <button
                type="button"
                onClick={onClose}
                className="absolute top-2 right-2 p-1 rounded-full cursor-pointer hover:text-red-500 hover:bg-red-200"
                aria-label="Close modal"
            >
                <X className="h-4.5 w-4.5" onClick={onClose} />
            </button>
            <div className="text-2xl font-semibold">Options</div>
            <hr className="w-full" />
            <Button disabled={true} Icon={SunMoon} className="w-3/4 py-3">
                Toggle Theme
            </Button>
            <Button
                Icon={Unplug}
                className="w-3/4 py-3"
                // todo: make gameId and playerId available
                // onClick={() => leave(gameId, playerId)}
            >
                Leave Game
            </Button>
        </dialog>
    );
}
