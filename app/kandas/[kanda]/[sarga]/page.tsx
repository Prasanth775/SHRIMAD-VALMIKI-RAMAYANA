import React, { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSargaDetail } from "@/lib/corpus/kanda-explorer";
import { ShlokaDetailClient } from "@/components/ShlokaDetailClient";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default function SargaShlokaDetailPage({
  params,
}: {
  params: { kanda: string; sarga: string };
}) {
  const sargaNum = Number(params.sarga);
  const data = Number.isInteger(sargaNum) && sargaNum >= 1
    ? getSargaDetail(params.kanda, sargaNum)
    : null;

  if (!data) {
    return (
      <div className="flex-1 flex flex-col">
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-12 text-center space-y-4">
          <h1 className="font-cinzel text-2xl font-bold text-maroon-900">Sarga Not Found</h1>
          <p className="font-serif text-maroon-800">
            The requested Kanda or Sarga does not exist in the local Valmiki Ramayana source.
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

  return (
    <div className="flex-1 flex flex-col">
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        <Suspense fallback={<div className="p-8 text-center font-serif text-maroon-800">Loading Shlokas...</div>}>
          <ShlokaDetailClient
            kanda={data.kanda}
            sargaNumber={data.sargaNumber}
            shlokas={data.shlokas}
            prevSarga={data.prevSarga}
            nextSarga={data.nextSarga}
          />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
