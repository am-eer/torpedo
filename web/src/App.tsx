import { useEffect } from "react";
import Board from "./components/Board";
import Shipyard from "./components/Shipyard";
import { BoardProvider } from "./context/BoardContext";
import { PlacementProvider } from "./context/PlacementContext";
import Toaster from "./ui/Toaster";
import ModalContainer from "./components/ModalContainer";
import { registerWsHandlers, socket, wsCleanup } from "./lib/websocket";
import Navbar from "./components/Navbar";
import { ThemeProvider } from "./context/ThemeContext";

export default function App(): React.JSX.Element {
    useEffect(() => {
        socket.connect();
        registerWsHandlers();
        return wsCleanup;
    }, []);

    return (
        <ThemeProvider>
            <Navbar />
            <main className="grid grid-cols-2 gap-8 place-items-center flex-1 min-h-0 overflow-y-auto">
                <PlacementProvider>
                    <BoardProvider>
                        <ModalContainer />
                        <Board />
                        <Shipyard />
                        {/*<Board isEnemy={true} />*/}
                    </BoardProvider>
                </PlacementProvider>
            </main>
            <Toaster />
        </ThemeProvider>
    );
}
