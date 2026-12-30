import type { Request, Response, NextFunction } from "express";

export enum LogLevel {
    FINE,
    INFO,
    ERROR,
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: Error };

export enum TileState {
    WATER,
    SHIP,
    FUEL,
    HIT,
    MISS,
}

const shipIdsArray = [
    "patrol-boat-0",
    "patrol-boat-1",
    "patrol-boat-2",
    "patrol-boat-3",
    "submarine-0",
    "submarine-1",
    "submarine-2",
    "warship-0",
    "warship-1",
    "aircraft-carrier-0",
] as const;
export type ShipId = (typeof shipIdsArray)[number];
export const shipIds = new Set<string>(shipIdsArray);

export type GridTile = {
    state: TileState;
    shipId?: ShipId;
};

export interface TileCoordinate {
    row: number;
    col: number;
}

export const shipTypes = [
    "patrol-boat",
    "submarine",
    "warship",
    "aircraft-carrier",
] as const;
export type ShipType = (typeof shipTypes)[number];

export type ShipTypeFromId = Record<ShipId, ShipType>;

interface ShipDetails {
    dimensions: [number, number];
    fuelCount: number;
    shipCount: number;
}
export type ShipSpecs = Record<ShipType, ShipDetails>;

export type APIResponse<T> =
    | {
          ok: true;
          message: string;
          data?: never;
      }
    | {
          ok: true;
          data: T;
          message?: never;
      }
    | {
          ok: false;
          error: string;
      };

export interface ZodClientError {
    ok: boolean;
    error: {
        path: string;
        message: string;
    }[];
}

export type SchemaValidator = (
    req: Request,
    res: Response,
    next: NextFunction,
) => Promise<void>;

export interface TokenRecord {
    lastWithdrawnAt: number;
    tokensLeftAfterWithdrawal: number;
}

export interface ShipInstance {
    id: ShipId;
    // current orientation dimensions as [rows, cols]
    dimensions: [number, number];
    // local fuel tile coordinates (0-indexed within ship bounds), ordered oldest to newest
    fuelTiles: TileCoordinate[];
    // top-left coordinate on the Board grid, or null if still in Shipyard
    boardPosition: TileCoordinate | null;
}

export interface ClientToServerEvents {
    "game:join": (
        data: { gameId: string; playerId: string },
        callback: (response: APIResponse<PlayerIdentity[]>) => void,
    ) => void;

    "game:leave": (data: { gameId: string; playerId: string }) => void;
}

export interface ServerToClientEvents {
    "game:attacked": (board: GridTile[][], isGameOver: boolean) => void;
    "game:player-joined": (player: PlayerIdentity) => void;
    "game:player-left": (player: PlayerIdentity) => void;
    "game:error": (message: string) => void;
}

export interface InterServerEvents {}

export interface SocketData {}

export interface PlayerIdentity {
    id: string;
    name: string;
}
