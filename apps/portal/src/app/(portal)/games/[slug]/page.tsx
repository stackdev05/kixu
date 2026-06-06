import { EmptyState } from "@/components/ui/EmptyState";

export default function GameDetailPage({ params }: { params: { slug: string } }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <EmptyState title={`Game detail: ${params.slug}`} description="Game player and details coming soon." />
    </div>
  );
}
