import { Link } from "react-router-dom";
import Icon from "./Icon";

// variant: primary (accent) | light (inverted) | outline | raised | ghost
export default function Button({
  variant = "primary",
  size = "md",
  icon,
  to,
  pressed,
  className = "",
  children,
  ...rest
}) {
  const cls = `btn btn--${variant} btn--${size} ${className}`.trim();
  const content = (
    <>
      {icon && <Icon name={icon} size={size === "sm" ? 18 : 20} />}
      {children}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} aria-pressed={pressed} {...rest}>
      {content}
    </button>
  );
}
