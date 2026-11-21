import data from './data.json' with { type: 'json' };

const ROW_COUNT = 12;
const COL_COUNT = 12;
const UNKNOWN = "unknown";

const SHOW_FUEL = true;
const SHOW_SHIP_ID = true;

const tileColorClasses = ["w","s","f","h","m"];
const shipTypes = ["p","s","w","a"];
const stateMappings = {
    "w": 0,
    "s": 1,
    "f": 2,
    "h": 3,
    "m": 4,
};

const $board = document.getElementById("board");

window.addEventListener("load", () => {
    constructBoard();
    loadData();
    repaintBoard()
    attachListeners();
});

function constructBoard() {
    for(let i=-1; i<COL_COUNT; i++) {
        const $tile = document.createElement("div");
        $tile.classList.add("tile", "ruler");
        if(i!==-1) $tile.textContent = `${i}`;
        $board.appendChild($tile);
    }

    for(let i=0; i<ROW_COUNT; i++) {
        const $tile = document.createElement("div");
        $tile.classList.add("tile", "ruler");
        $tile.textContent = `${i}`;
        $board.appendChild($tile);

        for(let j=0; j<COL_COUNT; j++) {
            const $tile = document.createElement("div");
            $tile.id = `r-${i}_c-${j}`;
            $tile.title = UNKNOWN;
            $tile.classList.add("tile");
            $tile.textContent = "W";
            $board.appendChild($tile);
        }
    }
}

function loadData() {
    if(data === undefined) {
        alert("❌ Data not available");
        return;
    }

    let boardData;

    if(Array.isArray(data)) {
        if(data.length !== ROW_COUNT || data[0].length !== COL_COUNT) {
            alert("❌ Invalid data");
            return;
        }

        boardData = data;
    } else {
        if(data.success === undefined || data.success === false || data.data === undefined || data.data.board === undefined || data.data.board.length !== ROW_COUNT || data.data.board[0].length !== COL_COUNT) {
            alert("❌ Invalid data");
            return;
        }

        boardData = data.data.board;
    }

    for(let i=0; i<ROW_COUNT; i++) {
        for(let j=0; j<COL_COUNT; j++) {
            const $tile = document.getElementById(`r-${i}_c-${j}`);
            const tileData = boardData[i][j];
            if(tileData.shipId !== undefined && SHOW_SHIP_ID) $tile.title = tileData.shipId;

            switch(tileData.state) {
                case 1:
                    $tile.textContent = "s";
                    break;
                
                case 2:
                    if(SHOW_FUEL) {
                        $tile.textContent = "f";
                    } else {
                        $tile.textContent = "s";
                    }
                    break;
                
                case 3:
                    $tile.textContent = "h";
                    break;
                
                case 4:
                    $tile.textContent = "m";
                    break;
                
                case 0:
                default:
                    $tile.textContent = "w";
            }
        }
    }
}

function repaintTile($tile) {
    $tile.classList.remove(...tileColorClasses);
    $tile.classList.add($tile.textContent);
}

function repaintBoard() {
    for(let i=0; i<ROW_COUNT; i++) {
        for(let j=0; j<COL_COUNT; j++) {
            const tileId = `r-${i}_c-${j}`;
            const $tile = document.getElementById(tileId);
            repaintTile($tile);
        }
    }
}

function attachListeners() {
    document.querySelectorAll(".tile").forEach($tile => {
        $tile.addEventListener("click", () => {
            const reply = prompt("New state: w|h|m|s p0|f w0");
            if(reply.length === 0) {
                return;
            } else if(reply.length === 1) {
                if(!["w","s","f","h","m"].includes(reply)) {
                    alert("❌ Invalid state");
                    return;
                }
                $tile.textContent = reply;
                repaintTile($tile);
            } else {
                const [newState, shipId] = reply.split(" ");
                if(!["s","f"].includes(newState)) {
                    alert("❌ Invalid state");
                    return;
                }

                $tile.textContent = newState;
                repaintTile($tile);

                const [shipType, shipNumber] = shipId.split("");
                if(!shipTypes.includes(shipType)) {
                    alert("❌ Invalid ship type");
                    return;
                }
                let newShipId = "";
                switch(shipType) {
                    case "p": 
                        newShipId += "patrol-boat";
                        break;
                    
                    case "s":
                        newShipId += "submarine";
                        break;
                    
                    case "w":
                        newShipId += "warship";
                        break;
                    
                    case "a":
                        newShipId += "aircraft-carrier";
                        break;
                }

                newShipId += "-" + shipNumber;
                $tile.title = newShipId;
            }
        });
    });

    document.querySelector("#copy-btn").addEventListener("click", async () => {
        let exportBoard = [];

        for(let i=0; i<ROW_COUNT; i++) {
            const row = [];
            for(let j=0; j<COL_COUNT; j++) {
                const $tile = document.getElementById(`r-${i}_c-${j}`);
                const state = stateMappings[$tile.textContent];
                const shipId = $tile.title;
                row.push({
                    state,
                    shipId: ["s","f"].includes($tile.textContent) ? shipId : undefined,
                });
            }
            exportBoard.push(row);
        }

        try {
            if(navigator.clipboard === undefined) throw new Error("Clipboard not accessible");
            await navigator.clipboard.writeText(JSON.stringify(exportBoard));
            // console.log(exportBoard);
            alert("✅ Copied board JSON");
        } catch(err) {
            alert("❌ Failed to copy board JSON");
            console.error(err);
        }
    });
}