import { shipTypeFromId } from "./globals.ts";

export enum LogLevel {
    Fine,
    Info,
    Error,
}

export enum TileState {
    Water,
    Ship,
    Fuel,
    Hit,
    Miss,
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

export interface ClientError {
    success: boolean,
    message?: string,
}

export interface ZodClientError {
    success: boolean,
    error: {
        path: string,
        message: string,
    }[]
}