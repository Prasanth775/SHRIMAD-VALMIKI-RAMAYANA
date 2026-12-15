import React from "react";
import { getCorpusCoverageStats } from "@/lib/corpus/kanda-explorer";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const stats = getCorpusCoverageStats();
  return <HomeClient stats={stats} />;
}
