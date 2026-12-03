import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import useChannel from "../../hooks/useChannel";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import Icon from "../ui/Icon";
import { NAV_ITEMS } from "./nav";

function Following({ id }) {
  const channel = useChannel(id);
  if (!channel) return null;
  return (
    <Link to={`/channel/${id}`} className="nav__item nav__item--channel">
      <Avatar name={channel.name} src={channel.img} size={28} />
      <span className="nav__label">{channel.name}</span>
    </Link>
  );
}

export default function Sidebar({ compact }) {
  const { user } = useAuth();
  const following = (user?.subscribedUsers ?? []).slice(0, 6);

  return (
    <aside className={`sidebar ${compact ? "sidebar--rail" : ""}`}>
      <nav aria-label="Primary" className="sidebar__nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className="nav__item"
            title={compact ? item.label : undefined}
            aria-label={compact ? item.label : undefined}
          >
            <Icon name={item.icon} size={22} />
            {!compact && <span className="nav__label">{item.label}</span>}
          </NavLink>
        ))}
      </nav>
      {!compact && (
        <section className="sidebar__following" aria-label="Following">
          <h2 className="sidebar__heading">Following</h2>
          {user ? (
            following.length ? (
              following.map((id) => <Following key={id} id={id} />)
            ) : (
              <p className="sidebar__hint">
                Channels you subscribe to show up here.
              </p>
            )
          ) : (
            <div className="sidebar__hint">
              <p>Sign in to follow creators.</p>
              <Button to="/signin" variant="outline" size="sm">
                Sign in
              </Button>
            </div>
          )}
        </section>
      )}
    </aside>
  );
}
