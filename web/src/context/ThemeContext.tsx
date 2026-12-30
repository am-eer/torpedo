import { createContext, use, useState } from "react";

type Theme = "light" | "dark";

interface ThemeContextValue {
    theme: Theme;
    setTheme: React.Dispatch<React.SetStateAction<Theme>>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useThemeContext(): ThemeContextValue | null {
    const context = use(ThemeContext);
    if (context === null) {
        throw new Error("useThemeContext must be used within ThemeProvider");
    }
    return context;
}

export function ThemeProvider({
    children,
}: {
    children: React.ReactNode;
}): React.JSX.Element {
    const [theme, setTheme] = useState<Theme>("light");

    const value = {
        theme,
        setTheme,
    };

    return <ThemeContext value={value}>{children}</ThemeContext>;
}
