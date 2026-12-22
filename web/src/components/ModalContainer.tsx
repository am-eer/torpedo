import { useState } from "react";
import BeginModal from "./BeginModal";

export default function ModalContainer() {
    const [isOpen, setIsOpen] = useState(true);
    
    return isOpen && <BeginModal onClose={() => setIsOpen(false)} />
}