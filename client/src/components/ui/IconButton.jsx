import { Link } from "react-router-dom";
import Icon from "./Icon";

export default function IconButton({
  icon,
  label,
  to,
  pressed,
  variant = "raised",
  className = "",
  ...rest
}) {
  const cls = `icon-btn icon-btn--${variant} ${className}`.trim();
  if (to) {
    return (
      <Link to={to} className={cls} aria-label={label} {...rest}>
        <Icon name={icon} size={20} />
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={cls}
      aria-label={label}
      aria-pressed={pressed}
      {...rest}
    >
      <Icon name={icon} size={20} />
    </button>
  );
}
