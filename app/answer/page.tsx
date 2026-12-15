"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AnswerSection } from "@/components/AnswerSection";
import { Phase3AnswerView } from "@/components/Phase3AnswerView";
import { Footer } from "@/components/Footer";
import { RamayanaAnswer } from "@/lib/validation";
import { Phase3Answer } from "@/lib/phase3/types";
import { Loader2 } from "lucide-react";

function AnswerContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [answer, setAnswer] = useState<RamayanaAnswer | null>(null);
  const [phase3Answer, setPhase3Answer] = useState<Phase3Answer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const queryParam = searchParams.get("q") || searchParams.get("question");

  useEffect(() => {
    if (!queryParam) {
      setLoading(false);
      return;
    }

    const fetchAnswer = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: queryParam }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load answer");
        }
        setAnswer(data.answer);
        setPhase3Answer(data.phase3Answer || null);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    fetchAnswer();
  }, [queryParam]);

  return (
    <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {loading && (
        <div className="py-24 text-center">
          <Loader2 className="w-10 h-10 animate-spin text-gold-600 mx-auto mb-4" />
          <p className="font-serif text-lg text-maroon-800">
            Consulting the Valmiki Ramayana dataset...
          </p>
        </div>
      )}

      {error && (
        <div className="my-12 p-6 rounded-3xl bg-red-50 border border-red-300 text-center max-w-xl mx-auto">
          <p className="font-serif text-red-900 mb-4">{error}</p>
          <button
            onClick={() => router.push("/")}
            className="px-5 py-2 rounded-full bg-maroon-800 text-cream-50 font-serif text-sm"
          >
            Back to Home
          </button>
        </div>
      )}

      {!loading && !error && phase3Answer && (
        <Phase3AnswerView
          phase3={phase3Answer}
          onAskAnother={() => router.push("/")}
        />
      )}

      {!loading && !error && !phase3Answer && answer && (
        <AnswerSection
          answer={answer}
          onAskAnother={() => router.push("/")}
        />
      )}

      {!loading && !queryParam && (
        <div className="text-center py-20">
          <p className="font-serif text-lg text-maroon-800 mb-4">
            No question provided in the query URL.
          </p>
          <button
            onClick={() => router.push("/")}
            className="px-6 py-2.5 rounded-full bg-maroon-800 hover:bg-maroon-900 text-cream-50 font-serif text-sm shadow"
          >
            Ask a Ramayana Question
          </button>
        </div>
      )}
    </main>
  );
}

export default function AnswerPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Suspense
        fallback={
          <div className="py-24 text-center">
            <Loader2 className="w-10 h-10 animate-spin text-gold-600 mx-auto mb-4" />
            <p className="font-serif text-lg text-maroon-800">Loading sacred wisdom...</p>
          </div>
        }
      >
        <AnswerContent />
      </Suspense>
      <Footer />
    </div>
  );
}
