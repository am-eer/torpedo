import type { ShipId, ShipType } from "@torpedo/shared/types.ts";

export type ShipGroups = Record<ShipType,number>;
export type Ships = Record<ShipId,number>;

export interface AttackResult {
    isLegitAttack: boolean,
    isGameOver: boolean,
}