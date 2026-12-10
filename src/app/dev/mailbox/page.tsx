import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { devMailboxEnabled } from "@/lib/env";
import { normalizeEmail } from "@/lib/identity";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ to?: string }>;
};

export default async function DevMailboxPage({ searchParams }: PageProps) {
  if (!devMailboxEnabled()) notFound();

  const { to } = await searchParams;
  const filter = to ? normalizeEmail(to) : undefined;

  const mails = await prisma.devMail.findMany({
    where: filter ? { to: filter } : undefined,
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return (
    <main className="shell narrow" id="main">
      <div className="page-head">
        <div>
          <p className="eyebrow">Development only</p>
          <h1>Mail outbox</h1>
        </div>
        <Link className="btn btn-ghost" href="/">
          Back to site
        </Link>
      </div>

      <div className="notice warn">
        The console email transport is active. This page is not available in
        production and must never be enabled there.
      </div>

      <form className="card inline-form" method="get">
        <label className="field grow">
          <span>Filter by recipient</span>
          <input
            className="input"
            type="email"
            name="to"
            defaultValue={filter}
            placeholder="you@example.com"
          />
        </label>
        <button className="btn" type="submit">
          Filter
        </button>
      </form>

      {mails.length === 0 ? (
        <p className="muted">No mail yet. Request a sign-in code to see it here.</p>
      ) : (
        <div className="stack">
          {mails.map((mail, index) => {
            const code = mail.body.match(/\b\d{6}\b/)?.[0];
            return (
              <article className="card mail-card" key={mail.id}>
                <header>
                  <div>
                    <p className="eyebrow">To</p>
                    <p className="mono">{mail.to}</p>
                  </div>
                  <time className="muted small" dateTime={mail.createdAt.toISOString()}>
                    {mail.createdAt.toISOString().replace("T", " ").slice(0, 19)} UTC
                  </time>
                </header>
                <h2>{mail.subject}</h2>
                {code ? (
                  <p className="dev-mail-code" data-testid="dev-mail-code">
                    {code}
                  </p>
                ) : null}
                <pre className="mail-body">{mail.body}</pre>
                {index === 0 ? (
                  <p className="muted small">
                    Latest message for this filter. Codes expire after 10 minutes.
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
