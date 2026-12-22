import Game from "../Game.ts";
import type { GameIO } from "./types.ts";
import type { APIResponse, PlayerIdentity } from "@torpedo/shared/types.ts";

export function registerHandlers(io: GameIO): void {
    io.on("connection", (socket) => {
        console.log("Websocket connection successful");

        socket.on("game:join", async (
                data: { gameId: string, playerId: string, },
                callback: (response: APIResponse<PlayerIdentity[]>) => void
            ) => {
            if(data === undefined || data === null || Array.isArray(data) || typeof data !== "object") {
                callback?.({
                    ok: false,
                    error: "Invalid data sent",
                });
                return;
            }
            const { gameId, playerId } = data;

            if(gameId === undefined || playerId === undefined) {
                callback?.({
                    ok: false,
                    error: "Missing gameId and/or playerId",
                });
                return;
            }
            
            const gameLookupResult = Game.getGameHavingId(gameId);
            if(!gameLookupResult.ok) {
                callback?.({
                    ok: false,
                    error: "Invalid gameId",
                });
                return;
            }
            const game = gameLookupResult.value;

            const playerLookupResult = game.getPlayer(playerId);
            if(!playerLookupResult.ok) {
                callback?.({
                    ok: false,
                    error: playerLookupResult.error.message,
                });
                return;
            }
            const player = playerLookupResult.value;

            await socket.join(gameId);
            socket.to(gameId).emit("game:player-joined", { id: playerId, name: player.getName() });
            callback?.({
                ok: true,
                data: game.getPlayers().map(player => {
                    return { id: player.getId(), name: player.getName() };
                }),
            });
        });

        socket.on("disconnect", () => {});
    });
}