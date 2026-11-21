import { shipSpecs, shipTypeFromId } from "./globals.ts";
import { log } from "./logging.ts";
import { LogLevel, type ShipGroups, type ShipId, type Ships } from "./types.ts";

export default class StateManager {
    #isGameLost: boolean;
    #shipsAlive: number;
    #shipsAliveInGroup: ShipGroups;
    #tilesAliveOfShip: Ships;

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

    getShipGroups(): ShipGroups {
        return this.#shipsAliveInGroup;
    }

    update(shipId: ShipId): void {
        if(!Object.hasOwn(this.#tilesAliveOfShip, shipId)) {
            log(LogLevel.Error, "State update called on undefined ship");
            return;
        }
        this.#tilesAliveOfShip[shipId]!--;

        if(this.#tilesAliveOfShip[shipId] === 0) {
            const shipType = shipTypeFromId[shipId];
            this.#shipsAliveInGroup[shipType]--;
            this.#shipsAlive--;

            if(this.#shipsAlive === 0) {
                this.#isGameLost = true;
            }
        }
    }

    isGameLost(): boolean {
        return this.#isGameLost;
    }
}