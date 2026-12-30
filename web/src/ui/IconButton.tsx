import { type LucideIcon } from "lucide-react";

interface IconButtonProps {
    Icon: LucideIcon;
    onClick?: () => void;
    className?: string;
}

export default function IconButton({
    Icon,
    onClick,
    className = "",
}: IconButtonProps) {
    return (
        <button
            onClick={onClick}
            className={`size-8 grid place-items-center rounded-full cursor-pointer transition duration-500 ease-in-out hover:bg-gray-50 hover:text-black ${className}`}
        >
            <Icon size={21} strokeWidth={2} />
        </button>
    );
}
