"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CONTACT_EMAILS, RELATED_LANGUAGES } from "@/lib/constants";

interface SampleSentence {
  id: number;
  sentence_text: string;
}

export default function LandingPage() {
  const supabase = createClient();

  const [authState, setAuthState] = useState<
    "guest" | "needs_onboarding" | "contributor"
  >("guest");
  const [contributorId, setContributorId] = useState<string | null>(null);
  const [userTranslatedCount, setUserTranslatedCount] = useState<number>(0);

  const [samples, setSamples] = useState<SampleSentence[]>([]);
  const [sentenceTotal, setSentenceTotal] = useState<number | null>(null);
  const [activeContributors, setActiveContributors] = useState<number>(0);

  useEffect(() => {
    async function loadPublicData() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("id, contributor_id")
          .eq("id", user.id)
          .maybeSingle();

        if (profile) {
          setAuthState("contributor");
          setContributorId(profile.contributor_id);

          const { count: myCount } = await supabase
            .from("translations")
            .select("*", { count: "exact", head: true })
            .eq("profile_id", profile.id);

          if (typeof myCount === "number") {
            setUserTranslatedCount(myCount);
          }
        } else {
          setAuthState("needs_onboarding");
        }
      }

      const [{ data: sampleRows }, { count }, { data: dirRows }] =
        await Promise.all([
          supabase
            .from("english_sentences")
            .select("id, sentence_text")
            .order("id", { ascending: true })
            .limit(6),
          supabase
            .from("english_sentences")
            .select("*", { count: "exact", head: true }),
          supabase.rpc("get_contributors_directory"),
        ]);

      if (sampleRows) setSamples(sampleRows);
      if (typeof count === "number") setSentenceTotal(count);
      if (Array.isArray(dirRows)) setActiveContributors(dirRows.length);
    }

    loadPublicData();
  }, [supabase]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    sessionStorage.removeItem("kr_consent");
    setAuthState("guest");
    setContributorId(null);
    setUserTranslatedCount(0);
  }

  const primaryHref =
    authState === "contributor"
      ? "/translate"
      : authState === "needs_onboarding"
      ? "/consent"
      : "/login";

  const primaryLabel =
    authState === "contributor"
      ? "Open Translation Workspace"
      : authState === "needs_onboarding"
      ? "Complete Contributor Registration"
      : "Contribute Translations";

  return (
    <div className="min-h-screen w-full flex flex-col bg-white text-[#111111]">
      {/* Full-Width Top Navigation */}
      <header className="w-full border-b border-[#E6E6E4]">
        <div className="w-full px-6 lg:px-12 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="font-mono text-xs uppercase tracking-widest font-medium text-[#111111]"
            >
              Kocha Rabha Corpus
            </Link>
            <Link
              href="/contributors"
              className="font-mono text-xs text-[#666666] hover:text-[#111111]"
            >
              Contributors ({activeContributors})
            </Link>
            <a
              href="#explore"
              className="hidden sm:inline font-mono text-xs text-[#666666] hover:text-[#111111]"
            >
              Explore Dataset
            </a>
            {authState === "contributor" && (
              <Link
                href="/account"
                className="font-mono text-xs text-[#666666] hover:text-[#111111]"
              >
                My Profile ({userTranslatedCount})
              </Link>
            )}
          </div>

          <nav className="flex items-center gap-4">
            {authState === "guest" ? (
              <>
                <Link
                  href="/login"
                  className="text-sm text-[#555555] hover:text-[#111111]"
                >
                  Sign In
                </Link>
                <Link
                  href="/login"
                  className="bg-[#111111] text-white px-4 py-2 text-xs font-mono uppercase tracking-wider hover:bg-[#2A2A2A] transition-colors"
                >
                  Contribute
                </Link>
              </>
            ) : (
              <>
                {contributorId && (
                  <Link
                    href="/account"
                    title="View Profile & Saved Translations"
                    className="font-mono text-xs px-2.5 py-1 border border-[#E6E6E4] hover:border-[#111111] text-[#444444] transition-colors"
                  >
                    {contributorId}
                  </Link>
                )}
                <Link
                  href={primaryHref}
                  className="bg-[#111111] text-white px-4 py-2 text-xs font-mono uppercase tracking-wider hover:bg-[#2A2A2A] transition-colors"
                >
                  {authState === "contributor" ? "Workspace" : "Continue Setup"}
                </Link>
                <button
                  onClick={handleSignOut}
                  className="font-mono text-xs text-[#666666] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
                >
                  Sign out
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full">
        {/* Full-Width Hero */}
        <section className="w-full px-6 lg:px-12 pt-16 pb-14 border-b border-[#E6E6E4]">
          <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_0.6fr] gap-12 items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-4">
                Linguistics Survey &amp; Parallel Dataset
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight leading-[1.1] mb-6">
                Documenting Kocha Rabha through community-verified translation.
              </h1>
              <p className="text-base text-[#444444] leading-relaxed max-w-3xl mb-9">
                An open academic initiative building a structured English&ndash;Kocha
                Rabha parallel text corpus for linguistic analysis, language
                preservation, and open-source research across Assam and North
                Bengal.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href={primaryHref}
                  className="inline-flex items-center gap-2.5 bg-[#111111] text-white px-6 py-3.5 text-sm font-medium hover:bg-[#2A2A2A] transition-colors"
                >
                  <span>{primaryLabel}</span>
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/contributors"
                  className="px-6 py-3.5 text-sm border border-[#111111] text-[#111111] hover:bg-[#F7F7F5] transition-colors"
                >
                  Browse Contributors ({activeContributors})
                </Link>
                <a
                  href="#explore"
                  className="px-6 py-3.5 text-sm border border-[#D4D4D0] text-[#111111] hover:border-[#111111] transition-colors"
                >
                  Explore Dataset
                </a>
              </div>
            </div>

            <div className="border border-[#E6E6E4] p-6 bg-[#FAFAF9] space-y-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                  Active Contributors
                </p>
                <p className="font-serif text-3xl text-[#111111]">
                  {activeContributors} Profiles
                </p>
                <Link
                  href="/contributors"
                  className="inline-block font-mono text-xs underline underline-offset-4 text-[#555555] hover:text-[#111111] mt-1"
                >
                  View contributors &amp; sample translations &rarr;
                </Link>
              </div>
              <div className="border-t border-[#E6E6E4] pt-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                  Source Dataset
                </p>
                <p className="font-serif text-3xl text-[#111111]">
                  {sentenceTotal !== null ? sentenceTotal : "Active"} English Prompts
                </p>
              </div>
              <div className="border-t border-[#E6E6E4] pt-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                  Tracked Varieties
                </p>
                <p className="text-sm text-[#333333] mt-1">
                  {RELATED_LANGUAGES.length} regional Rabha, Kocho, Rajbongshi
                  &amp; neighboring languages.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Sample Prompts & Linguistic Varieties */}
        <section
          id="explore"
          className="w-full px-6 lg:px-12 py-14 border-b border-[#E6E6E4]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-2">
                Source Prompts
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal mb-6">
                Sample English Sentences
              </h2>

              {samples.length > 0 ? (
                <div className="divide-y divide-[#E6E6E4] border-y border-[#E6E6E4]">
                  {samples.map((item) => (
                    <div
                      key={item.id}
                      className="py-4 flex items-baseline gap-4"
                    >
                      <span className="font-mono text-xs text-[#777777] shrink-0">
                        #{String(item.id).padStart(3, "0")}
                      </span>
                      <p className="font-serif text-lg text-[#111111]">
                        {item.sentence_text}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border border-[#E6E6E4] p-6 text-sm text-[#555555]">
                  Source sentences are loaded inside the contributor translation
                  workspace once signed in.
                </div>
              )}
            </div>

            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-2">
                Linguistic Scope
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal mb-6">
                Documented Language &amp; Dialect Varieties
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 border-t border-[#E6E6E4] pt-4">
                {RELATED_LANGUAGES.map((lang, idx) => (
                  <div
                    key={lang}
                    className="py-1.5 text-sm text-[#333333] flex items-baseline gap-2.5"
                  >
                    <span className="font-mono text-xs text-[#888888]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span>{lang}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How Contributing Works */}
        <section className="w-full px-6 lg:px-12 py-14">
          <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-2">
            For Contributors
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-normal mb-8">
            How Participation Works
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="border border-[#E6E6E4] p-6">
              <p className="font-mono text-xs text-[#777777] mb-2">STEP 01</p>
              <h3 className="text-sm font-semibold mb-2">Account Verification</h3>
              <p className="text-sm text-[#555555] leading-relaxed">
                Sign up with an email address so all contributions remain
                verifiable and linked to an authorized contributor profile.
              </p>
            </div>

            <div className="border border-[#E6E6E4] p-6">
              <p className="font-mono text-xs text-[#777777] mb-2">STEP 02</p>
              <h3 className="text-sm font-semibold mb-2">Informed Consent</h3>
              <p className="text-sm text-[#555555] leading-relaxed">
                Review data permissions and choose full anonymity via a
                generated Contributor ID or optional publication credit.
              </p>
            </div>

            <div className="border border-[#E6E6E4] p-6">
              <p className="font-mono text-xs text-[#777777] mb-2">STEP 03</p>
              <h3 className="text-sm font-semibold mb-2">
                5-Sentence Batch Translation
              </h3>
              <p className="text-sm text-[#555555] leading-relaxed">
                Receive 5 random sentences per batch, move freely with Previous
                and Next to edit, leave unsure items empty, and confirm to save.
              </p>
            </div>
          </div>

          <Link
            href={primaryHref}
            className="inline-flex items-center gap-2.5 bg-[#111111] text-white px-6 py-3.5 text-sm font-medium hover:bg-[#2A2A2A] transition-colors"
          >
            <span>{primaryLabel}</span>
            <ArrowRight size={16} />
          </Link>
        </section>
      </main>

      {/* Full-Width Footer */}
      <footer className="w-full border-t border-[#E6E6E4] bg-[#FAFAF9]">
        <div className="w-full px-6 lg:px-12 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#555555]">
          <p className="font-mono uppercase tracking-wider text-[#666666]">
            Kocha Rabha Linguistics Survey
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span>Research enquiries:</span>
            {CONTACT_EMAILS.map((email) => (
              <a
                key={email}
                href={`mailto:${email}`}
                className="underline underline-offset-4 hover:text-[#111111]"
              >
                {email}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}