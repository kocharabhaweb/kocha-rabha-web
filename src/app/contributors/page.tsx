"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { RELATED_LANGUAGES } from "@/lib/constants";

interface ContributorEntry {
  contributor_id: string;
  credit_name: string | null;
  is_kocha_rabha_mother_tongue: boolean;
  related_languages: string[];
  translation_count: number;
  sample_sentence_id: number;
  sample_english_sentence: string;
  sample_translation: string;
}

interface ContributorTranslation {
  translation_id: number;
  sentence_id: number;
  english_sentence: string;
  kocha_rabha_translation: string;
  created_at: string;
}

const LANGUAGE_FILTERS = ["All Languages", "Kocha Rabha", ...RELATED_LANGUAGES];

export default function ContributorsPage() {
  const supabase = createClient();

  const [contributors, setContributors] = useState<ContributorEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedLanguage, setSelectedLanguage] = useState<string>("All Languages");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Active contributor selected to view all their translations
  const [activeContributor, setActiveContributor] =
    useState<ContributorEntry | null>(null);
  const [contributorItems, setContributorItems] = useState<
    ContributorTranslation[]
  >([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [detailFilter, setDetailFilter] = useState("");

  useEffect(() => {
    async function loadDirectory() {
      const { data } = await supabase.rpc("get_contributors_directory");
      if (Array.isArray(data)) {
        setContributors(data as ContributorEntry[]);
      }
      setLoading(false);
    }
    loadDirectory();
  }, [supabase]);

  async function handleInspectContributor(entry: ContributorEntry) {
    setActiveContributor(entry);
    setDetailFilter("");
    setLoadingItems(true);

    const { data } = await supabase.rpc("get_contributor_translations", {
      target_contributor_id: entry.contributor_id,
    });

    setContributorItems(
      Array.isArray(data) ? (data as ContributorTranslation[]) : []
    );
    setLoadingItems(false);
  }

  function matchesLanguage(entry: ContributorEntry, lang: string): boolean {
    if (lang === "All Languages") return true;
    if (lang === "Kocha Rabha") {
      // Primary survey target language (all contributors contribute Kocha Rabha; badge distinguishes mother tongue)
      return true;
    }
    return (entry.related_languages || []).includes(lang);
  }

  const filteredContributors = contributors.filter((entry) => {
    if (!matchesLanguage(entry, selectedLanguage)) return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;

    return (
      entry.contributor_id.toLowerCase().includes(q) ||
      (entry.credit_name && entry.credit_name.toLowerCase().includes(q)) ||
      entry.sample_english_sentence.toLowerCase().includes(q) ||
      entry.sample_translation.toLowerCase().includes(q) ||
      (entry.related_languages || []).some((l) => l.toLowerCase().includes(q))
    );
  });

  const filteredDetailItems = contributorItems.filter((item) => {
    const q = detailFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      String(item.sentence_id).includes(q) ||
      item.english_sentence.toLowerCase().includes(q) ||
      item.kocha_rabha_translation.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen w-full flex flex-col bg-white text-[#111111]">
      {/* Full-Width Top Navigation */}
      <header className="w-full border-b border-[#E6E6E4] bg-white">
        <div className="w-full px-6 lg:px-12 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="font-mono text-xs uppercase tracking-widest font-medium text-[#111111]"
            >
              Kocha Rabha Corpus
            </Link>
            <span className="text-[#D4D4D0] font-mono text-xs">/</span>
            <span className="font-mono text-xs text-[#111111]">
              Contributors Directory
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-mono text-xs text-[#666666] hover:text-[#111111]"
            >
              Home
            </Link>
            <Link
              href="/login"
              className="bg-[#111111] text-white px-4 py-2 text-xs font-mono uppercase tracking-wider hover:bg-[#2A2A2A] transition-colors"
            >
              Contribute
            </Link>
          </div>
        </div>
      </header>

      {/* Filter & Language Selector Bar */}
      <section className="w-full px-6 lg:px-12 py-8 border-b border-[#E6E6E4] bg-[#FAFAF9]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-2">
              Community Archive
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight">
              Contributors &amp; Sample Translations
            </h1>
            <p className="text-sm text-[#555555] mt-2">
              Filter by language variety to inspect each contributor&apos;s
              sample entry and open their full translation record.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#666666] mb-1">
                Filter by Language
              </label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="w-full sm:w-72 border border-[#D4D4D0] focus:border-[#111111] outline-none px-3 py-2 text-xs bg-white"
              >
                {LANGUAGE_FILTERS.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#666666] mb-1">
                Search Contributor or Text
              </label>
              <div className="relative w-full sm:w-64">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#888888]"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ID, name, or sentence..."
                  className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none pl-8 pr-3 py-2 text-xs bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split View: Contributors List (Left) + Selected Contributor Translations (Right) */}
      <div
        className={`flex-1 w-full grid grid-cols-1 ${
          activeContributor
            ? "lg:grid-cols-[1fr_500px] xl:grid-cols-[1fr_560px]"
            : "grid-cols-1"
        }`}
      >
        {/* Contributors List with 1 Sample Translation Each */}
        <main className="w-full px-6 lg:px-12 py-10">
          <div className="flex items-center justify-between font-mono text-xs text-[#666666] mb-6">
            <span>
              SHOWING {filteredContributors.length} CONTRIBUTOR
              {filteredContributors.length === 1 ? "" : "S"}
              {selectedLanguage !== "All Languages"
                ? ` — ${selectedLanguage.toUpperCase()}`
                : ""}
            </span>
            {selectedLanguage !== "All Languages" && (
              <button
                type="button"
                onClick={() => setSelectedLanguage("All Languages")}
                className="underline underline-offset-4 hover:text-[#111111] cursor-pointer"
              >
                Reset filter
              </button>
            )}
          </div>

          {loading ? (
            <p className="font-mono text-xs uppercase tracking-widest text-[#777777] py-12">
              Loading contributors...
            </p>
          ) : filteredContributors.length === 0 ? (
            <div className="border border-[#E6E6E4] p-10 text-sm text-[#555555]">
              {contributors.length === 0
                ? "No contributors have published translations yet."
                : `No contributors found for "${selectedLanguage}".`}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredContributors.map((entry) => {
                const isSelected =
                  activeContributor?.contributor_id === entry.contributor_id;
                return (
                  <article
                    key={entry.contributor_id}
                    className={`border p-6 flex flex-col justify-between transition-colors ${
                      isSelected
                        ? "border-[#111111] bg-[#FAFAF9]"
                        : "border-[#E6E6E4] bg-white hover:border-[#111111]"
                    }`}
                  >
                    <div>
                      {/* Contributor Identity Header */}
                      <div className="flex items-start justify-between gap-4 pb-4 mb-4 border-b border-[#E6E6E4]">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-base font-medium text-[#111111]">
                              {entry.contributor_id}
                            </span>
                            {entry.credit_name && (
                              <span className="text-sm text-[#444444]">
                                ({entry.credit_name})
                              </span>
                            )}
                          </div>
                          <p className="font-mono text-[11px] text-[#777777] mt-0.5">
                            {entry.translation_count} translation
                            {entry.translation_count === 1 ? "" : "s"} recorded
                          </p>
                        </div>

                        <span className="font-mono text-[11px] px-2.5 py-1 border border-[#D4D4D0] bg-white text-[#222222] shrink-0">
                          {entry.is_kocha_rabha_mother_tongue
                            ? "Kocha Rabha (L1)"
                            : "Kocha Rabha"}
                        </span>
                      </div>

                      {/* Related Languages Spoken */}
                      {entry.related_languages &&
                        entry.related_languages.length > 0 && (
                          <div className="mb-5">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#888888] mb-1.5">
                              Other Varieties Spoken
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {entry.related_languages.slice(0, 4).map((lang) => (
                                <button
                                  key={lang}
                                  type="button"
                                  onClick={() => setSelectedLanguage(lang)}
                                  className="text-[11px] px-2 py-0.5 border border-[#E6E6E4] hover:border-[#111111] text-[#444444] bg-[#FAFAF9] cursor-pointer"
                                >
                                  {lang}
                                </button>
                              ))}
                              {entry.related_languages.length > 4 && (
                                <span className="text-[11px] px-2 py-0.5 text-[#777777] font-mono">
                                  +{entry.related_languages.length - 4} more
                                </span>
                              )}
                            </div>
                          </div>
                        )}

                      {/* Sample of 1 Translation */}
                      <div className="border-l-2 border-[#111111] pl-4 py-1 mb-6">
                        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#777777] mb-1">
                          <span>Sample Translation</span>
                          <span>
                            ID #{String(entry.sample_sentence_id).padStart(3, "0")}
                          </span>
                        </div>
                        <p className="font-serif text-sm text-[#555555] mb-1.5">
                          &ldquo;{entry.sample_english_sentence}&rdquo;
                        </p>
                        <p className="text-sm font-medium text-[#111111]">
                          {entry.sample_translation}
                        </p>
                      </div>
                    </div>

                    {/* Action Button to Open Full Translations */}
                    <button
                      type="button"
                      onClick={() => handleInspectContributor(entry)}
                      className={`w-full inline-flex items-center justify-between px-4 py-2.5 text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                        isSelected
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "border-[#111111] bg-white text-[#111111] hover:bg-[#111111] hover:text-white"
                      }`}
                    >
                      <span>
                        View All {entry.translation_count} Translation
                        {entry.translation_count === 1 ? "" : "s"}
                      </span>
                      <ArrowRight size={14} />
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </main>

        {/* Right-Hand Panel: Selected Contributor's Full Translations */}
        {activeContributor && (
          <aside className="w-full border-t lg:border-t-0 lg:border-l border-[#E6E6E4] bg-[#FAFAF9] flex flex-col lg:max-h-[calc(100vh-57px)] lg:sticky lg:top-0">
            <div className="px-6 py-5 border-b border-[#E6E6E4] bg-white">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#777777]">
                    Contributor Corpus
                  </p>
                  <h2 className="font-mono text-lg font-medium text-[#111111]">
                    {activeContributor.contributor_id}
                    {activeContributor.credit_name
                      ? ` — ${activeContributor.credit_name}`
                      : ""}
                  </h2>
                  <p className="text-xs text-[#666666] mt-0.5">
                    {selectedLanguage === "All Languages"
                      ? "Showing all recorded translations"
                      : `Filtered context: ${selectedLanguage}`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveContributor(null)}
                  aria-label="Close panel"
                  className="p-1.5 border border-[#D4D4D0] hover:border-[#111111] text-[#555555] hover:text-[#111111] cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#888888]"
                />
                <input
                  type="text"
                  value={detailFilter}
                  onChange={(e) => setDetailFilter(e.target.value)}
                  placeholder="Search this contributor's sentences..."
                  className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none pl-8 pr-3 py-1.5 text-xs bg-[#FAFAF9]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {loadingItems ? (
                <p className="font-mono text-xs text-[#777777] py-8">
                  Loading translations...
                </p>
              ) : filteredDetailItems.length === 0 ? (
                <p className="text-xs text-[#777777] py-6">
                  No translations match your search.
                </p>
              ) : (
                <div className="divide-y divide-[#E6E6E4]">
                  {filteredDetailItems.map((item) => (
                    <div key={item.translation_id} className="py-4">
                      <div className="font-mono text-[11px] text-[#777777] mb-1">
                        SENTENCE ID #{String(item.sentence_id).padStart(3, "0")}
                      </div>
                      <p className="font-serif text-sm text-[#444444] mb-1.5">
                        {item.english_sentence}
                      </p>
                      <p className="text-sm font-medium text-[#111111] bg-white border border-[#E6E6E4] px-3 py-2">
                        {item.kocha_rabha_translation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}