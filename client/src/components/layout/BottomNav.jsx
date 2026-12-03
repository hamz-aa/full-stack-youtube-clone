import { NavLink } from "react-router-dom";
import Icon from "../ui/Icon";
import { TAB_ITEMS } from "./nav";

export default function BottomNav() {
  return (
    <nav className="tabbar" aria-label="Primary">
      {TAB_ITEMS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end}
          className={`tab ${t.accent ? "tab--accent" : ""}`}
        >
          <span className="tab__pill">
            <Icon name={t.icon} size={22} />
          </span>
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
