import Link from "next/link";

import { Breadcrumb } from "@/components/ui/Breadcrumb";
import type { DeveloperSummary } from "@/lib/types";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

function bucketOf(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  return first >= "A" && first <= "Z" ? first : "#";
}

function anchorId(bucket: string): string {
  return `letter-${bucket === "#" ? "hash" : bucket}`;
}

export function DeveloperIndex({ developers }: { developers: DeveloperSummary[] }) {
  const groups = new Map<string, DeveloperSummary[]>();
  for (const dev of developers) {
    const key = bucketOf(dev.name);
    const list = groups.get(key) ?? [];
    list.push(dev);
    groups.set(key, list);
  }

  const buckets = ["#", ...LETTERS];
  const presentSections = buckets.filter((b) => groups.has(b));

  return (
    <div className="kixu-dev-index">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Developers" }]} />

      <h1 className="kixu-dev-index-title">Developer Index</h1>
      <p className="kixu-dev-index-count">{developers.length.toLocaleString()} developers</p>

      <nav className="kixu-az-nav" aria-label="Jump to letter">
        {buckets.map((b) =>
          groups.has(b) ? (
            <a key={b} href={`#${anchorId(b)}`} className="kixu-az-pill">
              {b}
            </a>
          ) : (
            <span key={b} className="kixu-az-pill kixu-az-pill--disabled" aria-disabled="true">
              {b}
            </span>
          ),
        )}
      </nav>

      {presentSections.map((bucket) => (
        <section key={bucket} id={anchorId(bucket)} className="kixu-dev-section">
          <h2 className="kixu-dev-section-title">{bucket}</h2>
          <ul className="kixu-dev-list">
            {(groups.get(bucket) ?? []).map((dev) => (
              <li key={dev.id}>
                <Link href={`/developers/${dev.slug}`} className="kixu-dev-row">
                  <span className="kixu-dev-row-name">{dev.name}</span>
                  <span className="kixu-dev-row-count">
                    {dev.gamesCount} {dev.gamesCount === 1 ? "game" : "games"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
