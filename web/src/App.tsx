import Board from "./components/Board";
import ShipPlacer from "./components/ShipPlacer";
import { PlacementProvider } from "./context/PlacementProvider";
import { useToast } from "./ui/Toast";

export default function App(): React.JSX.Element {
    const { ToastContainer } = useToast();

    return (
        <PlacementProvider>
            <main className="grid grid-cols-2 gap-4">
                <Board />
                <ShipPlacer />
            </main>
            <ToastContainer />
        </PlacementProvider>
    );
}
