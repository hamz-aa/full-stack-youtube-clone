import { colorFor } from "../../utils/format";

// Image when the user has one, otherwise a colored initial.
export default function Avatar({
  name = "?",
  src,
  size = 36,
  self = false,
  ...rest
}) {
  const style = {
    width: size,
    height: size,
    flexBasis: size,
    fontSize: Math.round(size * 0.42),
  };
  if (src) {
    return (
      <img
        className="avatar"
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        style={style}
        {...rest}
      />
    );
  }
  return (
    <span
      className={`avatar avatar--initial ${self ? "avatar--self" : ""}`}
      style={{ ...style, ...(self ? {} : { background: colorFor(name) }) }}
      aria-hidden="true"
      {...rest}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
