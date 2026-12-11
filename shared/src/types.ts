import type { Request, Response, NextFunction } from "express";
import z from "zod";
import type { ShipsSchema } from "./schemas.ts";

export enum LogLevel {
    FINE,
    INFO,
    ERROR,
}

export type Result<T,E> = 
    | { ok: true, value: T }
    | { ok: false, error: E };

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
export type ShipId = typeof shipIdsArray[number];
export const shipIds = new Set<string>(shipIdsArray);

export type GridTile = {
    state: TileState,
    shipId?: ShipId,
}

export interface TileCoordinate {
    row: number,
    col: number,
}

export interface ShipCorners {
    shipStart: TileCoordinate | undefined,
    shipEnd: TileCoordinate | undefined,
}

export type ShipPlacement = {
    shipStart: TileCoordinate,
    shipEnd: TileCoordinate,
    fuelTile1?: TileCoordinate,
    fuelTile2?: TileCoordinate,
};

export const shipTypes = [
    "patrol-boat",
    "submarine",
    "warship",
    "aircraft-carrier",
] as const;
export type ShipType = typeof shipTypes[number];

export type ShipGroups = Record<ShipType,number>;

export type Ships = Record<ShipId,number>;

export type ShipTypeFromId = Record<ShipId,ShipType>;

interface ShipDetails {
    dimensions: [number, number],
    fuelCount: number,
    shipCount: number,
}
export type ShipSpecs = Record<ShipType,ShipDetails>;

export type APIResponse = | {
    ok: true,
    message: string,
    data?: never,
}
| {
    ok: true,
    data: object,
    message?: never,
}
| {
    ok: false,
    error: string,
};

export interface ZodClientError {
    ok: boolean,
    error: {
        path: string,
        message: string,
    }[]
}

export type SchemaValidator = (req: Request, res: Response, next: NextFunction) => Promise<void>;

export interface AttackResult {
    isLegitAttack: boolean,
    isGameOver: boolean,
}

export interface TokenRecord {
    lastWithdrawnAt: number,
    tokensLeftAfterWithdrawal: number,
}

export interface PlaceReqBodyBuilder {
    gameId: string,
    playerId: string,
    ships: Partial<z.infer<typeof ShipsSchema>>,
}