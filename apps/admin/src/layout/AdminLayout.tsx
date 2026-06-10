import { Route, Routes } from "react-router-dom";

import { GameFormPage } from "@/features/games/GameFormPage";
import { TopLoadingBar } from "@/components/TopLoadingBar";
import { Sidebar } from "@/layout/Sidebar";
import { TopBar } from "@/layout/TopBar";
import { Categories } from "@/pages/Categories";
import { Classification } from "@/pages/Classification";
import { Dashboard } from "@/pages/Dashboard";
import { Games } from "@/pages/Games";
import { Ingest } from "@/pages/Ingest";
import { LandingLayout } from "@/pages/LandingLayout";
import { Tags } from "@/pages/Tags";

export function AdminLayout() {
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <TopLoadingBar />
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="games" element={<Games />} />
            <Route path="games/new" element={<GameFormPage mode="create" />} />
            <Route path="games/:id" element={<GameFormPage mode="edit" />} />
            <Route path="categories" element={<Categories />} />
            <Route path="tags" element={<Tags />} />
            <Route path="classification" element={<Classification />} />
            <Route path="layout-landing" element={<LandingLayout />} />
            <Route path="ingest" element={<Ingest />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
