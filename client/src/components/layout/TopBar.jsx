import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import Button from "../ui/Button";
import IconButton from "../ui/IconButton";
import Logo from "../ui/Logo";
import SearchBox from "./SearchBox";
import UserMenu from "./UserMenu";

export default function TopBar({ mobile }) {
  const { user, status } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [searching, setSearching] = useState(false);

  if (mobile && searching) {
    return (
      <header className="topbar topbar--search">
        <IconButton
          icon="back"
          label="Close search"
          variant="ghost"
          onClick={() => setSearching(false)}
        />
        <SearchBox autoFocus onDone={() => setSearching(false)} />
      </header>
    );
  }

  return (
    <header className="topbar">
      <Link to="/" className="topbar__logo" aria-label="Kinora home">
        <Logo size={mobile ? 32 : 38} />
      </Link>
      {!mobile && <SearchBox />}
      <div className="topbar__actions">
        {mobile ? (
          <IconButton
            icon="search"
            label="Search"
            variant="ghost"
            onClick={() => setSearching(true)}
          />
        ) : (
          <>
            <Button
              to="/upload"
              icon="plus"
              className="topbar__upload"
              aria-label="Upload"
            >
              <span className="topbar__upload-text">Upload</span>
            </Button>
            <IconButton
              icon={theme === "dark" ? "sun" : "moon"}
              label={
                theme === "dark"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              onClick={toggleTheme}
            />
          </>
        )}
        {!user && status === "ready" && !mobile && (
          <Button to="/signin" variant="outline">
            Sign in
          </Button>
        )}
        {(user || mobile || status === "loading") && <UserMenu />}
      </div>
    </header>
  );
}
