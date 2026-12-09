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
  const [samples, setSamples] = useState<SampleSentence[]>([]);
  const [sentenceTotal, setSentenceTotal] = useState<number | null>(null);

  useEffect(() => {
    async function loadPublicData() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("contributor_id")
          .eq("id", user.id)
          .maybeSingle();

        if (profile) {
          setAuthState("contributor");
          setContributorId(profile.contributor_id);
        } else {
          setAuthState("needs_onboarding");
        }
      }

      const [{ data: sampleRows }, { count }] = await Promise.all([
        supabase
          .from("english_sentences")
          .select("id, sentence_text")
          .order("id", { ascending: true })
          .limit(5),
        supabase
          .from("english_sentences")
          .select("*", { count: "exact", head: true }),
      ]);

      if (sampleRows) setSamples(sampleRows);
      if (typeof count === "number") setSentenceTotal(count);
    }

    loadPublicData();
  }, [supabase]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    sessionStorage.removeItem("kr_consent");
    setAuthState("guest");
    setContributorId(null);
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
    <div className="min-h-screen flex flex-col bg-white text-[#111111]">
      {/* Clean Top Bar (No 1-2-3-4 stepper) */}
      <header className="border-b border-[#E6E6E4]">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="font-mono text-xs uppercase tracking-widest font-medium text-[#111111]"
          >
            Kocha Rabha Corpus
          </Link>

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
                  <span className="font-mono text-xs px-2.5 py-1 border border-[#E6E6E4] text-[#444444]">
                    {contributorId}
                  </span>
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

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-4xl mx-auto px-6 pt-16 pb-14 border-b border-[#E6E6E4]">
          <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-4">
            Linguistics Survey &amp; Parallel Dataset
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal tracking-tight leading-[1.12] max-w-2xl mb-6">
            Documenting Kocha Rabha through community-verified translation.
          </h1>
          <p className="text-base text-[#444444] leading-relaxed max-w-2xl mb-9">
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
            <a
              href="#explore"
              className="px-6 py-3.5 text-sm border border-[#D4D4D0] text-[#111111] hover:border-[#111111] transition-colors"
            >
              Explore Dataset
            </a>
          </div>
        </section>

        {/* Architectural Summary Grid */}
        <section className="max-w-4xl mx-auto px-6 py-12 border-b border-[#E6E6E4]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#777777] mb-1.5">
                Source Prompts
              </p>
              <p className="font-serif text-3xl text-[#111111]">
                {sentenceTotal !== null ? sentenceTotal : "Active"}
              </p>
              <p className="text-xs text-[#555555] mt-1">
                Curated English sentences ready for translation
              </p>
            </div>

            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#777777] mb-1.5">
                Regional Scope
              </p>
              <p className="font-serif text-3xl text-[#111111]">
                {RELATED_LANGUAGES.length} Varieties
              </p>
              <p className="text-xs text-[#555555] mt-1">
                Rabha, Kocho, Rajbongshi &amp; Kamtapuri dialects tracked
              </p>
            </div>

            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#777777] mb-1.5">
                Data Governance
              </p>
              <p className="font-serif text-3xl text-[#111111]">Opt-In ID</p>
              <p className="text-xs text-[#555555] mt-1">
                Explicit informed consent with anonymous Contributor IDs
              </p>
            </div>
          </div>
        </section>

        {/* Explore Sample Corpus & Linguistic Scope */}
        <section
          id="explore"
          className="max-w-4xl mx-auto px-6 py-14 border-b border-[#E6E6E4]"
        >
          <div className="mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-2">
              Explore Corpus
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-normal">
              Sample English Source Sentences
            </h2>
          </div>

          {samples.length > 0 ? (
            <div className="divide-y divide-[#E6E6E4] border-y border-[#E6E6E4] mb-14">
              {samples.map((item) => (
                <div
                  key={item.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6"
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
            <div className="border border-[#E6E6E4] p-6 mb-14 text-sm text-[#555555]">
              Source sentences are loaded directly inside the contributor
              translation workspace once signed in.
            </div>
          )}

          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-3">
              Documented Language &amp; Dialect Varieties
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 border-t border-[#E6E6E4] pt-4">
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
        </section>

        {/* How Contributing Works */}
        <section className="max-w-4xl mx-auto px-6 py-14">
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
                verifiable and protected against unauthenticated spam.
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
                Profile &amp; Translation
              </h3>
              <p className="text-sm text-[#555555] leading-relaxed">
                Record basic linguistic background metadata once, then enter
                the workspace to translate English prompts at your own pace.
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

      {/* Footer */}
      <footer className="border-t border-[#E6E6E4] bg-[#FAFAF9]">
        <div className="max-w-4xl mx-auto px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#555555]">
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