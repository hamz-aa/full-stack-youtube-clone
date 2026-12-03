import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

const KEY = "kinora.theme";
const ThemeContext = createContext({ theme: "dark", toggleTheme: () => {} });

const readTheme = () => {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Storage unavailable: fall back to the dark default.
  }
  return "dark";
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readTheme);

  const apply = useCallback((next) => {
    document.documentElement.dataset.theme = next;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next === "dark" ? "#0B0B10" : "#F7F7FA");
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Not persisted; still applied for this session.
    }
    setTheme(next);
  }, []);

  const toggleTheme = useCallback(
    () => apply(theme === "dark" ? "light" : "dark"),
    [apply, theme]
  );

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);
