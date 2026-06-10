import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { LayoutTab } from "./components/LayoutTab";

export function LandingLayoutPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Landing Page Layout</h1>
        <p className="text-muted-foreground">
          Configure the games and categories shown on the landing page.
        </p>
      </div>

      <Tabs defaultValue="games">
        <TabsList>
          <TabsTrigger value="games">Featured Games</TabsTrigger>
          <TabsTrigger value="categories">Featured Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="games">
          <LayoutTab kind="games" />
        </TabsContent>

        <TabsContent value="categories">
          <LayoutTab kind="categories" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
