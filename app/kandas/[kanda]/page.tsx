import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getKandaSargas } from "@/lib/corpus/kanda-explorer";
import { SargaExplorerClient } from "@/components/SargaExplorerClient";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default function KandaSargaExplorerPage({
  params,
}: {
  params: { kanda: string };
}) {
  const data = getKandaSargas(params.kanda);

  if (!data) {
    return (
      <div className="flex-1 flex flex-col">
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-12 text-center space-y-4">
          <h1 className="font-cinzel text-2xl font-bold text-maroon-900">Kanda Not Found</h1>
          <p className="font-serif text-maroon-800">
            The requested Kanda could not be found in the local Valmiki Ramayana source.
          </p>
          <Link
            href="/kandas"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#B89550] text-[#FFFDF7] font-cinzel text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Kandas
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const { kanda, sargas } = data;

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        <SargaExplorerClient kanda={kanda} sargas={sargas} />
      </main>

      <Footer />
    </div>
  );
}
