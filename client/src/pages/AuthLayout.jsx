import { Link } from "react-router-dom";
import Icon from "../components/ui/Icon";
import Logo from "../components/ui/Logo";
import "./auth.css";

// Centered card on desktop, full-screen sheet on phones.
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <div className="auth__sheet">
        <div className="auth__top">
          <Link to="/" aria-label="Kinora home">
            <Logo size={36} />
          </Link>
          <Link
            to="/"
            className="auth__close icon-btn"
            aria-label="Close and go home"
          >
            <Icon name="close" size={20} />
          </Link>
        </div>
        <h1 className="auth__title">{title}</h1>
        <p className="auth__sub">{subtitle}</p>
        {children}
        <p className="auth__footer">{footer}</p>
      </div>
    </div>
  );
}
