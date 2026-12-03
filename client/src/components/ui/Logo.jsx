import { useId } from "react";

export function LogoMark({ size = 38, ...rest }) {
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      {...rest}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFB347" />
          <stop offset="1" stopColor="#FF4D6D" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#${id})`} />
      <rect x="14" y="12" width="5" height="24" rx="2.5" fill="#12070A" />
      <path
        d="M25 13.5 L37 24 L25 34.5 Z"
        fill="#12070A"
        stroke="#12070A"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Logo({ size = 38, wordmark = true }) {
  return (
    <span className="logo">
      <LogoMark size={size} />
      {wordmark && (
        <span
          className="logo__word"
          style={{ fontSize: Math.round(size * 0.74) }}
        >
          kinora
        </span>
      )}
    </span>
  );
}
