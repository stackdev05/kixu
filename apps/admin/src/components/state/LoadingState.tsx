import { Skeleton } from "@/components/ui/skeleton";

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label }: LoadingStateProps) {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-live="polite">
      {label && <p className="text-sm text-muted-foreground">{label}</p>}
      <div className="space-y-3">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  );
}
