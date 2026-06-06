import { EmptyState } from "@/components/ui/EmptyState";

export default function FavoritesPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <EmptyState title="Favorites coming soon" description="Your saved games will appear here." />
    </div>
  );
}
