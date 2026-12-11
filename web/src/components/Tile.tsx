import { TileState, type GridTile } from "@torpedo/shared/types.ts";

interface TileProps extends GridTile {
    onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
    className?: string;
}

// todo: gridtile type from shared types
export default function Tile({
    state,
    shipId = undefined,
    onPointerDown,
    className = "",
}: TileProps): React.JSX.Element {
    const colorMap: Record<TileState, string> = {
        [TileState.WATER]: "bg-blue-500",
        [TileState.SHIP]: "bg-gray-500",
        [TileState.FUEL]: "bg-red-500",
        [TileState.HIT]: "bg-black",
        [TileState.MISS]: "bg-indigo-500",
    };
    return (
        <div
            data-ship-id={shipId}
            data-tile-state={state}
            onPointerDown={onPointerDown}
            className={`tile ${colorMap[state]} ${className}`}
        />
    );
}
