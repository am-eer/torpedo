import Board from "./components/Board";
import Shipyard from "./components/Shipyard";
import { BoardProvider } from "./context/BoardContext";
import { PlacementProvider } from "./context/PlacementContext";
import Toaster from "./ui/Toaster";

export default function App(): React.JSX.Element {
    return (
        <>
            <main className="grid grid-cols-2 gap-4">
                <PlacementProvider>
                    <BoardProvider>
                        <Board />
                        <Shipyard 
                            gameId = "-temp-gameId-for-testing-pls-ignore-" 
                            playerId = "-temp-player1-for-testing-pls-ignore" 
                        />
                    </BoardProvider>            
                </PlacementProvider>
            </main>
            <Toaster />
        </>
    );
}
