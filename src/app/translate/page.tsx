"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  RotateCcw,
  Search,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface Sentence {
  id: number;
  sentence_text: string;
}

interface SubmittedItem {
  sentence_id: number;
  sentence_text: string;
  translated_text: string;
}

interface StoredBatch {
  sentenceIds: number[];
  drafts: Record<number, string>;
  cursor: number;
  reviewMode: boolean;
}

const BATCH_SIZE = 5;

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function selectRandomBatch(
  allSentences: Sentence[],
  doneIds: Set<number>,
  skippedIds: Set<number>
): Sentence[] {
  const untranslated = allSentences.filter((s) => !doneIds.has(s.id));
  if (untranslated.length === 0) return [];

  const freshPool = untranslated.filter((s) => !skippedIds.has(s.id));
  if (freshPool.length >= BATCH_SIZE) {
    return shuffleArray(freshPool).slice(0, BATCH_SIZE);
  }

  const skippedPool = untranslated.filter((s) => skippedIds.has(s.id));
  return [
    ...shuffleArray(freshPool),
    ...shuffleArray(skippedPool).slice(0, BATCH_SIZE - freshPool.length),
  ];
}

export default function TranslatePage() {
  const router = useRouter();
  const supabase = createClient();

  const [profileId, setProfileId] = useState<string | null>(null);
  const [contributorId, setContributorId] = useState<string | null>(null);

  const [allSentences, setAllSentences] = useState<Sentence[]>([]);
  const [submitted, setSubmitted] = useState<SubmittedItem[]>([]);
  const [batch, setBatch] = useState<Sentence[]>([]);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [cursor, setCursor] = useState(0);
  const [reviewMode, setReviewMode] = useState(false);
  const [panelFilter, setPanelFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profileId || loading) return;
    const key = `kr_batch_${profileId}`;
    if (batch.length === 0) {
      localStorage.removeItem(key);
      return;
    }
    const payload: StoredBatch = {
      sentenceIds: batch.map((s) => s.id),
      drafts,
      cursor,
      reviewMode,
    };
    localStorage.setItem(key, JSON.stringify(payload));
  }, [profileId, batch, drafts, cursor, reviewMode, loading]);

  useEffect(() => {
    async function loadWorkspace() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("id, contributor_id")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile) {
        router.replace("/consent");
        return;
      }

      setProfileId(profile.id);
      setContributorId(profile.contributor_id);

      const [{ data: sentenceRows }, { data: userTranslations }] =
        await Promise.all([
          supabase
            .from("english_sentences")
            .select("id, sentence_text")
            .order("id", { ascending: true }),
          supabase
            .from("translations")
            .select("sentence_id, translated_text, created_at")
            .eq("profile_id", profile.id)
            .order("created_at", { ascending: false }),
        ]);

      const sentencesList = sentenceRows || [];
      const sentenceMap = new Map<number, string>(
        sentencesList.map((s) => [s.id, s.sentence_text])
      );

      const history: SubmittedItem[] = (userTranslations || []).map((t) => ({
        sentence_id: t.sentence_id,
        sentence_text:
          sentenceMap.get(t.sentence_id) || `Sentence #${t.sentence_id}`,
        translated_text: t.translated_text,
      }));

      const doneIds = new Set(history.map((h) => h.sentence_id));
      const skippedRaw = localStorage.getItem(`kr_skipped_${profile.id}`);
      const skippedIds = new Set<number>(
        skippedRaw ? JSON.parse(skippedRaw) : []
      );

      let initialBatch: Sentence[] = [];
      let initialDrafts: Record<number, string> = {};
      let initialCursor = 0;
      let initialReview = false;

      const savedBatchRaw = localStorage.getItem(`kr_batch_${profile.id}`);
      if (savedBatchRaw) {
        try {
          const parsed: StoredBatch = JSON.parse(savedBatchRaw);
          const restored = parsed.sentenceIds
            .filter((id) => !doneIds.has(id) && sentenceMap.has(id))
            .map((id) => ({ id, sentence_text: sentenceMap.get(id)! }));

          if (restored.length > 0) {
            initialBatch = restored;
            initialDrafts = parsed.drafts || {};
            initialCursor = Math.min(
              Math.max(0, parsed.cursor || 0),
              restored.length - 1
            );
            initialReview = Boolean(parsed.reviewMode);
          }
        } catch {
          localStorage.removeItem(`kr_batch_${profile.id}`);
        }
      }

      if (initialBatch.length === 0) {
        initialBatch = selectRandomBatch(sentencesList, doneIds, skippedIds);
      }

      setAllSentences(sentencesList);
      setSubmitted(history);
      setBatch(initialBatch);
      setDrafts(initialDrafts);
      setCursor(initialCursor);
      setReviewMode(initialReview);
      setLoading(false);
    }

    loadWorkspace();
  }, [router, supabase]);

  function updateDraft(sentenceId: number, value: string) {
    setDrafts((prev) => ({ ...prev, [sentenceId]: value }));
  }

  async function handleConfirmBatchSubmit() {
    if (!profileId || batch.length === 0 || submitting) return;

    setSubmitting(true);
    setError(null);
    setStatusBanner(null);

    const filledItems = batch
      .map((s) => ({
        sentence: s,
        text: (drafts[s.id] || "").trim(),
      }))
      .filter((item) => item.text.length > 0);

    const emptyIds = batch
      .filter((s) => !(drafts[s.id] || "").trim())
      .map((s) => s.id);

    if (filledItems.length > 0) {
      const rows = filledItems.map((item) => ({
        profile_id: profileId,
        sentence_id: item.sentence.id,
        translated_text: item.text,
      }));

      const { error: saveError } = await supabase
        .from("translations")
        .upsert(rows, { onConflict: "profile_id,sentence_id" });

      if (saveError) {
        setError(saveError.message);
        setSubmitting(false);
        return;
      }
    }

    const skippedKey = `kr_skipped_${profileId}`;
    const existingSkipped: number[] = JSON.parse(
      localStorage.getItem(skippedKey) || "[]"
    );
    const updatedSkipped = new Set<number>([...existingSkipped, ...emptyIds]);
    filledItems.forEach((item) => updatedSkipped.delete(item.sentence.id));
    localStorage.setItem(skippedKey, JSON.stringify([...updatedSkipped]));

    const newHistoryItems: SubmittedItem[] = filledItems.map((item) => ({
      sentence_id: item.sentence.id,
      sentence_text: item.sentence.sentence_text,
      translated_text: item.text,
    }));

    const nextSubmitted = [...newHistoryItems, ...submitted];
    const doneIds = new Set(nextSubmitted.map((h) => h.sentence_id));

    const untranslatedLeft = allSentences.filter((s) => !doneIds.has(s.id));
    if (
      untranslatedLeft.length > 0 &&
      untranslatedLeft.every((s) => updatedSkipped.has(s.id))
    ) {
      updatedSkipped.clear();
      localStorage.removeItem(skippedKey);
    }

    const nextBatch = selectRandomBatch(allSentences, doneIds, updatedSkipped);

    localStorage.removeItem(`kr_batch_${profileId}`);
    setSubmitted(nextSubmitted);
    setBatch(nextBatch);
    setDrafts({});
    setCursor(0);
    setReviewMode(false);
    setSubmitting(false);

    if (filledItems.length === 0) {
      setStatusBanner(
        "All items were left empty, so no translations were saved. Loaded a new batch."
      );
    } else {
      setStatusBanner(
        `Saved ${filledItems.length} translation${
          filledItems.length === 1 ? "" : "s"
        } to your profile. Loaded ${nextBatch.length} new sentence${
          nextBatch.length === 1 ? "" : "s"
        }.`
      );
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    sessionStorage.removeItem("kr_consent");
    router.replace("/");
  }

  const totalCount = allSentences.length;
  const completedCount = submitted.length;
  const progressPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const currentSentence = batch[cursor];
  const filledInBatchCount = batch.filter(
    (s) => (drafts[s.id] || "").trim().length > 0
  ).length;

  const filteredSubmitted = submitted.filter((item) => {
    const q = panelFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      String(item.sentence_id).includes(q) ||
      item.sentence_text.toLowerCase().includes(q) ||
      item.translated_text.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen w-full flex flex-col bg-white text-[#111111]">
      {/* Full-Width Top Navigation Bar */}
      <header className="w-full border-b border-[#E6E6E4] bg-white">
        <div className="w-full px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-mono text-xs uppercase tracking-widest font-medium text-[#111111]"
            >
              Kocha Rabha Corpus
            </Link>
            <span className="text-[#D4D4D0] font-mono text-xs">/</span>
            <span className="font-mono text-xs text-[#666666]">
              {completedCount} of {totalCount} Saved
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-[#444444] hover:text-[#111111]"
            >
              <User size={13} />
              <span>Profile &amp; History</span>
            </Link>
            {contributorId && (
              <Link
                href="/account"
                title="View Contributor Profile"
                className="font-mono text-xs px-2.5 py-1 border border-[#E6E6E4] hover:border-[#111111] text-[#444444] transition-colors"
              >
                {contributorId}
              </Link>
            )}
            <button
              onClick={handleSignOut}
              className="font-mono text-xs text-[#666666] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Overall Corpus Progress Hairline */}
      <div className="w-full h-[2px] bg-[#EFEFED]">
        <div
          className="h-full bg-[#111111] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Full-Screen 2-Panel Split Workspace */}
      <div className="flex-1 w-full grid grid-cols-1 lg:grid-cols-[1fr_440px] xl:grid-cols-[1fr_500px]">
        {/* LEFT PANEL: Active 5-Sentence Translation Workspace */}
        <main className="w-full px-6 lg:px-12 py-10 flex flex-col justify-between">
          <div>
            {statusBanner && (
              <div className="mb-8 border border-[#111111] bg-[#F7F7F5] px-4 py-3 flex items-center justify-between gap-4 text-xs">
                <span>{statusBanner}</span>
                <button
                  type="button"
                  onClick={() => setStatusBanner(null)}
                  className="font-mono uppercase text-[#666666] hover:text-[#111111] cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {loading ? (
              <p className="font-mono text-xs uppercase tracking-widest text-[#777777] py-16">
                Selecting 5 random sentences...
              </p>
            ) : batch.length === 0 ? (
              <div className="border border-[#E6E6E4] p-10">
                <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-3">
                  Corpus Complete
                </p>
                <h1 className="font-serif text-3xl font-normal mb-3">
                  Thank you for your contribution.
                </h1>
                <p className="text-sm text-[#555555] mb-6">
                  All {totalCount} available English sentences have been
                  completed for profile{" "}
                  <span className="font-mono text-[#111111]">
                    {contributorId}
                  </span>
                  .
                </p>
                <Link
                  href="/account"
                  className="inline-block bg-[#111111] text-white px-5 py-2.5 text-xs font-mono uppercase tracking-wider"
                >
                  Review Your Profile &amp; All Translations
                </Link>
              </div>
            ) : (
              <div>
                {/* 5-Sentence Batch Slot Bar */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#E6E6E4]">
                  <div className="flex flex-wrap items-center gap-2">
                    {batch.map((item, idx) => {
                      const hasText = (drafts[item.id] || "").trim().length > 0;
                      const isActive = !reviewMode && cursor === idx;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setReviewMode(false);
                            setCursor(idx);
                          }}
                          className={`px-3.5 py-1.5 font-mono text-xs border transition-colors cursor-pointer flex items-center gap-1.5 ${
                            isActive
                              ? "border-[#111111] bg-[#111111] text-white"
                              : hasText
                              ? "border-[#111111] bg-white text-[#111111]"
                              : "border-[#D4D4D0] bg-white text-[#777777] hover:border-[#111111]"
                          }`}
                        >
                          <span>{String(idx + 1).padStart(2, "0")}</span>
                          {hasText && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isActive ? "bg-white" : "bg-[#111111]"
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setReviewMode(true)}
                      className={`px-3.5 py-1.5 font-mono text-xs border transition-colors cursor-pointer ${
                        reviewMode
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "border-[#D4D4D0] bg-white text-[#555555] hover:border-[#111111]"
                      }`}
                    >
                      REVIEW ({filledInBatchCount}/{batch.length})
                    </button>
                  </div>

                  <span className="font-mono text-xs text-[#666666]">
                    {reviewMode
                      ? "CONFIRM BATCH"
                      : `ITEM ${cursor + 1} OF ${batch.length}`}
                  </span>
                </div>

                {!reviewMode && currentSentence ? (
                  <div>
                    <div className="flex items-center justify-between font-mono text-xs text-[#666666] mb-6">
                      <span>
                        SENTENCE ID #{String(currentSentence.id).padStart(3, "0")}
                      </span>
                      <span>
                        {filledInBatchCount} of {batch.length} filled in this
                        batch
                      </span>
                    </div>

                    <div className="border-l-2 border-[#111111] pl-6 py-1 mb-8">
                      <p className="font-mono text-[11px] uppercase tracking-widest text-[#777777] mb-2">
                        English Source
                      </p>
                      <p className="font-serif text-2xl sm:text-3xl lg:text-4xl leading-snug text-[#111111]">
                        {currentSentence.sentence_text}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block font-mono text-xs uppercase tracking-wider text-[#444444]">
                          Kocha Rabha Translation
                        </label>
                        {(drafts[currentSentence.id] || "").length > 0 && (
                          <button
                            type="button"
                            onClick={() => updateDraft(currentSentence.id, "")}
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#777777] hover:text-[#111111] cursor-pointer"
                          >
                            <RotateCcw size={12} />
                            Clear (leave empty)
                          </button>
                        )}
                      </div>

                      <textarea
                        rows={5}
                        value={drafts[currentSentence.id] || ""}
                        onChange={(e) =>
                          updateDraft(currentSentence.id, e.target.value)
                        }
                        placeholder="Type your translation here, or leave empty if you cannot translate this sentence..."
                        className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none p-4 text-base leading-relaxed resize-none bg-white"
                      />

                      <p className="text-xs text-[#666666]">
                        Leave empty if unsure &mdash; empty fields are skipped
                        and will not be saved as translations. Use Previous /
                        Next to edit any of the {batch.length} sentences before
                        submitting.
                      </p>
                    </div>

                    {/* Previous & Next Buttons */}
                    <div className="flex items-center justify-between pt-8 mt-8 border-t border-[#E6E6E4]">
                      <button
                        type="button"
                        disabled={cursor === 0}
                        onClick={() => setCursor((c) => Math.max(0, c - 1))}
                        className="inline-flex items-center gap-2 border border-[#D4D4D0] px-5 py-2.5 text-sm text-[#111111] hover:border-[#111111] disabled:opacity-35 disabled:hover:border-[#D4D4D0] transition-colors cursor-pointer"
                      >
                        <ArrowLeft size={15} />
                        <span>Previous</span>
                      </button>

                      {cursor < batch.length - 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setCursor((c) => Math.min(batch.length - 1, c + 1))
                          }
                          className="inline-flex items-center gap-2 bg-[#111111] text-white px-6 py-2.5 text-sm font-medium hover:bg-[#2A2A2A] transition-colors cursor-pointer"
                        >
                          <span>Next</span>
                          <ArrowRight size={15} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setReviewMode(true)}
                          className="inline-flex items-center gap-2 bg-[#111111] text-white px-6 py-2.5 text-sm font-medium hover:bg-[#2A2A2A] transition-colors cursor-pointer"
                        >
                          <span>Review &amp; Confirm All {batch.length}</span>
                          <ArrowRight size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Batch Review & Confirmation Screen */
                  <div>
                    <div className="mb-8">
                      <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-2">
                        Final Batch Confirmation
                      </p>
                      <h1 className="font-serif text-2xl sm:text-3xl font-normal mb-2">
                        Review your {batch.length} sentences before submitting
                      </h1>
                      <p className="text-sm text-[#555555]">
                        Only filled translations ({filledInBatchCount} of{" "}
                        {batch.length}) will be saved to your profile. Empty
                        items will be ignored.
                      </p>
                    </div>

                    <div className="divide-y divide-[#E6E6E4] border-y border-[#E6E6E4] mb-8">
                      {batch.map((item, idx) => {
                        const value = (drafts[item.id] || "").trim();
                        return (
                          <div key={item.id} className="py-5">
                            <div className="flex items-center justify-between gap-4 mb-2">
                              <div className="flex items-center gap-3 font-mono text-xs">
                                <span className="text-[#111111] font-medium">
                                  {String(idx + 1).padStart(2, "0")}
                                </span>
                                <span className="text-[#777777]">
                                  SENTENCE ID #{String(item.id).padStart(3, "0")}
                                </span>
                                {value ? (
                                  <span className="px-2 py-0.5 bg-[#111111] text-white text-[10px]">
                                    WILL SAVE
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 border border-[#D4D4D0] text-[#777777] text-[10px]">
                                    EMPTY &mdash; IGNORED
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setCursor(idx);
                                  setReviewMode(false);
                                }}
                                className="font-mono text-xs underline underline-offset-4 text-[#555555] hover:text-[#111111] cursor-pointer"
                              >
                                Edit
                              </button>
                            </div>

                            <p className="font-serif text-base text-[#444444] mb-2">
                              {item.sentence_text}
                            </p>

                            {value ? (
                              <p className="text-base font-medium text-[#111111] bg-[#FAFAF9] border-l-2 border-[#111111] px-3.5 py-2">
                                {value}
                              </p>
                            ) : (
                              <p className="text-xs font-mono text-[#888888] italic">
                                Left empty (will not be recorded as a
                                translation)
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {error && (
                      <p className="text-xs text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 mb-6">
                        {error}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setCursor(batch.length - 1);
                          setReviewMode(false);
                        }}
                        className="inline-flex items-center gap-2 border border-[#D4D4D0] px-5 py-3 text-sm text-[#111111] hover:border-[#111111] transition-colors cursor-pointer"
                      >
                        <ArrowLeft size={15} />
                        <span>Back to Edit</span>
                      </button>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleConfirmBatchSubmit}
                        className="inline-flex items-center gap-2 bg-[#111111] text-white px-7 py-3 text-sm font-medium hover:bg-[#2A2A2A] disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <Check size={16} />
                        <span>
                          {submitting
                            ? "Saving to Database..."
                            : filledInBatchCount > 0
                            ? `Confirm & Submit (${filledInBatchCount} Translation${
                                filledInBatchCount === 1 ? "" : "s"
                              })`
                            : "Skip Batch & Load 5 New Sentences"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* RIGHT PANEL: Persistent Side Panel Showing All Translations by This Profile */}
        <aside className="w-full border-t lg:border-t-0 lg:border-l border-[#E6E6E4] bg-[#FAFAF9] flex flex-col lg:max-h-[calc(100vh-55px)] lg:sticky lg:top-0">
          <div className="px-6 py-5 border-b border-[#E6E6E4] bg-white">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider font-medium text-[#111111]">
                  Your Translations ({submitted.length})
                </p>
                <p className="text-xs text-[#666666] mt-0.5">
                  Recorded under {contributorId || "your profile"}
                </p>
              </div>
              <Link
                href="/account"
                className="font-mono text-[11px] underline underline-offset-4 text-[#555555] hover:text-[#111111]"
              >
                Full Profile
              </Link>
            </div>

            {submitted.length > 0 && (
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#888888]"
                />
                <input
                  type="text"
                  value={panelFilter}
                  onChange={(e) => setPanelFilter(e.target.value)}
                  placeholder="Filter by ID or text..."
                  className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none pl-8 pr-3 py-1.5 text-xs bg-[#FAFAF9]"
                />
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            {loading ? (
              <p className="font-mono text-xs text-[#888888] py-8">
                Loading history...
              </p>
            ) : submitted.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-[#D4D4D0] px-4 my-4">
                <p className="font-mono text-xs uppercase tracking-wider text-[#666666] mb-1.5">
                  No Translations Saved Yet
                </p>
                <p className="text-xs text-[#777777] leading-relaxed">
                  Complete your 5-sentence batch on the left and click Confirm
                  &amp; Submit. Every saved sentence will appear here
                  automatically.
                </p>
              </div>
            ) : filteredSubmitted.length === 0 ? (
              <p className="text-xs text-[#777777] py-6">
                No saved translations match &ldquo;{panelFilter}&rdquo;.
              </p>
            ) : (
              <div className="divide-y divide-[#E6E6E4]">
                {filteredSubmitted.map((item) => (
                  <div key={item.sentence_id} className="py-4">
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#777777] mb-1">
                      <span>
                        ID #{String(item.sentence_id).padStart(3, "0")}
                      </span>
                      <span>SAVED</span>
                    </div>
                    <p className="font-serif text-sm text-[#555555] mb-1.5">
                      {item.sentence_text}
                    </p>
                    <p className="text-sm font-medium text-[#111111] bg-white border border-[#E6E6E4] px-3 py-2">
                      {item.translated_text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}