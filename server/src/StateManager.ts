import { shipSpecs, shipTypeFromId } from "@torpedo/shared/globals.ts";
import { log } from "./lib/logging.ts";
import type { ShipGroups, Ships } from "./lib/types.ts";
import { LogLevel, type ShipCorners, type ShipId, type TileCoordinate } from "@torpedo/shared/types.ts";

export default class StateManager {
    #isGameLost: boolean;
    #shipsAlive: number;
    #shipsAliveInGroup: ShipGroups;
    #tilesAliveOfShip: Ships;
    #cornersOfShip: Record<ShipId, ShipCorners>;

    constructor() {
        this.#isGameLost = false;

        const patrolBoatSpecs = shipSpecs["patrol-boat"]!;
        const submarineSpecs = shipSpecs["submarine"]!;
        const warshipSpecs = shipSpecs["warship"]!;
        const aircraftCarrierSpecs = shipSpecs["aircraft-carrier"]!;

        this.#shipsAliveInGroup = {
            "patrol-boat": patrolBoatSpecs.shipCount,
            "submarine": submarineSpecs.shipCount,
            "warship": warshipSpecs.shipCount,
            "aircraft-carrier": aircraftCarrierSpecs.shipCount,
        };

        const patrolBoatTileCount = patrolBoatSpecs.dimensions[0] * patrolBoatSpecs.dimensions[1];
        const submarineTileCount = submarineSpecs.dimensions[0] * submarineSpecs.dimensions[1];
        const warshipTileCount = warshipSpecs.dimensions[0] * warshipSpecs.dimensions[1];
        const aircraftCarrierTileCount = aircraftCarrierSpecs.dimensions[0] * aircraftCarrierSpecs.dimensions[1];

        this.#cornersOfShip = {
            "patrol-boat-0": { shipStart: undefined, shipEnd: undefined },
            "patrol-boat-1": { shipStart: undefined, shipEnd: undefined },
            "patrol-boat-2": { shipStart: undefined, shipEnd: undefined },
            "patrol-boat-3": { shipStart: undefined, shipEnd: undefined },
            // ---------------
            "submarine-0": { shipStart: undefined, shipEnd: undefined },
            "submarine-1": { shipStart: undefined, shipEnd: undefined },
            "submarine-2": { shipStart: undefined, shipEnd: undefined },
            // ---------------
            "warship-0": { shipStart: undefined, shipEnd: undefined },
            "warship-1": { shipStart: undefined, shipEnd: undefined },
            // ---------------
            "aircraft-carrier-0": { shipStart: undefined, shipEnd: undefined },
        };

        this.#tilesAliveOfShip = {
            "patrol-boat-0": patrolBoatTileCount,
            "patrol-boat-1": patrolBoatTileCount,
            "patrol-boat-2": patrolBoatTileCount,
            "patrol-boat-3": patrolBoatTileCount,
            // ---------------
            "submarine-0": submarineTileCount,
            "submarine-1": submarineTileCount,
            "submarine-2": submarineTileCount,
            // ---------------
            "warship-0": warshipTileCount,
            "warship-1": warshipTileCount,
            // ---------------
            "aircraft-carrier-0": aircraftCarrierTileCount,
        };

        this.#shipsAlive = Object.keys(this.#tilesAliveOfShip).length;
    }

    initializeCorners(shipId: ShipId, shipStart: TileCoordinate, shipEnd: TileCoordinate) {
        this.#cornersOfShip[shipId].shipStart = shipStart;
        this.#cornersOfShip[shipId].shipEnd = shipEnd;
    }

    getCorners(shipId: ShipId) {
        return this.#cornersOfShip[shipId];
    }

    getShipGroups(): ShipGroups {
        return this.#shipsAliveInGroup;
    }

    update(shipId: ShipId): void {
        if (!Object.hasOwn(this.#tilesAliveOfShip, shipId)) {
            log(LogLevel.ERROR, "State update called on undefined ship");
            return;
        }
        this.#tilesAliveOfShip[shipId]!--;

        if (this.#tilesAliveOfShip[shipId] === 0) {
            const shipType = shipTypeFromId[shipId];
            this.#shipsAliveInGroup[shipType]!--;
            this.#shipsAlive--;

            if (this.#shipsAlive === 0) {
                this.#isGameLost = true;
            }
        }
    }

    isGameLost(): boolean {
        return this.#isGameLost;
    }
}