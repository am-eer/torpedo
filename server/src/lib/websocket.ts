import Game from "../Game.ts";
import type { GameIO } from "./types.ts";
import type {
    APIResponse,
    PlayerIdentity,
    Result,
} from "@torpedo/shared/types.ts";

class PlayerSocketMaps {
    static #instance: PlayerSocketMaps;

    static getInstance(): PlayerSocketMaps {
        if (!PlayerSocketMaps.#instance) {
            PlayerSocketMaps.#instance = new PlayerSocketMaps();
        }
        return PlayerSocketMaps.#instance;
    }

    #playerToSocket: Map<string, string>;
    #socketToPlayer: Map<string, string>;

    private constructor() {
        this.#playerToSocket = new Map<string, string>();
        this.#socketToPlayer = new Map<string, string>();
    }

    set(playerId: string, socketId: string): void {
        this.#playerToSocket.set(playerId, socketId);
        this.#socketToPlayer.set(socketId, playerId);
    }

    playerIdFrom(socketId: string): Result<string> {
        const playerId = this.#socketToPlayer.get(socketId);
        if (playerId === undefined)
            return {
                ok: false,
                error: new Error("playerId does not exist"),
            };

        return {
            ok: true,
            value: playerId,
        };
    }

    socketIdFrom(playerId: string): Result<string> {
        const socketId = this.#playerToSocket.get(playerId);
        if (socketId === undefined)
            return {
                ok: false,
                error: new Error("socketId does not exist"),
            };

        return {
            ok: true,
            value: socketId,
        };
    }

    delete(id: string): void {
        // socket.id is 20 chars long, playerId is 36 chars long, so a socketId cannot be deleted by mistake when id is a playerId, and vice-versa
        this.#playerToSocket.delete(id);
        this.#socketToPlayer.delete(id);
    }
}

export const playerSocketMaps = PlayerSocketMaps.getInstance();

export function registerWsHandlers(io: GameIO): void {
    io.on("connection", (socket) => {
        console.log("Websocket connection successful");

        socket.on(
            "game:join",
            async (
                data: { gameId: string; playerId: string },
                callback: (response: APIResponse<PlayerIdentity[]>) => void,
            ) => {
                if (
                    data === undefined ||
                    data === null ||
                    Array.isArray(data) ||
                    typeof data !== "object"
                ) {
                    callback?.({
                        ok: false,
                        error: "Invalid data sent",
                    });
                    return;
                }
                const { gameId, playerId } = data;

                if (gameId === undefined || playerId === undefined) {
                    callback?.({
                        ok: false,
                        error: "Missing gameId and/or playerId",
                    });
                    return;
                }

                const gameLookupResult = Game.getGameHavingId(gameId);
                if (!gameLookupResult.ok) {
                    callback?.({
                        ok: false,
                        error: "Invalid gameId",
                    });
                    return;
                }
                const game = gameLookupResult.value;

                const playerLookupResult = game.getPlayer(playerId);
                if (!playerLookupResult.ok) {
                    callback?.({
                        ok: false,
                        error: playerLookupResult.error.message,
                    });
                    return;
                }
                const player = playerLookupResult.value;

                await socket.join(gameId);
                playerSocketMaps.set(playerId, socket.id);

                socket
                    .to(gameId)
                    .emit("game:player-joined", {
                        id: playerId,
                        name: player.getName(),
                    });
                callback?.({
                    ok: true,
                    data: game.getPlayers().map((player) => {
                        return { id: player.getId(), name: player.getName() };
                    }),
                });
            },
        );

        socket.on("disconnect", () => {
            const playerIdResult = playerSocketMaps.playerIdFrom(socket.id);
            if (!playerIdResult.ok) return;

            const playerId = playerIdResult.value;
            playerSocketMaps.delete(playerId);
            playerSocketMaps.delete(socket.id);
        });
    });
}
