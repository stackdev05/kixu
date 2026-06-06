import { Instagram, Youtube } from "lucide-react";
import Link from "next/link";
import type { ReactNode, SVGProps } from "react";

interface FooterLink {
  href: string;
  label: string;
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

// Hardcoded until KIXU-28 data wiring; category slugs match seeded categories.
const COLUMNS: FooterColumn[] = [
  {
    title: "About Us",
    links: [
      { href: "/about", label: "About Kixu" },
      { href: "/developers", label: "Developer Index" },
      { href: "/for-developers", label: "For Developers" },
      { href: "/investors", label: "Investor Relations" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact" },
      { href: "/support", label: "Support" },
    ],
  },
  {
    title: "Popular",
    links: [
      { href: "/categories/action", label: "Action Games" },
      { href: "/categories/puzzle", label: "Puzzle Games" },
      { href: "/categories/racing", label: "Racing Games" },
      { href: "/categories/shooting", label: "Shooting Games" },
      { href: "/categories/arcade", label: "Arcade Games" },
      { href: "/", label: "All Games" },
    ],
  },
];

const LEGAL_LINKS: FooterLink[] = [
  { href: "/terms", label: "Terms of Service" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/dmca", label: "DMCA" },
];

export function PortalFooter() {
  return (
    <footer className="mt-16 bg-card text-card-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-8 py-12 md:flex-row md:justify-between">
        <div className="flex flex-col gap-5">
          <Link href="/" className="text-2xl font-extrabold lowercase tracking-tight text-foreground">
            kixu
          </Link>
          <div className="flex items-center gap-4 text-muted-foreground">
            <SocialLink href="#" label="TikTok">
              <TikTokIcon className="h-5 w-5" />
            </SocialLink>
            <SocialLink href="#" label="Instagram">
              <Instagram className="h-5 w-5" />
            </SocialLink>
            <SocialLink href="#" label="YouTube">
              <Youtube className="h-5 w-5" />
            </SocialLink>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-16">
          {COLUMNS.map((column) => (
            <div key={column.title} className="flex flex-col gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {column.title}
              </h3>
              <ul className="flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-foreground/80 transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-8 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Playsic Inc. All rights reserved.</p>
          <div className="flex flex-wrap gap-6">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.label} href={link.href} className="transition-colors hover:text-foreground">
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

function SocialLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  return (
    <Link href={href} aria-label={label} className="transition-colors hover:text-foreground">
      {children}
    </Link>
  );
}

function TikTokIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M16.6 5.82a4.28 4.28 0 0 1-1.06-2.82h-3.2v12.93a2.45 2.45 0 1 1-2.45-2.45c.2 0 .4.03.59.08V8.3a5.66 5.66 0 0 0-.59-.03 5.65 5.65 0 1 0 5.65 5.65V8.6a7.5 7.5 0 0 0 4.06 1.18V6.58a4.28 4.28 0 0 1-2.0-.76z" />
    </svg>
  );
}
