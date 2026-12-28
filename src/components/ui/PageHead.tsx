import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function PageHead({
  kicker,
  title,
  sub,
  back,
  right,
}: {
  kicker?: string;
  title: string;
  sub?: string | null;
  back?: { href: string; label: string };
  right?: React.ReactNode;
}) {
  return (
    <header className="mb-7 animate-rise">
      {back && (
        <Link
          href={back.href}
          className="mb-4 inline-flex items-center gap-2 text-xs font-bold text-fg-2 hover:text-val"
        >
          <ArrowLeft size={15} /> {back.label}
        </Link>
      )}
      <div className="section-banner">
        <div className="min-w-0">
          {kicker && <p className="kicker mb-2">{kicker}</p>}
          <h1 className="h1 break-words">{title}</h1>
          {sub && <p className="mt-3 max-w-2xl text-sm font-medium leading-relaxed text-fg-2">{sub}</p>}
        </div>
        {right}
      </div>
    </header>
  );
}
