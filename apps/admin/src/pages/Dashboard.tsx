import { useAuth } from "@/auth/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function Dashboard() {
  const { user, profile } = useAuth();
  const name = profile?.display_name ?? user?.email ?? "admin";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Operations overview for the Kixu catalog.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Welcome, {name}</CardTitle>
          <CardDescription>
            This is the Kixu Admin console. Feature screens land in the next phase.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Use the sidebar to navigate the catalog modules.
        </CardContent>
      </Card>
    </div>
  );
}
