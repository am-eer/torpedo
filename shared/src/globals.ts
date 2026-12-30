import type { ShipSpecs, ShipTypeFromId, TokenRecord } from "./types.ts";

export const ipTokenCountMap = new Map<string, TokenRecord>();
export const TOKEN_BUCKET_CAPACITY = 10;
export const TOKEN_BUCKET_REPLENISH_RATE_PER_SEC = 2;

export const ROW_COUNT = 12;
export const COL_COUNT = 12;

export const TEST_GAME_ID = "-temp-gameId-for-testing-pls-ignore-";
export const TEST_PLAYER1_ID = "-temp-player1-for-testing-pls-ignore";
export const TEST_PLAYER2_ID = "-temp-player2-for-testing-pls-ignore";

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
};

export const shipSpecs: ShipSpecs = {
    "patrol-boat": {
        dimensions: [2, 1],
        fuelCount: 0,
        shipCount: 4,
    },
    submarine: {
        dimensions: [3, 1],
        fuelCount: 0,
        shipCount: 3,
    },
    warship: {
        dimensions: [4, 1],
        fuelCount: 1,
        shipCount: 2,
    },
    "aircraft-carrier": {
        dimensions: [5, 2],
        fuelCount: 2,
        shipCount: 1,
    },
};
