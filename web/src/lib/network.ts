import type { AttackResDTO } from "@torpedo/shared/dto.ts";
import { API_BASE } from "./globals.ts";
import {
    type APIResponse,
    type Result,
    type TileCoordinate,
} from "@torpedo/shared/types.ts";

type HttpMethod = "GET" | "POST";

export async function apiRequest<T>(
    path: string,
    method: HttpMethod = "GET",
    body?: any,
): Promise<Result<APIResponse<T>>> {
    const url = `${API_BASE}/${path}`;
    const options = {
        method,
        body:
            method === "POST" && body !== undefined
                ? JSON.stringify(body)
                : undefined,
        headers: {
            "Content-type": "application/json; charset=UTF-8",
        },
    };

    try {
        const res = await fetch(url, options);
        const resBody = await res.json();

        if (!res.ok) {
            return {
                ok: false,
                error: resBody.error,
            };
        } else {
            return {
                ok: true,
                value: resBody as APIResponse<T>,
            };
        }
    } catch (err) {
        if (err instanceof Error) {
            console.error("apiRequest failed, reason: ", err);
            return {
                ok: false,
                error: err,
            };
        } else {
            // Handle non-Error throws (e.g., strings or objects)
            console.error("apiRequest failed, reason: ", err);
            return {
                ok: false,
                error: new Error("Unexpected error"),
            };
        }
    }
}

export async function attack(
    gameId: string,
    playerId: string,
    attackTile: TileCoordinate,
) {
    const attackResult = await apiRequest<AttackResDTO>("attack", "POST", {
        gameId,
        playerId,
        attackTile,
    });
    if (!attackResult.ok) {
        return {
            ok: false,
            error: attackResult.error,
        };
    }
    const attackApiRes = attackResult.value;
    if (!attackApiRes.ok) {
        return {
            ok: false,
            error: new Error(attackApiRes.error),
        };
    }
    const { enemyMaskedBoard, hasEnemyLost } = attackApiRes.data!;

    return {
        ok: true,
        value: {
            enemyMaskedBoard,
            hasEnemyLost,
        },
    };
}

export async function leave(gameId: string, playerId: string) {
    apiRequest<never>("leave", "POST", {
        gameId,
        playerId,
    });
    window.location.reload();
}
