import { EmptyState } from "@/components/ui/EmptyState";

export default function CategoryPage({ params }: { params: { slug: string } }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <EmptyState title={`Category: ${params.slug}`} description="Category games coming soon." />
    </div>
  );
}
