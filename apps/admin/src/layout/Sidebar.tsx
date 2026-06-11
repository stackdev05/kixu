import { NavLink, useLocation } from "react-router-dom";
import {
  CheckCircle,
  FolderKanban,
  Gamepad2,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Sprout,
  Tags,
  Workflow,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

interface NavSection {
  heading?: string;
  items: NavItem[];
}

interface NavSubItem {
  to: string;
  label: string;
  icon: LucideIcon;
  matchSearch?: string;
}

const NAV_SECTIONS: NavSection[] = [
  {
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/games", label: "Games", icon: Gamepad2 },
    ],
  },
  {
    heading: "Taxonomy",
    items: [
      { to: "/categories", label: "Categories", icon: FolderKanban },
      { to: "/tags", label: "Tags", icon: Tags },
      { to: "/classification", label: "Classification", icon: Workflow },
    ],
  },
  {
    items: [
      { to: "/layout-landing", label: "Landing Page Layout", icon: LayoutTemplate },
      { to: "/ingest", label: "Ingest", icon: Sprout }
    ],
  }
];

const GAMES_SUB_ITEMS: NavSubItem[] = [
  { to: "/games?status=draft",     label: "Review queue", icon: Inbox,        matchSearch: "status=draft" },
  { to: "/games?status=published", label: "Published",    icon: CheckCircle,  matchSearch: "status=published" },
  { to: "/games?status=rejected",  label: "Rejected",     icon: XCircle,      matchSearch: "status=rejected" },
];

export function Sidebar() {
  const location = useLocation();
  const onGamesSection = location.pathname.startsWith("/games");

  return (
    <aside className="hidden w-60 shrink-0 border-r bg-card md:flex md:flex-col">
      <nav className="flex-1 space-y-4 p-3">
        {NAV_SECTIONS.map((section, i) => (
          <div key={section.heading ?? i} className="space-y-1">
            {section.heading && (
              <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {section.heading}
              </p>
            )}
            {section.items.map(({ to, label, icon: Icon, end }) => (
              <div key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
                {to === "/games" && onGamesSection && (
                  <div className="ml-7 mt-1 space-y-1 border-l pl-2">
                    {GAMES_SUB_ITEMS.map(({ to: subTo, label: subLabel, icon: SubIcon, matchSearch }) => {
                      const isActive =
                        location.pathname === "/games" &&
                        matchSearch !== undefined &&
                        location.search.includes(matchSearch);
                      return (
                        <NavLink
                          key={subTo}
                          to={subTo}
                          className={cn(
                            "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors",
                            isActive
                              ? "text-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <SubIcon className="h-3.5 w-3.5" />
                          {subLabel}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}
