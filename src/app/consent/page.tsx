"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CONTACT_EMAILS, ConsentPayload } from "@/lib/constants";
import { StepHeader } from "@/components/StepHeader";

export default function ConsentPage() {
  const router = useRouter();
  const supabase = createClient();

  const [checking, setChecking] = useState(true);
  const [voluntary, setVoluntary] = useState<boolean | null>(null);
  const [textualData, setTextualData] = useState<boolean | null>(null);
  const [isAnonymous, setIsAnonymous] = useState<boolean | null>(null);
  const [optionalName, setOptionalName] = useState("");
  const [creditInPubs, setCreditInPubs] = useState<boolean | null>(null);
  const [academicReuse, setAcademicReuse] = useState<boolean | null>(null);
  const [ageConfirm, setAgeConfirm] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function guard() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();
      if (profile) {
        router.replace("/translate");
        return;
      }
      setChecking(false);
    }
    guard();
  }, [router, supabase]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (
      voluntary === null ||
      textualData === null ||
      isAnonymous === null ||
      academicReuse === null ||
      !ageConfirm
    ) {
      setError("Please select an option for every item before continuing.");
      return;
    }

    if (!voluntary || !textualData || !academicReuse) {
      setError(
        "Participation requires selecting 'Yes' for Voluntary Participation, Textual & Questionnaire Data, and Academic & Open-Source Reuse."
      );
      return;
    }

    if (!isAnonymous && (!optionalName.trim() || creditInPubs === null)) {
      setError(
        "Please enter your name and choose how it should be attributed."
      );
      return;
    }

    const payload: ConsentPayload = {
      consent_voluntary: voluntary,
      consent_textual_data: textualData,
      consent_academic_reuse: academicReuse,
      age_confirmation: ageConfirm,
      is_anonymous: isAnonymous,
      optional_name: isAnonymous ? "" : optionalName.trim(),
      credit_in_publications: isAnonymous ? false : Boolean(creditInPubs),
    };

    sessionStorage.setItem("kr_consent", JSON.stringify(payload));
    router.push("/profile");
  }

  if (checking) return null;

  return (
    <div className="min-h-screen flex flex-col">
      <StepHeader currentStep={2} showSignOut />

      <main className="max-w-5xl w-full mx-auto px-6 lg:px-12 py-12">
        <h1 className="font-serif text-3xl font-normal tracking-tight mb-4">
          Participant Informed Consent Form
        </h1>

        <div className="border-y border-[#E6E6E4] py-4 mb-10 text-sm text-[#444444]">
          <p className="font-mono text-xs uppercase tracking-wider text-[#666666] mb-1.5">
            Contact for details
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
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

        <p className="font-mono text-xs uppercase tracking-wider text-[#555555] mb-6">
          Permissions &amp; Data Use (Please select an option for each item)
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* 1. Voluntary Participation */}
          <section className="border-b border-[#E6E6E4] pb-6">
            <h2 className="text-sm font-semibold mb-1.5">
              1. Voluntary Participation
            </h2>
            <p className="text-sm text-[#444444] leading-relaxed mb-4">
              I understand the purpose of this linguistics survey and freely
              agree to participate. I know I can pause, skip questions, or close
              the form at any time without penalty.
            </p>
            <div className="inline-flex border border-[#D4D4D0]">
              {[
                { label: "Yes", val: true },
                { label: "No", val: false },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setVoluntary(opt.val)}
                  className={`px-6 py-2 text-sm cursor-pointer transition-colors ${
                    voluntary === opt.val
                      ? "bg-[#111111] text-white"
                      : "bg-white text-[#111111] hover:bg-[#F7F7F5]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* 2. Textual & Questionnaire Data */}
          <section className="border-b border-[#E6E6E4] pb-6">
            <h2 className="text-sm font-semibold mb-1.5">
              2. Textual &amp; Questionnaire Data
            </h2>
            <p className="text-sm text-[#444444] leading-relaxed mb-4">
              I allow my typed text responses and demographic metadata (such as
              age group, region/locality, and languages spoken) to be recorded
              and stored for linguistic analysis.
            </p>
            <div className="inline-flex border border-[#D4D4D0]">
              {[
                { label: "Yes", val: true },
                { label: "No", val: false },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setTextualData(opt.val)}
                  className={`px-6 py-2 text-sm cursor-pointer transition-colors ${
                    textualData === opt.val
                      ? "bg-[#111111] text-white"
                      : "bg-white text-[#111111] hover:bg-[#F7F7F5]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* 3. Optional Name & Privacy */}
          <section className="border-b border-[#E6E6E4] pb-6">
            <h2 className="text-sm font-semibold mb-1.5">
              3. Optional Name &amp; Privacy
            </h2>
            <p className="text-sm text-[#444444] leading-relaxed mb-4">
              Providing my real name is completely optional. By default, my text
              submissions will be linked only to an anonymous Contributor ID
              unless I choose to enter my name below.
            </p>
            <div className="space-y-2.5">
              <label className="flex items-start gap-3 p-3.5 border border-[#D4D4D0] cursor-pointer hover:border-[#111111]">
                <input
                  type="radio"
                  name="privacy"
                  checked={isAnonymous === true}
                  onChange={() => setIsAnonymous(true)}
                  className="mt-1 accent-[#111111]"
                />
                <span className="text-sm">
                  Keep me completely anonymous (Contributor ID only)
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 border border-[#D4D4D0] cursor-pointer hover:border-[#111111]">
                <input
                  type="radio"
                  name="privacy"
                  checked={isAnonymous === false}
                  onChange={() => setIsAnonymous(false)}
                  className="mt-1 accent-[#111111]"
                />
                <span className="text-sm">I wish to provide my name (Optional)</span>
              </label>
            </div>

            {isAnonymous === false && (
              <div className="mt-4 pl-4 border-l-2 border-[#111111] space-y-4">
                <input
                  type="text"
                  value={optionalName}
                  onChange={(e) => setOptionalName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full max-w-sm border border-[#D4D4D0] focus:border-[#111111] outline-none px-3.5 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setCreditInPubs(true)}
                    className={`px-4 py-2 text-xs border cursor-pointer ${
                      creditInPubs === true
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-[#D4D4D0] text-[#111111]"
                    }`}
                  >
                    Credit my name in publications
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreditInPubs(false)}
                    className={`px-4 py-2 text-xs border cursor-pointer ${
                      creditInPubs === false
                        ? "border-[#111111] bg-[#111111] text-white"
                        : "border-[#D4D4D0] text-[#111111]"
                    }`}
                  >
                    Keep my name confidential for internal records only
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 4. Academic & Open-Source Reuse */}
          <section className="border-b border-[#E6E6E4] pb-6">
            <h2 className="text-sm font-semibold mb-1.5">
              4. Academic &amp; Open-Source Reuse
            </h2>
            <p className="text-sm text-[#444444] leading-relaxed mb-4">
              I allow my text contributions to be stored on secure servers and
              used in future academic publications or open-source language
              preservation datasets and models.
            </p>
            <div className="inline-flex border border-[#D4D4D0]">
              {[
                { label: "Yes", val: true },
                { label: "No", val: false },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setAcademicReuse(opt.val)}
                  className={`px-6 py-2 text-sm cursor-pointer transition-colors ${
                    academicReuse === opt.val
                      ? "bg-[#111111] text-white"
                      : "bg-white text-[#111111] hover:bg-[#F7F7F5]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* 5. Age Confirmation */}
          <section className="pb-2">
            <h2 className="text-sm font-semibold mb-1.5">5. Age Confirmation</h2>
            <p className="text-sm text-[#444444] leading-relaxed mb-4">
              I confirm that I am 18 years of age or older, or that I have a
              parent or legal guardian&apos;s permission to submit this form.
            </p>
            <div className="space-y-2.5">
              {[
                "Yes, I am 18 or older",
                "Under 18 (Parent/Guardian permission confirmed)",
              ].map((opt) => (
                <label
                  key={opt}
                  className="flex items-center gap-3 p-3.5 border border-[#D4D4D0] cursor-pointer hover:border-[#111111]"
                >
                  <input
                    type="radio"
                    name="ageConfirm"
                    checked={ageConfirm === opt}
                    onChange={() => setAgeConfirm(opt)}
                    className="accent-[#111111]"
                  />
                  <span className="text-sm">{opt}</span>
                </label>
              ))}
            </div>
          </section>

          {error && (
            <p className="text-xs text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3">
              {error}
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              className="bg-[#111111] text-white px-8 py-3.5 text-sm font-medium hover:bg-[#2A2A2A] transition-colors cursor-pointer"
            >
              Submit &amp; Continue to Survey
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
