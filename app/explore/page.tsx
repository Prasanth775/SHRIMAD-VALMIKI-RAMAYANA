"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { BookOpen, Users, Compass, Search, GitCompare, Bookmark } from "lucide-react";

type Tab = "kanda" | "shloka" | "characters" | "incidents" | "search";

const KANDAS = [
  { num: 1, name: "Bala Kanda" },
  { num: 2, name: "Ayodhya Kanda" },
  { num: 3, name: "Aranya Kanda" },
  { num: 4, name: "Kishkindha Kanda" },
  { num: 5, name: "Sundara Kanda" },
  { num: 6, name: "Yuddha Kanda" },
  { num: 7, name: "Uttara Kanda" },
];

export default function ExplorePage() {
  const [tab, setTab] = useState<Tab>("kanda");
  const [showIast, setShowIast] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bookmarkMsg, setBookmarkMsg] = useState("");

  // Kanda/Sarga state
  const [selectedKanda, setSelectedKanda] = useState(5);
  const [sargaInput, setSargaInput] = useState(13);
  const [sargaData, setSargaData] = useState<{ incidents: any[]; verses: any[] } | null>(null);

  // Shloka lookup state
  const [shlokaKanda, setShlokaKanda] = useState(1);
  const [shlokaSarga, setShlokaSarga] = useState(22);
  const [shlokaNum, setShlokaNum] = useState(12);
  const [shlokaRecord, setShlokaRecord] = useState<any>(null);

  // Characters state
  const [characters, setCharacters] = useState<any[]>([]);
  const [selectedChar, setSelectedChar] = useState<any>(null);

  // Incidents & Comparison state
  const [incidents, setIncidents] = useState<any[]>([]);
  const [compareA, setCompareA] = useState("INC_001");
  const [compareB, setCompareB] = useState("INC_002");
  const [comparison, setComparison] = useState<any>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);

  useEffect(() => {
    try {
      const savedIast = localStorage.getItem("rgpt_show_iast");
      if (savedIast !== null) setShowIast(savedIast === "true");
    } catch {
      // ignore storage errors
    }
    loadKandaSarga(5, 13);
    loadCharacters();
    loadIncidents();
  }, []);

  function saveBookmark(item: { id: string; title: string; ref: string; sanskrit?: string }) {
    try {
      const raw = localStorage.getItem("rgpt_bookmarks");
      const list = raw ? JSON.parse(raw) : [];
      if (!list.some((x: any) => x.id === item.id)) {
        list.unshift({ ...item, savedAt: new Date().toISOString() });
        localStorage.setItem("rgpt_bookmarks", JSON.stringify(list.slice(0, 100)));
      }
      setBookmarkMsg(`Saved "${item.title}" to Bookmarks.`);
      setTimeout(() => setBookmarkMsg(""), 3000);
    } catch {
      setError("Could not save bookmark to browser storage.");
    }
  }

  async function loadKandaSarga(kNum: number, sNum: number) {
    setLoading(true);
    setError("");
    try {
      const kName = KANDAS.find((k) => k.num === kNum)?.name || "Sundara Kanda";
      const [incRes, shlRes] = await Promise.all([
        fetch(`/api/incidents?kanda=${encodeURIComponent(kName)}&sarga=${sNum}`),
        fetch(`/api/shlokas?kanda=${kNum}&sarga=${sNum}`),
      ]);
      const incJson = await incRes.json();
      const shlJson = await shlRes.json();
      if (!incRes.ok || !shlRes.ok) {
        setError(incJson.error || shlJson.error || "Failed to load Sarga.");
      } else {
        setSargaData({ incidents: incJson.incidents || [], verses: shlJson.shlokas || [] });
      }
    } catch {
      setError("Network error loading Kanda/Sarga.");
    } finally {
      setLoading(false);
    }
  }

  async function lookupShloka() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/shlokas?kanda=${shlokaKanda}&sarga=${shlokaSarga}&shloka=${shlokaNum}`);
      const json = await res.json();
      if (!res.ok) setError(json.error || "Shloka not found.");
      else setShlokaRecord(json.shloka);
    } catch {
      setError("Network error looking up Shloka.");
    } finally {
      setLoading(false);
    }
  }

  async function loadCharacters() {
    try {
      const res = await fetch("/api/characters");
      const json = await res.json();
      if (res.ok && json.characters) {
        setCharacters(json.characters);
        if (json.characters.length > 0) loadCharacterDetail(json.characters[0].name);
      }
    } catch {
      // handled on demand
    }
  }

  async function loadCharacterDetail(name: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/characters?name=${encodeURIComponent(name)}`);
      const json = await res.json();
      if (!res.ok) setError(json.error || "Character not found.");
      else setSelectedChar(json.character);
    } catch {
      setError("Network error loading character details.");
    } finally {
      setLoading(false);
    }
  }

  async function loadIncidents() {
    try {
      const res = await fetch("/api/incidents");
      const json = await res.json();
      if (res.ok && json.incidents) setIncidents(json.incidents);
    } catch {
      // handled on demand
    }
  }

  async function runCompare() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/incidents?compareA=${encodeURIComponent(compareA)}&compareB=${encodeURIComponent(compareB)}`);
      const json = await res.json();
      if (!res.ok) setError(json.error || "Comparison failed.");
      else setComparison(json.comparison);
    } catch {
      setError("Network error comparing incidents.");
    } finally {
      setLoading(false);
    }
  }

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/incidents?q=${encodeURIComponent(searchQuery.trim())}`);
      const json = await res.json();
      if (!res.ok) setError(json.error || "Search failed.");
      else setSearchResults(json.incidents || []);
    } catch {
      setError("Network error searching incidents.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream-50">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="font-cinzel text-3xl font-bold text-maroon-900">
              Valmiki Ramayana Scripture Explorer
            </h1>
            <p className="text-sm text-maroon-700 mt-1">
              Explore all 7 Kandas, Sargas, Shlokas, Characters, Relationships, and Chronological Incidents.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const next = !showIast;
                setShowIast(next);
                try { localStorage.setItem("rgpt_show_iast", String(next)); } catch {}
              }}
              className="px-3 py-1.5 rounded-lg border border-gold-500/40 bg-white text-xs font-semibold text-maroon-900 hover:bg-cream-100"
            >
              {showIast ? "Devanagari + IAST: ON" : "Devanagari Only"}
            </button>
            <Link href="/" className="px-3 py-1.5 rounded-lg bg-maroon-800 text-cream-50 text-xs font-semibold hover:bg-maroon-900">
              Back to AI Chat
            </Link>
          </div>
        </div>

        {/* Explorer Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-gold-500/20 pb-3 mb-6">
          {[
            { id: "kanda", label: "Kanda & Sarga", icon: BookOpen },
            { id: "shloka", label: "Shloka Lookup", icon: Compass },
            { id: "characters", label: "Characters & Relations", icon: Users },
            { id: "incidents", label: "Incidents & Compare", icon: GitCompare },
            { id: "search", label: "Advanced Search", icon: Search },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as Tab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                tab === id
                  ? "bg-maroon-800 text-cream-50 shadow-sm"
                  : "bg-white text-maroon-800 border border-gold-500/30 hover:bg-cream-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {bookmarkMsg && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
            {bookmarkMsg}
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-sm">
            {error}
          </div>
        )}
        {loading && <p className="text-sm text-maroon-700 mb-4">Loading verified scriptural data...</p>}

        {/* TAB 1: Kanda & Sarga Explorer */}
        {tab === "kanda" && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-xl border border-gold-500/25 shadow-sm flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-semibold text-maroon-700 mb-1">Kanda</label>
                <select
                  value={selectedKanda}
                  onChange={(e) => setSelectedKanda(Number(e.target.value))}
                  className="px-3 py-2 rounded-lg border border-gold-500/40 bg-cream-50 text-sm"
                >
                  {KANDAS.map((k) => (
                    <option key={k.num} value={k.num}>{k.num}. {k.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-maroon-700 mb-1">Sarga</label>
                <input
                  type="number"
                  min={1}
                  value={sargaInput}
                  onChange={(e) => setSargaInput(Number(e.target.value))}
                  className="w-24 px-3 py-2 rounded-lg border border-gold-500/40 bg-cream-50 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => loadKandaSarga(selectedKanda, sargaInput)}
                className="px-4 py-2 rounded-lg bg-maroon-800 text-cream-50 text-sm font-semibold hover:bg-maroon-900"
              >
                Explore Sarga
              </button>
            </div>

            {sargaData && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-5 rounded-xl border border-gold-500/25 shadow-sm">
                  <h2 className="font-cinzel text-lg font-bold text-maroon-900 mb-3">
                    Indexed Incidents ({sargaData.incidents.length})
                  </h2>
                  {sargaData.incidents.length === 0 ? (
                    <p className="text-sm text-maroon-600">No curated incident summary for this Sarga; direct verses are shown alongside.</p>
                  ) : (
                    <div className="space-y-3">
                      {sargaData.incidents.map((inc) => (
                        <div key={inc.incidentId} className="p-3 rounded-lg bg-cream-50 border border-gold-500/20">
                          <div className="flex justify-between items-start gap-2">
                            <h3 className="font-semibold text-maroon-900 text-sm">{inc.title}</h3>
                            <button
                              type="button"
                              onClick={() => saveBookmark({ id: inc.incidentId, title: inc.title, ref: inc.shlokaRange })}
                              className="text-gold-600 hover:text-maroon-900"
                              title="Bookmark incident"
                            >
                              <Bookmark className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-maroon-700 mt-1">{inc.mainEvent}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white p-5 rounded-xl border border-gold-500/25 shadow-sm max-h-[540px] overflow-y-auto">
                  <h2 className="font-cinzel text-lg font-bold text-maroon-900 mb-3">
                    Original Sanskrit Verses ({sargaData.verses.length})
                  </h2>
                  <div className="space-y-3">
                    {sargaData.verses.slice(0, 30).map((v) => (
                      <div key={v.recordId} className="p-3 rounded-lg bg-cream-50 border border-gold-500/20">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-bold text-gold-700">{v.recordId}</span>
                          <button
                            type="button"
                            onClick={() => saveBookmark({ id: v.recordId, title: `${v.kandaName} ${v.recordId}`, ref: v.recordId, sanskrit: v.devanagari })}
                            className="text-gold-600 hover:text-maroon-900"
                            title="Bookmark Shloka"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="font-sanskrit text-base text-maroon-900">{v.devanagari}</p>
                        {showIast && <p className="text-xs italic text-maroon-700 mt-1">{v.iast}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Shloka Explorer */}
        {tab === "shloka" && (
          <div className="bg-white p-6 rounded-xl border border-gold-500/25 shadow-sm space-y-5">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-semibold text-maroon-700 mb-1">Kanda (1-7)</label>
                <select value={shlokaKanda} onChange={(e) => setShlokaKanda(Number(e.target.value))} className="px-3 py-2 rounded-lg border border-gold-500/40 bg-cream-50 text-sm">
                  {KANDAS.map((k) => <option key={k.num} value={k.num}>{k.num}. {k.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-maroon-700 mb-1">Sarga</label>
                <input type="number" min={1} value={shlokaSarga} onChange={(e) => setShlokaSarga(Number(e.target.value))} className="w-24 px-3 py-2 rounded-lg border border-gold-500/40 bg-cream-50 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-maroon-700 mb-1">Shloka</label>
                <input type="number" min={1} value={shlokaNum} onChange={(e) => setShlokaNum(Number(e.target.value))} className="w-24 px-3 py-2 rounded-lg border border-gold-500/40 bg-cream-50 text-sm" />
              </div>
              <button type="button" onClick={lookupShloka} className="px-4 py-2 rounded-lg bg-maroon-800 text-cream-50 text-sm font-semibold hover:bg-maroon-900">
                Verify &amp; Fetch Shloka
              </button>
            </div>
            {shlokaRecord && (
              <div className="p-4 rounded-xl bg-cream-50 border border-gold-500/30 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-gold-700">
                    {shlokaRecord.kandaName} • Sarga {shlokaRecord.sarga} • Shloka {shlokaRecord.shloka} ({shlokaRecord.recordId})
                  </span>
                  <button
                    type="button"
                    onClick={() => saveBookmark({ id: shlokaRecord.recordId, title: `${shlokaRecord.kandaName} ${shlokaRecord.recordId}`, ref: shlokaRecord.recordId, sanskrit: shlokaRecord.devanagari })}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-maroon-800 hover:text-gold-600"
                  >
                    <Bookmark className="w-3.5 h-3.5" /> Bookmark
                  </button>
                </div>
                <p className="font-sanskrit text-lg text-maroon-900">{shlokaRecord.devanagari}</p>
                {showIast && <p className="text-sm italic text-maroon-700">{shlokaRecord.iast}</p>}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Character & Relationship Explorer */}
        {tab === "characters" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white p-4 rounded-xl border border-gold-500/25 shadow-sm max-h-[560px] overflow-y-auto space-y-2">
              <h2 className="font-cinzel text-lg font-bold text-maroon-900 mb-2">Characters ({characters.length})</h2>
              {characters.map((c) => (
                <button
                  key={c.characterId}
                  type="button"
                  onClick={() => loadCharacterDetail(c.name)}
                  className={`w-full text-left p-3 rounded-lg border text-sm transition ${
                    selectedChar?.name === c.name
                      ? "bg-maroon-800 text-cream-50 border-maroon-900"
                      : "bg-cream-50 text-maroon-900 border-gold-500/20 hover:bg-cream-100"
                  }`}
                >
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-xs opacity-80">{c.sanskritName}</div>
                </button>
              ))}
            </div>

            {selectedChar && (
              <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gold-500/25 shadow-sm space-y-4">
                <div>
                  <h2 className="font-cinzel text-2xl font-bold text-maroon-900">{selectedChar.name}</h2>
                  <p className="text-sm text-gold-700 font-semibold">{selectedChar.sanskritName} • {selectedChar.role}</p>
                  {selectedChar.aliasesAndTitles?.length > 0 && (
                    <p className="text-xs text-maroon-600 mt-1">Aliases: {selectedChar.aliasesAndTitles.join(", ")}</p>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3 rounded-lg bg-cream-50 border border-gold-500/20">
                    <h3 className="font-semibold text-maroon-900 mb-1">Family Relationships</h3>
                    <ul className="text-xs space-y-1 text-maroon-800">
                      {selectedChar.familyRelationships.map((r: any, i: number) => (
                        <li key={i}>• <strong>{r.relationType}:</strong> {r.characterName}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3 rounded-lg bg-cream-50 border border-gold-500/20">
                    <h3 className="font-semibold text-maroon-900 mb-1">Alliances &amp; Conflicts</h3>
                    <ul className="text-xs space-y-1 text-maroon-800">
                      {[...selectedChar.alliances, ...selectedChar.conflicts].slice(0, 8).map((r: any, i: number) => (
                        <li key={i}>• <strong>{r.relationType}:</strong> {r.characterName} ({r.sourceRef})</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-cream-50 border border-gold-500/20">
                  <h3 className="font-semibold text-maroon-900 text-sm mb-1">Kanda &amp; Sarga Presence</h3>
                  <p className="text-xs text-maroon-700">{selectedChar.kandaPresence.join(" • ")}</p>
                </div>
                <div className="p-3 rounded-lg bg-cream-50 border border-gold-500/20">
                  <h3 className="font-semibold text-maroon-900 text-sm mb-1">Related Incidents ({selectedChar.relatedEvents.length})</h3>
                  <ul className="text-xs space-y-1 text-maroon-800">
                    {selectedChar.relatedEvents.slice(0, 8).map((ev: any) => (
                      <li key={ev.id}>• <strong>{ev.id}</strong> ({ev.kanda}, Sarga {ev.sarga}): {ev.title}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Incidents & Comparison */}
        {tab === "incidents" && (
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-xl border border-gold-500/25 shadow-sm flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-semibold text-maroon-700 mb-1">Incident A</label>
                <select value={compareA} onChange={(e) => setCompareA(e.target.value)} className="px-3 py-2 rounded-lg border border-gold-500/40 bg-cream-50 text-sm max-w-xs">
                  {incidents.slice(0, 50).map((i) => <option key={i.incidentId} value={i.incidentId}>{i.incidentId}: {i.title}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-maroon-700 mb-1">Incident B</label>
                <select value={compareB} onChange={(e) => setCompareB(e.target.value)} className="px-3 py-2 rounded-lg border border-gold-500/40 bg-cream-50 text-sm max-w-xs">
                  {incidents.slice(0, 50).map((i) => <option key={i.incidentId} value={i.incidentId}>{i.incidentId}: {i.title}</option>)}
                </select>
              </div>
              <button type="button" onClick={runCompare} className="px-4 py-2 rounded-lg bg-maroon-800 text-cream-50 text-sm font-semibold hover:bg-maroon-900">
                Compare Incidents
              </button>
            </div>
            {comparison && (
              <div className="bg-white p-5 rounded-xl border border-gold-500/25 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-4">
                {[comparison.incidentA, comparison.incidentB].map((inc: any) => (
                  <div key={inc.incidentId} className="p-4 rounded-lg bg-cream-50 border border-gold-500/20">
                    <div className="text-xs font-bold text-gold-700">{inc.incidentId} • {inc.kanda} (Sarga {inc.sarga})</div>
                    <h3 className="font-semibold text-maroon-900 mt-1">{inc.title}</h3>
                    <p className="text-xs text-maroon-700 mt-2">{inc.mainEvent}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Advanced Search */}
        {tab === "search" && (
          <div className="space-y-4">
            <form onSubmit={runSearch} className="bg-white p-5 rounded-xl border border-gold-500/25 shadow-sm flex gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search incidents by character, situation, Kanda, or event..."
                className="flex-1 px-4 py-2 rounded-lg border border-gold-500/40 bg-cream-50 text-sm"
              />
              <button type="submit" className="px-5 py-2 rounded-lg bg-maroon-800 text-cream-50 text-sm font-semibold hover:bg-maroon-900">
                Search
              </button>
            </form>
            <div className="space-y-3">
              {searchResults.map((r) => (
                <div key={r.incidentId} className="bg-white p-4 rounded-xl border border-gold-500/25 shadow-sm">
                  <div className="text-xs font-bold text-gold-700">{r.incidentId} • {r.kanda} • {r.shlokaRange}</div>
                  <h3 className="font-semibold text-maroon-900 mt-1">{r.title}</h3>
                  <p className="text-xs text-maroon-700 mt-1">{r.mainEvent}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
