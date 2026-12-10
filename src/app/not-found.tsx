import Link from "next/link";

export default function NotFound() {
  return (
    <main className="shell narrow" id="main" style={{ padding: "96px 24px" }}>
      <p className="eyebrow">404</p>
      <h1 style={{ fontSize: "clamp(2rem, 5vw, 3rem)" }}>Page not found</h1>
      <p className="muted mt-2">
        The link may have expired, or the page never existed.
      </p>
      <div className="row mt-3">
        <Link className="btn btn-primary" href="/">
          Back to home
        </Link>
        <Link className="btn" href="/login">
          Sign in
        </Link>
      </div>
    </main>
  );
}
