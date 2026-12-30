import { shipSpecs, shipTypeFromId } from "@torpedo/shared/globals.ts";
import { log } from "./lib/logging.ts";
import type { ShipGroups } from "./lib/types.ts";
import {
    LogLevel,
    type ShipId,
    type ShipInstance,
} from "@torpedo/shared/types.ts";

export default class StateManager {
    #isGameLost: boolean;
    #shipsAlive: number;
    #shipsAliveInGroup: ShipGroups;
    #tilesAliveOfShip: Record<ShipId, number>;
    #shipIdToInstanceMap: Record<ShipId, ShipInstance | undefined>;

    constructor() {
        this.#isGameLost = false;

        const patrolBoatSpecs = shipSpecs["patrol-boat"]!;
        const submarineSpecs = shipSpecs["submarine"]!;
        const warshipSpecs = shipSpecs["warship"]!;
        const aircraftCarrierSpecs = shipSpecs["aircraft-carrier"]!;

        this.#shipsAliveInGroup = {
            "patrol-boat": patrolBoatSpecs.shipCount,
            submarine: submarineSpecs.shipCount,
            warship: warshipSpecs.shipCount,
            "aircraft-carrier": aircraftCarrierSpecs.shipCount,
        };

        const patrolBoatTileCount =
            patrolBoatSpecs.dimensions[0] * patrolBoatSpecs.dimensions[1];
        const submarineTileCount =
            submarineSpecs.dimensions[0] * submarineSpecs.dimensions[1];
        const warshipTileCount =
            warshipSpecs.dimensions[0] * warshipSpecs.dimensions[1];
        const aircraftCarrierTileCount =
            aircraftCarrierSpecs.dimensions[0] *
            aircraftCarrierSpecs.dimensions[1];

        this.#shipIdToInstanceMap = {
            "patrol-boat-0": undefined,
            "patrol-boat-1": undefined,
            "patrol-boat-2": undefined,
            "patrol-boat-3": undefined,
            "submarine-0": undefined,
            "submarine-1": undefined,
            "submarine-2": undefined,
            "warship-0": undefined,
            "warship-1": undefined,
            "aircraft-carrier-0": undefined,
        };

        this.#tilesAliveOfShip = {
            "patrol-boat-0": patrolBoatTileCount,
            "patrol-boat-1": patrolBoatTileCount,
            "patrol-boat-2": patrolBoatTileCount,
            "patrol-boat-3": patrolBoatTileCount,
            "submarine-0": submarineTileCount,
            "submarine-1": submarineTileCount,
            "submarine-2": submarineTileCount,
            "warship-0": warshipTileCount,
            "warship-1": warshipTileCount,
            "aircraft-carrier-0": aircraftCarrierTileCount,
        };

        this.#shipsAlive = Object.keys(this.#tilesAliveOfShip).length;
    }

    addShipInstance(shipId: ShipId, shipInstance: ShipInstance): void {
        this.#shipIdToInstanceMap[shipId] = shipInstance;
    }

    getShipInstance(shipId: ShipId): ShipInstance {
        return this.#shipIdToInstanceMap[shipId]!;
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
