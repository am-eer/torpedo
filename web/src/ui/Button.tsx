import { ArrowRight, type LucideIcon } from "lucide-react";

interface ButtonProps {
    children: React.ReactNode;
    onClick?: () => void;
    className?: string;
    disabled?: boolean;
    Icon: LucideIcon;
}

export default function Button({
    children,
    onClick,
    className = "",
    disabled = false,
    Icon,
}: ButtonProps) {
    return (
        <button
            onClick={onClick}
            className={`
        group relative inline-flex items-center justify-center
        rounded-full bg-black px-4 py-2
        text-[1.12rem] font-medium text-white
        shadow-[0_2px_4px_rgba(0,0,0,0.12)]
        transition-all duration-300 ease-out
        hover:-translate-y-1
        hover:shadow-[0_8px_20px_rgba(0,0,0,0.18)]
        active:translate-y-0
        focus-visible:outline-2 focus-visible:outline-offset-4
        focus-visible:outline-black
        cursor-pointer
        ${disabled ? "opacity-50 pointer-events-none" : ""}
        ${className}
      `}
            disabled={disabled}
        >
            <span className="flex items-center justify-center transition-transform duration-300 ease-out group-hover:-translate-x-2">
                {children}
                <Icon
                    size={17}
                    strokeWidth={2}
                    className="mb-1 absolute left-full ml-1 mt-1 -translate-x-1 opacity-0 transition-all duration-300 ease-out group-hover:translate-x-1 group-hover:opacity-100"
                />
            </span>
        </button>
    );
}
