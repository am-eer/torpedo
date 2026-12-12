import type { GridTile } from "./types.ts";

export interface HostResDTO {
    gameId: string,
    playerId: string,
}

export interface JoinResDTO {
    gameId: string,
    playerId: string,
}

export interface PlaceResDTO {
    board: GridTile[][],
}

export interface AttackResDTO {
    enemyMaskedBoard: GridTile[][],
    hasEnemyLost: boolean,
    board: GridTile[][],
}
