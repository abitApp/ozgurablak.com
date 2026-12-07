import Link from "next/link";

const legalLink =
  "underline decoration-ink/30 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface px-5 py-10 text-ink md:px-8">
      <div className="mx-auto flex max-w-[72rem] flex-col gap-4 text-sm text-ink-muted md:flex-row md:items-center md:justify-between">
        <p>Özgür Ablak · Product Design</p>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/impressum" className={legalLink}>
            Impressum
          </Link>
          <Link href="/privacy" className={legalLink}>
            Privacy
          </Link>
        </nav>
        <p>© {new Date().getFullYear()} Özgür Ablak. All rights reserved.</p>
      </div>
    </footer>
  );
}
