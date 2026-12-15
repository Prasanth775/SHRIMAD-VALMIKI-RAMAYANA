import React from "react";
import { getCorpusCoverageStats } from "@/lib/corpus/kanda-explorer";
import { KandasClient } from "@/components/KandasClient";

export const dynamic = "force-dynamic";

export default function KandasPage() {
  const { kandas, totalSargas, totalShlokas } = getCorpusCoverageStats();
  return <KandasClient kandas={kandas} totalSargas={totalSargas} totalShlokas={totalShlokas} />;
}
