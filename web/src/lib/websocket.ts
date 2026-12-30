import { io, type Socket } from "socket.io-client";
import type {
    APIResponse,
    ClientToServerEvents,
    PlayerIdentity,
    Result,
    ServerToClientEvents,
} from "@torpedo/shared/types.ts";
import { apiRequest } from "./network";
import { type HostResDTO, type JoinResDTO } from "@torpedo/shared/dto.ts";
import type { Ids } from "./types";

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io({
    autoConnect: false,
    // todo: uncomment below line, connect ws with credentials after implementing authentication
    // withCredentials: true,
});

export function registerWsHandlers(): void {
    socket.on("connect", async () => {
        console.log("Websocket connection successful");
    });
}

export function wsCleanup(): void {
    socket.off("connect");
    socket.disconnect();
}

export async function hostGame(): Promise<Result<Ids>> {
    const hostResult = await apiRequest<HostResDTO>("host", "POST");
    if (!hostResult.ok) {
        return {
            ok: false,
            error: hostResult.error,
        };
    }
    const hostApiRes = hostResult.value;
    if (!hostApiRes.ok) {
        return {
            ok: false,
            error: new Error(hostApiRes.error),
        };
    }
    const { gameId, playerId } = hostApiRes.data!;

    socket.emit(
        "game:join",
        { gameId, playerId },
        (res: APIResponse<PlayerIdentity[]>) => {
            console.log(
                "Successfully joined game using game:join event emit, received data from websocket connection:",
                res,
            );
        },
    );

    return {
        ok: true,
        value: {
            gameId,
            playerId,
        },
    };
}

export async function joinGame(gameId: string): Promise<Result<Ids>> {
    const joinResult = await apiRequest<JoinResDTO>("join", "POST", { gameId });
    if (!joinResult.ok) {
        return {
            ok: false,
            error: joinResult.error,
        };
    }
    const joinApiRes = joinResult.value;
    if (!joinApiRes.ok) {
        return {
            ok: false,
            error: new Error(joinApiRes.error),
        };
    }
    const { playerId } = joinApiRes.data!;

    socket.emit(
        "game:join",
        { gameId, playerId },
        (res: APIResponse<PlayerIdentity[]>) => {
            console.log(
                "Successfully joined game using game:join event emit, received data from websocket connection:",
                res,
            );
        },
    );

    return {
        ok: true,
        value: {
            gameId,
            playerId,
        },
    };
}
