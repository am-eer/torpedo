import z from "zod";
import { ROW_COUNT, COL_COUNT } from "./globals.js";

const TileCoordinateSchema = z
    .object({
        row: z
            .int()
            .min(0)
            .max(ROW_COUNT - 1),
        col: z
            .int()
            .min(0)
            .max(COL_COUNT - 1),
    })
    .strict();

const SimpleShipSchema = z
    .object({
        id: z.string().min(9).max(18),
        dimensions: z.tuple([z.int().min(1).max(3), z.int().min(1).max(3)]),
        fuelTiles: z.array(TileCoordinateSchema).min(0).max(0),
        boardPosition: TileCoordinateSchema,
    })
    .strict();

const ComplexShipSchema = z
    .object({
        id: z.string().min(9).max(18),
        dimensions: z.tuple([z.int().min(1).max(5), z.int().min(1).max(5)]),
        fuelTiles: z.array(TileCoordinateSchema).min(1).max(2),
        boardPosition: TileCoordinateSchema,
    })
    .strict();

export const ShipsSchema = z
    .object({
        "patrol-boat-0": SimpleShipSchema,
        "patrol-boat-1": SimpleShipSchema,
        "patrol-boat-2": SimpleShipSchema,
        "patrol-boat-3": SimpleShipSchema,
        "submarine-0": SimpleShipSchema,
        "submarine-1": SimpleShipSchema,
        "submarine-2": SimpleShipSchema,
        "warship-0": ComplexShipSchema,
        "warship-1": ComplexShipSchema,
        "aircraft-carrier-0": ComplexShipSchema,
    })
    .strict();

export const PlaceReqBodySchema = z
    .object({
        gameId: z.string().length(36),
        playerId: z.string().length(36),
        ships: ShipsSchema,
    })
    .strict();

export const JoinReqBodySchema = z
    .object({
        gameId: z.string().length(36),
    })
    .strict();

export const AttackReqBodySchema = z
    .object({
        gameId: z.string().length(36),
        playerId: z.string().length(36),
        attackTile: TileCoordinateSchema,
    })
    .strict();
