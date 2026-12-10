import Link from "next/link";

export function Brand({
  href = "/",
  light = false,
}: {
  href?: string;
  light?: boolean;
}) {
  return (
    <Link
      className="brand"
      href={href}
      aria-label="OneZion Accounts home"
      style={light ? { color: "#eef9f2" } : undefined}
    >
      <span className="brand-mark" aria-hidden>
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M6 12.5l4 4 8-9"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span>
        OneZion
        <small>Accounts</small>
      </span>
    </Link>
  );
}
