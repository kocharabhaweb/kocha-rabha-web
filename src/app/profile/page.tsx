"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  QUALIFICATIONS,
  RELATED_LANGUAGES,
  ConsentPayload,
} from "@/lib/constants";
import { StepHeader } from "@/components/StepHeader";

function generateContributorId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `KR-${code}`;
}

export default function ProfilePage() {
  const router = useRouter();
  const supabase = createClient();

  const [consent, setConsent] = useState<ConsentPayload | null>(null);
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [occupation, setOccupation] = useState("");
  const [qualification, setQualification] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("");
  const [motherTongue, setMotherTongue] = useState<boolean | null>(null);
  const [speaksOther, setSpeaksOther] = useState<boolean | null>(null);
  const [otherLanguages, setOtherLanguages] = useState("");
  const [relatedLanguages, setRelatedLanguages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }

      const raw = sessionStorage.getItem("kr_consent");
      if (!raw) {
        router.replace("/consent");
        return;
      }

      const parsed: ConsentPayload = JSON.parse(raw);
      setConsent(parsed);
      if (!parsed.is_anonymous && parsed.optional_name) {
        setFullName(parsed.optional_name);
      }
    }
    init();
  }, [router, supabase]);

  function toggleLanguage(lang: string) {
    setRelatedLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!consent) return;
    if (motherTongue === null || speaksOther === null) {
      setError("Please answer all required language questions.");
      return;
    }

    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { error: insertError } = await supabase.from("profiles").insert({
      id: user.id,
      contributor_id: generateContributorId(),
      consent_voluntary: consent.consent_voluntary,
      consent_textual_data: consent.consent_textual_data,
      consent_academic_reuse: consent.consent_academic_reuse,
      age_confirmation: consent.age_confirmation,
      is_anonymous: consent.is_anonymous,
      credit_in_publications: consent.credit_in_publications,
      full_name: consent.is_anonymous ? null : fullName.trim() || null,
      age: parseInt(age, 10),
      occupation: occupation.trim(),
      qualification: qualification || null,
      domicile_district: district.trim(),
      domicile_state: stateName.trim(),
      is_kocha_rabha_mother_tongue: motherTongue,
      other_fluent_languages: speaksOther ? otherLanguages.trim() : null,
      related_languages: relatedLanguages,
    });

    if (insertError) {
      setError(insertError.message);
      setSaving(false);
      return;
    }

    sessionStorage.removeItem("kr_consent");
    router.replace("/translate");
  }

  if (!consent) return null;

  return (
    <div className="min-h-screen flex flex-col">
      <StepHeader currentStep={3} showSignOut />

      <main className="max-w-5xl w-full mx-auto px-6 lg:px-12 py-12">
        <h1 className="font-serif text-3xl font-normal tracking-tight mb-2">
          Personal Information
        </h1>
        <p className="text-sm text-[#555555] mb-10">
          All translations you submit will be linked strictly to your profile
          record.
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[#444444] mb-2">
                Full Name{" "}
                {consent.is_anonymous && (
                  <span className="text-[#888888]">(Anonymous Mode)</span>
                )}
              </label>
              <input
                type="text"
                disabled={consent.is_anonymous}
                required={!consent.is_anonymous}
                value={consent.is_anonymous ? "" : fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={
                  consent.is_anonymous
                    ? "Hidden per consent choice"
                    : "Your full name"
                }
                className="w-full border border-[#D4D4D0] focus:border-[#111111] disabled:bg-[#F7F7F5] disabled:text-[#888888] outline-none px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[#444444] mb-2">
                Age *
              </label>
              <input
                type="number"
                required
                min={10}
                max={115}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 24"
                className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-[#444444] mb-2">
              Occupation *
            </label>
            <input
              type="text"
              required
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="e.g. Student, Teacher, Researcher"
              className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Qualification (Optional) */}
          <div>
            <label className="block font-mono text-xs uppercase tracking-wider text-[#444444] mb-3">
              Specific Qualification (Optional)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {QUALIFICATIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQualification(qualification === q ? "" : q)}
                  className={`text-left px-3.5 py-2.5 text-sm border transition-colors cursor-pointer ${
                    qualification === q
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-[#D4D4D0] text-[#111111] hover:border-[#111111]"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Domicile */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[#444444] mb-2">
                Domicile — District *
              </label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Kokrajhar"
                className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[#444444] mb-2">
                Domicile — State *
              </label>
              <input
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g. Assam"
                className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Mother Tongue */}
          <div className="border-t border-[#E6E6E4] pt-6">
            <label className="block text-sm font-medium mb-3">
              Is Kocha Rabha your Mother tongue? *
            </label>
            <div className="inline-flex border border-[#D4D4D0]">
              {[
                { label: "Yes", val: true },
                { label: "No", val: false },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setMotherTongue(opt.val)}
                  className={`px-6 py-2 text-sm cursor-pointer ${
                    motherTongue === opt.val
                      ? "bg-[#111111] text-white"
                      : "bg-white text-[#111111] hover:bg-[#F7F7F5]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Other Fluent Languages */}
          <div>
            <label className="block text-sm font-medium mb-3">
              Do you speak any other Language Fluently? *
            </label>
            <div className="inline-flex border border-[#D4D4D0] mb-3">
              {[
                { label: "Yes", val: true },
                { label: "No", val: false },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setSpeaksOther(opt.val)}
                  className={`px-6 py-2 text-sm cursor-pointer ${
                    speaksOther === opt.val
                      ? "bg-[#111111] text-white"
                      : "bg-white text-[#111111] hover:bg-[#F7F7F5]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {speaksOther && (
              <input
                type="text"
                required
                value={otherLanguages}
                onChange={(e) => setOtherLanguages(e.target.value)}
                placeholder="List languages separated by commas (e.g. Assamese, Bengali, Hindi, English)"
                className="block w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3.5 py-2.5 text-sm"
              />
            )}
          </div>

          {/* 11 Related Languages */}
          <div className="border-t border-[#E6E6E4] pt-6">
            <label className="block text-sm font-medium mb-1">
              Do you speak any of the following languages?
            </label>
            <p className="text-xs text-[#666666] mb-4">
              Select all that apply.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {RELATED_LANGUAGES.map((lang, idx) => {
                const selected = relatedLanguages.includes(lang);
                return (
                  <label
                    key={lang}
                    className={`flex items-start gap-3 p-3 border text-sm cursor-pointer transition-colors ${
                      selected
                        ? "border-[#111111] bg-[#F7F7F5]"
                        : "border-[#D4D4D0] hover:border-[#111111]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleLanguage(lang)}
                      className="mt-1 accent-[#111111]"
                    />
                    <span>
                      <span className="font-mono text-xs text-[#777777] mr-1.5">
                        {String(idx + 1).padStart(2, "0")}.
                      </span>
                      {lang}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3">
              {error}
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-[#111111] text-white px-8 py-3.5 text-sm font-medium hover:bg-[#2A2A2A] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? "Saving Profile..." : "Save Profile & Start Translating"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
