import { useState } from "react";
import { apiRequest } from "../lib/network";
import type { HostResDTO } from "@torpedo/shared/dto.ts";
import type { APIResponse, Result } from "@torpedo/shared/types.ts";
import { hostGame } from "../lib/websocket";
import { showToast } from "../lib/toast";
import { Check, Copy, X } from "lucide-react";

interface BeginModalProps {
    onClose: () => void
}

export default function BeginModal({ onClose }: BeginModalProps) {
    const [modalState, setModalState] = useState<string>("choose");
    const [gameId, setGameId] = useState<string | null>(null);
    const [copied, setCopied] = useState<boolean>(false);

    const handleHost = async () => {
        const hostResult = await hostGame();
        if(!hostResult.ok) {
            showToast(hostResult.error.message);
            return;
        }
        const { gameId, playerId } = hostResult.value;

        // todo: move Shipyard's gameId & playerId props into PlacementContext, update context here with new gameId & playerId values so that they can be propagated into Shipyard
        setGameId(gameId);
        setModalState("gameId");
    }

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(gameId!);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch (err) {
            console.error("Failed to copy gameId:", err);
        }
    };

    switch(modalState) {
        case "choose": {
            return (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="bg-white relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl border">
                        <div className="flex items-center justify-around">
                            <button
                                onClick={handleHost}
                                type="button"
                                className="grid place-items-center pt-3 pb-4 px-10 text-2xl rounded-xl text-stroke hover:text-white hover:bg-gray-700 transition-colors cursor-pointer"
                                aria-label="Host button"
                            >
                                Host
                            </button>
                            <button
                                // onClick={handleJoin}
                                type="button"
                                className="grid place-items-center pt-3 pb-4 px-10 text-2xl rounded-xl text-stroke hover:text-white hover:bg-gray-700 transition-colors cursor-pointer"
                                aria-label="Join button"
                            >
                                Join
                            </button>
                        </div>
                    </div>
                </div>
            )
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
                            <h2 className="text-lg leading-none">Share this code with your friend to let them join you</h2>
                            <button
                                type="button"
                                onClick={onClose}
                                className="p-1.5 rounded-full text-text-secondary hover:text-accent hover:bg-background-secondary transition-colors cursor-pointer"
                                aria-label="Close modal"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div className="flex items-center justify-around">
                            <div
                                className="w-full rounded-xl bg-background-secondary/60 hover:bg-background-secondary border border-accent-subtle/60 flex items-center justify-between group transition-colors"
                            >
                                <span className="text-xs font-mono text-foreground p-3 select-all break-all text-left">
                                    {gameId}
                                </span>
                                <span
                                    className="text-xs text-accent font-medium p-3 cursor-pointer flex items-center gap-1 shrink-0 ml-2"
                                    onClick={handleCopy}
                                    title="Click to copy gameId"
                                >
                                    {copied ? (
                                        <>
                                        <Check className="h-3.5 w-3.5 text-green-500" />
                                        <span className="text-green-500">Copied!</span>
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
            )
        }
        case "join": {
            return (
                <></>
            )
        }
    }
}
