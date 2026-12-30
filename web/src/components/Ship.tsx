import { useDraggable } from "@dnd-kit/react";
import {
    TileState,
    type ShipId,
    type ShipInstance,
    type TileCoordinate,
} from "@torpedo/shared/types.ts";
import { useMemo } from "react";
import Tile from "./Tile";

interface ShipProps {
    shipId: ShipId;
    dimensions: [number, number];
    fuelTiles: TileCoordinate[];
    isInvalid?: boolean;
    onTileClick?: (
        e: React.PointerEvent<HTMLDivElement>,
        localRow: number,
        localCol: number,
    ) => void;
    shipRef?: React.Ref<HTMLDivElement>;
    className?: string;
    style?: React.CSSProperties;
}

export default function Ship({
    shipId,
    dimensions,
    fuelTiles,
    isInvalid = false,
    onTileClick,
    shipRef,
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
                    onClick={
                        onTileClick ? (e) => onTileClick(e, r, c) : undefined
                    }
                />,
            );
        }
    }

    const positionClass =
        className.includes("absolute") || className.includes("fixed")
            ? ""
            : "relative";

    return (
        <div
            ref={shipRef}
            data-ship-id={shipId}
            data-invalid={isInvalid ? "true" : undefined}
            style={style}
            className={`${positionClass} grid grid-rows-${rows} grid-cols-${cols} w-max select-none touch-none cursor-grab active:cursor-grabbing ${className}`}
        >
            {shipTiles}
            <div
                aria-label="Ship border"
                className="pointer-events-none absolute inset-0 ring-2 ring-gray-800 z-1"
            />
            {isInvalid && (
                <div
                    aria-label="Invalid ship placement"
                    className="pointer-events-none absolute inset-0 border-4 border-red-600 ring-2 ring-red-400 z-20"
                />
            )}
        </div>
    );
}

interface DraggableShipProps {
    ship: ShipInstance;
    isInvalid?: boolean;
    isHidden?: boolean;
    onTileClick?: (
        e: React.PointerEvent<HTMLDivElement>,
        localRow: number,
        localCol: number,
    ) => void;
    className?: string;
    style?: React.CSSProperties;
}

export function DraggableShip({
    ship,
    isInvalid = false,
    isHidden = false,
    onTileClick,
    className = "",
    style,
}: DraggableShipProps): React.JSX.Element {
    const data = useMemo(() => ({ ship }), [ship]);
    const { ref, isDragging } = useDraggable({
        id: ship.id,
        data,
    });

    const hiddenClass =
        isDragging || isHidden ? "opacity-0 pointer-events-none" : "";

    return (
        <Ship
            shipRef={ref}
            shipId={ship.id}
            dimensions={ship.dimensions}
            fuelTiles={ship.fuelTiles}
            isInvalid={isInvalid}
            onTileClick={onTileClick}
            className={`${className} ${hiddenClass}`.trim()}
            style={style}
        />
    );
}
