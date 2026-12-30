import { Anchor, Settings } from "lucide-react";
import IconButton from "../ui/IconButton";
import { useState } from "react";
import OptionsModal from "./modals/OptionsModal";

export default function Navbar() {
    const [showOptionsModal, setShowOptionsModal] = useState<boolean>(false);

    return (
        <>
            <OptionsModal
                open={showOptionsModal}
                onClose={() => setShowOptionsModal(false)}
            />
            <nav className="w-full p-3 bg-black text-white flex justify-between flex-start shrink-0">
                <div className="flex gap-2 items-center text-xl">
                    <Anchor size={20} strokeWidth={2} className="mt-1" />
                    <span>Torpedo</span>
                </div>
                <IconButton
                    Icon={Settings}
                    className="text-white"
                    onClick={() => setShowOptionsModal(true)}
                />
            </nav>
        </>
    );
}
