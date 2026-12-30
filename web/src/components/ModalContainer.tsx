import { useBoardContext } from "../context/BoardContext";
import BeginModal from "./modals/BeginModal";
import EndModal from "./modals/EndModal";

export default function ModalContainer() {
    const { gameStatus, setGameStatus } = useBoardContext()!;

    switch (gameStatus) {
        case "start":
            return <BeginModal onClose={() => setGameStatus("placing")} />;
        case "end":
            return <EndModal onClose={() => setGameStatus("start")} />;
        default:
            return <></>;
    }
}
