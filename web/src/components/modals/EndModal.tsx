import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { leave } from "../../lib/network";
import { useBoardContext } from "../../context/BoardContext";

type ModalStates = "choose" | "wait" | "rematch" | "failed";

interface EndModalProps {
    onClose: () => void;
}

export default function EndModal({ onClose }: EndModalProps) {
    const [modalState, setModalState] = useState<ModalStates>("choose");
    const { gameId, playerId } = useBoardContext()!;

    useEffect(() => {
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    function handleKeyDown(e: KeyboardEvent): void {
        if (e.key === "Escape" && modalState === "choose") {
            onClose();
        }
    }

    function handlePlayAgain(): void {
        setModalState("wait");
    }

    switch (modalState) {
        case "choose": {
            return (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="bg-white flex flex-col gap-3 relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl border">
                        <div className="flex justify-between items-center">
                            <h2 className="flex justify-around text-2xl">
                                Do you wish to continue?
                            </h2>
                            <button
                                type="button"
                                onClick={onClose}
                                className="p-1.5 rounded-full cursor-pointer"
                                aria-label="Close modal"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="flex items-center justify-around">
                            <button
                                onClick={onClose}
                                type="button"
                                className="grid place-items-center pt-3 pb-4 px-10 text-2xl rounded-xl hover:text-white hover:bg-gray-700 cursor-pointer"
                                aria-label="No button"
                            >
                                No
                            </button>
                            <button
                                onClick={handlePlayAgain}
                                type="button"
                                className="grid place-items-center pt-3 pb-4 px-10 text-2xl rounded-xl hover:text-white hover:bg-gray-700 cursor-pointer"
                                aria-label="Yes button"
                            >
                                Yes
                            </button>
                        </div>
                    </div>
                </div>
            );
        }
        case "wait": {
            return (
                <div
                    className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="flex flex-col gap-5 bg-white relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl border">
                        <h2 className="text-lg leading-none">
                            Waiting for other player
                        </h2>
                        <div className="flex items-center justify-around">
                            <div className="w-full rounded-xl border flex items-center justify-between">
                                <span className="text-xs font-mono text-foreground p-3 select-all break-all text-left">
                                    Placeholder text
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }
        case "rematch": {
            return (
                <div
                    className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="flex flex-col gap-5 bg-white relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl border">
                        <h2 className="text-lg leading-none">
                            Opponent has agreed to play again
                        </h2>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-full cursor-pointer"
                            aria-label="Close modal"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        <div className="flex items-center justify-around">
                            <div className="w-full rounded-xl border flex items-center justify-between">
                                <span className="text-xs font-mono text-foreground p-3 select-all break-all text-left">
                                    Window will close automatically in 5 seconds
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }
        case "failed": {
            return (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="bg-white flex flex-col gap-3 relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl border">
                        <div className="flex justify-between items-center">
                            <h2 className="flex justify-around text-2xl">
                                Opponent failed to respond. Leave the game?
                            </h2>
                            <button
                                type="button"
                                onClick={onClose}
                                className="p-1.5 rounded-full cursor-pointer"
                                aria-label="Close modal"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="flex items-center justify-around">
                            <button
                                onClick={onClose}
                                type="button"
                                className="grid place-items-center pt-3 pb-4 px-10 text-2xl rounded-xl hover:text-white hover:bg-gray-700 cursor-pointer"
                                aria-label="No button"
                            >
                                No
                            </button>
                            <button
                                onClick={() => leave(gameId!, playerId!)}
                                type="button"
                                className="grid place-items-center pt-3 pb-4 px-10 text-2xl rounded-xl hover:text-white hover:bg-gray-700 cursor-pointer"
                                aria-label="Yes button"
                            >
                                Yes
                            </button>
                        </div>
                    </div>
                </div>
            );
        }
    }
}
