import z from "zod";
import { ROW_COUNT, COL_COUNT } from "./globals.js";

const TileCoordinateSchema = z.object({
    row: z.int().min(0).max(ROW_COUNT-1),
    col: z.int().min(0).max(COL_COUNT-1),
}).strict();

const PatrolBoatSchema = z.object({
    shipStart: TileCoordinateSchema,
    shipEnd: TileCoordinateSchema,
}).strict();

const SubmarineSchema = z.object({
    shipStart: TileCoordinateSchema,
    shipEnd: TileCoordinateSchema,
}).strict();

const WarshipSchema = z.object({
    shipStart: TileCoordinateSchema,
    shipEnd: TileCoordinateSchema,
    fuelTile1: TileCoordinateSchema,
}).strict();

const AircraftCarrierSchema = z.object({
    shipStart: TileCoordinateSchema,
    shipEnd: TileCoordinateSchema,
    fuelTile1: TileCoordinateSchema,
    fuelTile2: TileCoordinateSchema,
}).strict();

export const ShipsSchema = z.object({
    "patrol-boat-0": PatrolBoatSchema,
    "patrol-boat-1": PatrolBoatSchema,
    "patrol-boat-2": PatrolBoatSchema,
    "patrol-boat-3": PatrolBoatSchema,
    // -------------------------------
    "submarine-0": SubmarineSchema,
    "submarine-1": SubmarineSchema,
    "submarine-2": SubmarineSchema,
    // -------------------------------
    "warship-0": WarshipSchema,
    "warship-1": WarshipSchema,
    // -------------------------------
    "aircraft-carrier-0": AircraftCarrierSchema,
}).strict();

export const PlaceReqBodySchema = z.object({
    gameId: z.string().length(36),
    playerId: z.string().length(36),
    ships: ShipsSchema,
}).strict();

export const JoinReqBodySchema = z.object({
    gameId: z.string().length(36),
}).strict();

export const AttackReqBodySchema = z.object({
    gameId: z.string().length(36),
    playerId: z.string().length(36),
    attackTile: TileCoordinateSchema,
}).strict();