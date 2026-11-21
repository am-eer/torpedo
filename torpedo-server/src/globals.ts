import type { ShipSpecs, ShipTypeFromId } from "./types.ts";

export const PORT = process.env.PORT;
export const ENABLE_FINE_LOGS = process.env.ENABLE_FINE_LOGS;
export const ENABLE_INFO_LOGS = process.env.ENABLE_INFO_LOGS;
export const ENABLE_ERROR_LOGS = process.env.ENABLE_ERROR_LOGS;

export const ROW_COUNT = 12;
export const COL_COUNT = 12;

export const shipTypeFromId: ShipTypeFromId = {
    "patrol-boat-0": "patrol-boat",
    "patrol-boat-1": "patrol-boat",
    "patrol-boat-2": "patrol-boat",
    "patrol-boat-3": "patrol-boat",
    "submarine-0": "submarine",
    "submarine-1": "submarine",
    "submarine-2": "submarine",
    "warship-0": "warship",
    "warship-1": "warship",
    "aircraft-carrier-0": "aircraft-carrier",
}

export const shipSpecs: ShipSpecs = {
    "patrol-boat": {
        dimensions: [2,1],
        fuelCount: 0,
        shipCount: 4,
    },
    "submarine": {
        dimensions: [3,1],
        fuelCount: 0,
        shipCount: 3,
    },
    "warship": {
        dimensions: [4,1],
        fuelCount: 1,
        shipCount: 2,
    },
    "aircraft-carrier": {
        dimensions: [5,2],
        fuelCount: 2,
        shipCount: 1,
    },
}