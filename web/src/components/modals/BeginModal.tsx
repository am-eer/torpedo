import { useEffect, useRef, useState } from "react";
import { hostGame, joinGame } from "../../lib/websocket";
import { showToast } from "../../lib/toast";
import { ArrowRight, Check, Copy, Plus, Rss, X } from "lucide-react";
import { useBoardContext } from "../../context/BoardContext";
import Button from "../../ui/Button";

type ModalStates = "choose" | "join" | "gameId";

interface BeginModalProps {
    onClose: () => void;
}

export default function BeginModal({ onClose }: BeginModalProps) {
    const [modalState, setModalState] = useState<ModalStates>("choose");
    const [copied, setCopied] = useState<boolean>(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const { gameId, setGameId, setPlayerId } = useBoardContext()!;

    useEffect(() => {
        if (modalState === "join" && inputRef.current) {
            inputRef.current.focus();
        }
    }, [modalState]);

    async function handleHost(): Promise<void> {
        const hostResult = await hostGame();
        if (!hostResult.ok) {
            showToast(hostResult.error.message);
            return;
        }
        const { gameId: receivedGameId, playerId: receivedPlayerId } =
            hostResult.value;

        setGameId(receivedGameId);
        setPlayerId(receivedPlayerId);
        setModalState("gameId");
    }

    async function handleJoin(): Promise<void> {
        const enteredGameId = inputRef.current?.value.trim();
        if (!enteredGameId) return;
        const joinResult = await joinGame(enteredGameId);
        if (!joinResult.ok) {
            showToast(joinResult.error.message);
            return;
        }
        const { gameId: receivedGameId, playerId: receivedPlayerId } =
            joinResult.value;
        setGameId(receivedGameId);
        setPlayerId(receivedPlayerId);
        onClose();
    }

    async function handleCopy(): Promise<void> {
        try {
            await navigator.clipboard.writeText(gameId!);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch (err) {
            console.error("Failed to copy gameId:", err);
        }
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>): void {
        if (e.key === "Enter" && modalState === "join") {
            handleJoin();
        }
    }

    switch (modalState) {
        case "choose": {
            return (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="bg-white relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl border">
                        <div className="text-xl text-center mb-6">
                            Welcome to{" "}
                            <span className="text-blue-500 font-bold">
                                Torpedo
                            </span>
                            , a battleship-like game
                        </div>
                        <div className="flex items-center justify-center gap-6">
                            <Button
                                Icon={Rss}
                                onClick={handleHost}
                                className="w-1/3 py-4"
                            >
                                Host
                            </Button>
                            <Button
                                Icon={Plus}
                                onClick={() => setModalState("join")}
                                className="w-1/3 py-4"
                            >
                                Join
                            </Button>
                        </div>
                    </div>
                </div>
            );
        }
        case "gameId": {
            return (
                <div
                    className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="flex flex-col gap-5 bg-white relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl border">
                        <div className="flex justify-between items-center">
                            <h2 className="text-lg leading-none">
                                Share this code with your friend to let them
                                join you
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
                            <div className="w-full rounded-xl border flex items-center justify-between">
                                <span className="text-xs font-mono text-foreground p-3 select-all break-all text-left">
                                    {gameId}
                                </span>
                                <span
                                    className="text-xs font-medium p-3 cursor-pointer flex items-center gap-1 shrink-0 ml-2"
                                    onClick={handleCopy}
                                    title="Click to copy gameId"
                                >
                                    {copied ? (
                                        <>
                                            <Check className="h-3.5 w-3.5 text-green-500" />
                                            <span className="text-green-500">
                                                Copied!
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3.5 w-3.5 group-hover:scale-110 transition-transform" />
                                            <span>Copy</span>
                                        </>
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }
        case "join": {
            return (
                <div
                    className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="flex flex-col gap-5 bg-white relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl border">
                        <div className="flex justify-start items-center">
                            <h2 className="text-lg leading-none">
                                Enter the code your friend gave you
                            </h2>
                        </div>
                        <div className="flex items-center justify-around">
                            <div className="w-full rounded-xl border flex items-center justify-between">
                                <input
                                    ref={inputRef}
                                    type="text"
                                    placeholder="Enter code here..."
                                    onKeyDown={handleKeyDown}
                                    className="text-xs font-mono text-foreground p-3 w-full break-all text-left focus:outline-none"
                                />
                                <button
                                    onClick={handleJoin}
                                    className="text-xs font-medium p-3 cursor-pointer flex items-center gap-1 shrink-0 ml-2"
                                    aria-label="Join"
                                >
                                    <ArrowRight className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }
    }
}
