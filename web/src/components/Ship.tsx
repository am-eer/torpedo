import { TileState, type ShipId, type TileCoordinate } from "@torpedo/shared/types.ts";
import Tile from "./Tile";

interface ShipProps {
    shipId: ShipId;
    dimensions: [number, number];
    fuelTiles: TileCoordinate[];
    isInvalid?: boolean;
    onTilePointerDown?: (e: React.PointerEvent<HTMLDivElement>, localRow: number, localCol: number) => void;
    className?: string;
    style?: React.CSSProperties;
}

export default function Ship({
    shipId,
    dimensions,
    fuelTiles,
    isInvalid = false,
    onTilePointerDown,
    className = "",
    style,
}: ShipProps): React.JSX.Element {
    const [rows, cols] = dimensions;
    const shipTiles: React.JSX.Element[] = [];

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const isFuel = fuelTiles.some((ft) => ft.row === r && ft.col === c);
            shipTiles.push(
                <Tile
                    key={`${r}-${c}`}
                    state={isFuel ? TileState.FUEL : TileState.SHIP}
                    shipId={shipId}
                    onPointerDown={
                        onTilePointerDown ? (e) => onTilePointerDown(e, r, c) : undefined
                    }
                />,
            );
        }
    }

    const positionClass =
        className.includes("absolute") || className.includes("fixed") ? "" : "relative";

    return (
        <div
            data-ship-id={shipId}
            data-invalid={isInvalid ? "true" : undefined}
            style={style}
            className={`${positionClass} grid grid-rows-${rows} grid-cols-${cols} w-max select-none touch-none cursor-grab active:cursor-grabbing ${className}`}
        >
            {shipTiles}
            {isInvalid && (
                <div
                    aria-label="Invalid ship placement"
                    className="pointer-events-none absolute inset-0 border-4 border-red-600 ring-2 ring-red-400 z-20"
                />
            )}
        </div>
    );
}
