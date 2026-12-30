import type {
    ClientToServerEvents,
    InterServerEvents,
    ServerToClientEvents,
    ShipType,
    SocketData,
} from "@torpedo/shared/types.ts";
import type { Server, Socket } from "socket.io";

export type ShipGroups = Record<ShipType, number>;

export interface AttackResult {
    isLegitAttack: boolean;
    isGameOver: boolean;
}

export type GameIO = Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
>;

export type GameSocket = Socket<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
>;
