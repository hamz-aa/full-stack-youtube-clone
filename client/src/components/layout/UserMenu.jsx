import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import Avatar from "../ui/Avatar";
import Icon from "../ui/Icon";

export default function UserMenu() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const root = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !root.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  const logout = async () => {
    setOpen(false);
    await signOut();
    navigate("/");
  };

  return (
    <div className="usermenu" ref={root}>
      <button
        type="button"
        className="usermenu__trigger"
        aria-label={user ? `Account menu for ${user.name}` : "Menu"}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {user ? (
          <Avatar name={user.name} src={user.img} size={36} self={!user.img} />
        ) : (
          <span className="usermenu__guest">
            <Icon name="user" size={20} />
          </span>
        )}
      </button>
      {open && (
        <div className="usermenu__pop" role="menu">
          {user && (
            <div className="usermenu__head">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
          )}
          {user && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => go(`/channel/${user._id}`)}
              >
                <Icon name="channel" size={20} />
                Your channel
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => go("/manage")}
              >
                <Icon name="grid" size={20} />
                Manage videos
              </button>
            </>
          )}
          <button type="button" role="menuitem" onClick={() => go("/history")}>
            <Icon name="history" size={20} />
            History
          </button>
          {user && (
            <button
              type="button"
              role="menuitem"
              onClick={() => go("/settings")}
            >
              <Icon name="settings" size={20} />
              Settings
            </button>
          )}
          <button type="button" role="menuitem" onClick={toggleTheme}>
            <Icon name={theme === "dark" ? "sun" : "moon"} size={20} />
            {theme === "dark" ? "Light theme" : "Dark theme"}
          </button>
          {user ? (
            <button type="button" role="menuitem" onClick={logout}>
              <Icon name="logout" size={20} />
              Sign out
            </button>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                navigate("/signin");
              }}
            >
              <Icon name="user" size={20} />
              Sign in
            </button>
          )}
        </div>
      )}
    </div>
  );
}
