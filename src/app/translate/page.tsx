"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

export default function TranslatePage() {
  const router = useRouter();
  const supabase = createClient();

  const [profileId, setProfileId] = useState<string | null>(null);
  const [contributorId, setContributorId] = useState<string | null>(null);
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [submitted, setSubmitted] = useState<SubmittedItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [index, setIndex] = useState(0);
  const [translation, setTranslation] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

      const [{ data: allSentences }, { data: userTranslations }] =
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

      const sentenceMap = new Map<number, string>(
        (allSentences || []).map((s) => [s.id, s.sentence_text])
      );

      const history: SubmittedItem[] = (userTranslations || []).map((t) => ({
        sentence_id: t.sentence_id,
        sentence_text:
          sentenceMap.get(t.sentence_id) || `Sentence #${t.sentence_id}`,
        translated_text: t.translated_text,
      }));

      const doneIds = new Set(history.map((h) => h.sentence_id));
      const pending = (allSentences || []).filter((s) => !doneIds.has(s.id));

      setTotalCount((allSentences || []).length);
      setSubmitted(history);
      setSentences(pending);
      setLoading(false);
    }

    loadWorkspace();
  }, [router, supabase]);

  const currentSentence = sentences[index];

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!profileId || !currentSentence || !translation.trim() || submitting) {
        return;
      }

      setSubmitting(true);
      setError(null);

      const cleanText = translation.trim();

      const { error: insertError } = await supabase
        .from("translations")
        .insert({
          profile_id: profileId,
          sentence_id: currentSentence.id,
          translated_text: cleanText,
        });

      if (insertError) {
        setError(insertError.message);
        setSubmitting(false);
        return;
      }

      setSubmitted((prev) => [
        {
          sentence_id: currentSentence.id,
          sentence_text: currentSentence.sentence_text,
          translated_text: cleanText,
        },
        ...prev,
      ]);
      setSentences((prev) => prev.filter((_, i) => i !== index));
      setIndex((prev) => (prev >= sentences.length - 1 ? 0 : prev));
      setTranslation("");
      setSubmitting(false);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 1800);
    },
    [
      profileId,
      currentSentence,
      translation,
      submitting,
      supabase,
      index,
      sentences.length,
    ]
  );

  function handleSkip() {
    if (sentences.length <= 1) return;
    setTranslation("");
    setIndex((prev) => (prev + 1) % sentences.length);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    sessionStorage.removeItem("kr_consent");
    router.replace("/");
  }

  const completedCount = submitted.length;
  const progressPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[#E6E6E4] bg-white">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-mono text-xs uppercase tracking-widest font-medium text-[#111111]"
            >
              Kocha Rabha Corpus
            </Link>
            <span className="text-[#D4D4D0] font-mono text-xs">/</span>
            <span className="font-mono text-xs text-[#666666]">
              Translation Workspace
            </span>
          </div>

          <div className="flex items-center gap-4">
            {contributorId && (
              <span className="font-mono text-xs px-2.5 py-1 border border-[#E6E6E4] text-[#444444]">
                {contributorId}
              </span>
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

      <div className="w-full h-[2px] bg-[#EFEFED]">
        <div
          className="h-full bg-[#111111] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-14 flex flex-col justify-center">
        {loading ? (
          <p className="font-mono text-xs uppercase tracking-widest text-[#777777]">
            Loading corpus...
          </p>
        ) : !currentSentence ? (
          <div className="border border-[#E6E6E4] p-10">
            <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-3">
              Corpus Complete
            </p>
            <h1 className="font-serif text-3xl font-normal mb-3">
              Thank you for your contribution.
            </h1>
            <p className="text-sm text-[#555555]">
              You have translated all {totalCount} available English sentences
              under Contributor ID{" "}
              <span className="font-mono text-[#111111]">{contributorId}</span>.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between font-mono text-xs text-[#666666] mb-8">
              <span>SENTENCE #{currentSentence.id}</span>
              <span>
                {completedCount} / {totalCount} COMPLETED
              </span>
            </div>

            <div className="border-l-2 border-[#111111] pl-6 py-1 mb-10">
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#777777] mb-2">
                English Source
              </p>
              <p className="font-serif text-2xl sm:text-3xl leading-snug text-[#111111]">
                {currentSentence.sentence_text}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-mono text-xs uppercase tracking-wider text-[#444444] mb-2">
                  Your Translation
                </label>
                <textarea
                  rows={4}
                  required
                  value={translation}
                  onChange={(e) => setTranslation(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                      handleSubmit();
                    }
                  }}
                  placeholder="Type your Kocha Rabha translation here..."
                  className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none p-4 text-base leading-relaxed resize-none bg-white"
                />
              </div>

              {error && (
                <p className="text-xs text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-4">
                  <button
                    type="submit"
                    disabled={submitting || !translation.trim()}
                    className="bg-[#111111] text-white px-7 py-3 text-sm font-medium hover:bg-[#2A2A2A] disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {submitting ? "Submitting..." : "Submit"}
                  </button>

                  {sentences.length > 1 && (
                    <button
                      type="button"
                      onClick={handleSkip}
                      className="text-sm text-[#666666] hover:text-[#111111] px-3 py-3 cursor-pointer"
                    >
                      Skip
                    </button>
                  )}
                </div>

                <span className="font-mono text-xs text-[#777777]">
                  {savedToast ? "Saved" : "Ctrl + Enter to submit"}
                </span>
              </div>
            </form>
          </div>
        )}

        {!loading && submitted.length > 0 && (
          <section className="mt-16 pt-10 border-t border-[#E6E6E4]">
            <h2 className="font-mono text-xs uppercase tracking-wider text-[#555555] mb-6">
              Your Submitted Translations ({submitted.length})
            </h2>
            <div className="divide-y divide-[#E6E6E4] border-y border-[#E6E6E4]">
              {submitted.map((item) => (
                <div key={item.sentence_id} className="py-4">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#777777] mb-1">
                    <span>SENTENCE #{item.sentence_id}</span>
                    <span>RECORDED</span>
                  </div>
                  <p className="font-serif text-base text-[#444444] mb-1.5">
                    {item.sentence_text}
                  </p>
                  <p className="text-base font-medium text-[#111111]">
                    {item.translated_text}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}