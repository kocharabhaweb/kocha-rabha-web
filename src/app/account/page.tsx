"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Edit3 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { QUALIFICATIONS, RELATED_LANGUAGES } from "@/lib/constants";

interface ProfileRecord {
  id: string;
  contributor_id: string;
  is_anonymous: boolean;
  credit_in_publications: boolean;
  full_name: string | null;
  age: number;
  occupation: string;
  qualification: string | null;
  domicile_district: string;
  domicile_state: string;
  is_kocha_rabha_mother_tongue: boolean;
  other_fluent_languages: string | null;
  related_languages: string[];
  created_at: string;
}

interface TranslatedRow {
  sentence_id: number;
  sentence_text: string;
  translated_text: string;
  created_at: string;
}

export default function AccountPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState<string>("");
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [translations, setTranslations] = useState<TranslatedRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Inline edit state
  const [editing, setEditing] = useState(false);
  const [occupation, setOccupation] = useState("");
  const [qualification, setQualification] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("");
  const [otherLanguages, setOtherLanguages] = useState("");
  const [selectedLangs, setSelectedLangs] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadAccount() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      setEmail(user.email || "");

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (!profileData) {
        router.replace("/consent");
        return;
      }

      const typedProfile = profileData as ProfileRecord;
      setProfile(typedProfile);
      setOccupation(typedProfile.occupation || "");
      setQualification(typedProfile.qualification || "");
      setDistrict(typedProfile.domicile_district || "");
      setStateName(typedProfile.domicile_state || "");
      setOtherLanguages(typedProfile.other_fluent_languages || "");
      setSelectedLangs(typedProfile.related_languages || []);

      const [{ data: sentenceRows }, { data: translationRows }] =
        await Promise.all([
          supabase
            .from("english_sentences")
            .select("id, sentence_text")
            .order("id", { ascending: true }),
          supabase
            .from("translations")
            .select("sentence_id, translated_text, created_at")
            .eq("profile_id", typedProfile.id)
            .order("sentence_id", { ascending: true }),
        ]);

      const sentenceMap = new Map<number, string>(
        (sentenceRows || []).map((s) => [s.id, s.sentence_text])
      );

      setTranslations(
        (translationRows || []).map((t) => ({
          sentence_id: t.sentence_id,
          sentence_text:
            sentenceMap.get(t.sentence_id) || `Sentence #${t.sentence_id}`,
          translated_text: t.translated_text,
          created_at: t.created_at,
        }))
      );

      setLoading(false);
    }

    loadAccount();
  }, [router, supabase]);

  function toggleLang(lang: string) {
    setSelectedLangs((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSaveMessage(null);

    const updates = {
      occupation: occupation.trim(),
      qualification: qualification || null,
      domicile_district: district.trim(),
      domicile_state: stateName.trim(),
      other_fluent_languages: otherLanguages.trim() || null,
      related_languages: selectedLangs,
    };

    const { error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", profile.id);

    setSaving(false);
    if (error) {
      setSaveMessage(error.message);
      return;
    }

    setProfile({ ...profile, ...updates });
    setEditing(false);
    setSaveMessage("Profile updated.");
    setTimeout(() => setSaveMessage(null), 2500);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    sessionStorage.removeItem("kr_consent");
    router.replace("/");
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-white text-[#111111]">
      {/* Full-Width Top Navigation */}
      <header className="w-full border-b border-[#E6E6E4] bg-white">
        <div className="w-full px-6 lg:px-12 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-mono text-xs uppercase tracking-widest font-medium text-[#111111]"
            >
              Kocha Rabha Corpus
            </Link>
            <span className="text-[#D4D4D0] font-mono text-xs">/</span>
            <span className="font-mono text-xs text-[#666666]">
              Contributor Profile
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/translate"
              className="inline-flex items-center gap-1.5 bg-[#111111] text-white px-4 py-2 text-xs font-mono uppercase tracking-wider hover:bg-[#2A2A2A] transition-colors"
            >
              <span>Translation Workspace</span>
              <ArrowRight size={13} />
            </Link>
            <button
              onClick={handleSignOut}
              className="font-mono text-xs text-[#666666] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {loading || !profile ? (
        <main className="flex-1 px-6 lg:px-12 py-16">
          <p className="font-mono text-xs uppercase tracking-widest text-[#777777]">
            Loading contributor profile...
          </p>
        </main>
      ) : (
        <div className="flex-1 w-full grid grid-cols-1 lg:grid-cols-[440px_1fr] xl:grid-cols-[480px_1fr]">
          {/* LEFT COLUMN: Saved Profile Metadata */}
          <aside className="w-full px-6 lg:px-10 py-10 border-b lg:border-b-0 lg:border-r border-[#E6E6E4] bg-[#FAFAF9]">
            <div className="flex items-start justify-between gap-4 pb-6 mb-6 border-b border-[#E6E6E4]">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-1">
                  Contributor ID
                </p>
                <h1 className="font-mono text-2xl font-medium text-[#111111]">
                  {profile.contributor_id}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setEditing(!editing)}
                className="inline-flex items-center gap-1.5 font-mono text-xs border border-[#D4D4D0] bg-white px-3 py-1.5 hover:border-[#111111] cursor-pointer"
              >
                <Edit3 size={12} />
                <span>{editing ? "Cancel" : "Edit Profile"}</span>
              </button>
            </div>

            {saveMessage && (
              <p className="text-xs border border-[#111111] bg-white px-3 py-2 mb-6">
                {saveMessage}
              </p>
            )}

            {!editing ? (
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                    Account Email
                  </dt>
                  <dd className="text-[#111111] mt-0.5">{email}</dd>
                </div>

                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                    Identity &amp; Attribution
                  </dt>
                  <dd className="text-[#111111] mt-0.5">
                    {profile.is_anonymous
                      ? "Anonymous (Contributor ID only)"
                      : `${profile.full_name || "Provided"} — ${
                          profile.credit_in_publications
                            ? "Credit in publications"
                            : "Confidential for internal records"
                        }`}
                  </dd>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#E6E6E4]">
                  <div>
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                      Age
                    </dt>
                    <dd className="text-[#111111] mt-0.5">{profile.age}</dd>
                  </div>

                  <div>
                    <dt className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                      Occupation
                    </dt>
                    <dd className="text-[#111111] mt-0.5">
                      {profile.occupation}
                    </dd>
                  </div>
                </div>

                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                    Qualification
                  </dt>
                  <dd className="text-[#111111] mt-0.5">
                    {profile.qualification || "Not specified"}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                    Domicile (District, State)
                  </dt>
                  <dd className="text-[#111111] mt-0.5">
                    {profile.domicile_district}, {profile.domicile_state}
                  </dd>
                </div>

                <div className="pt-2 border-t border-[#E6E6E4]">
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                    Kocha Rabha Mother Tongue
                  </dt>
                  <dd className="text-[#111111] mt-0.5">
                    {profile.is_kocha_rabha_mother_tongue ? "Yes" : "No"}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                    Other Fluent Languages
                  </dt>
                  <dd className="text-[#111111] mt-0.5">
                    {profile.other_fluent_languages || "None listed"}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-[#777777] mb-2">
                    Regional Languages &amp; Dialects Spoken (
                    {profile.related_languages?.length || 0})
                  </dt>
                  {profile.related_languages &&
                  profile.related_languages.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {profile.related_languages.map((lang) => (
                        <span
                          key={lang}
                          className="text-xs bg-white border border-[#D4D4D0] px-2.5 py-1 text-[#222222]"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <dd className="text-[#666666]">None selected</dd>
                  )}
                </div>
              </dl>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-4 text-sm">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555555] mb-1">
                    Occupation
                  </label>
                  <input
                    type="text"
                    required
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3 py-2 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555555] mb-1">
                    Qualification
                  </label>
                  <select
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3 py-2 bg-white"
                  >
                    <option value="">None / Prefer not to say</option>
                    {QUALIFICATIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555555] mb-1">
                      District
                    </label>
                    <input
                      type="text"
                      required
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3 py-2 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555555] mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3 py-2 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555555] mb-1">
                    Other Fluent Languages
                  </label>
                  <input
                    type="text"
                    value={otherLanguages}
                    onChange={(e) => setOtherLanguages(e.target.value)}
                    placeholder="Comma-separated"
                    className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3 py-2 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555555] mb-1.5">
                    Regional Languages &amp; Dialects
                  </label>
                  <div className="max-h-48 overflow-y-auto border border-[#D4D4D0] bg-white p-2.5 space-y-1.5">
                    {RELATED_LANGUAGES.map((lang) => (
                      <label
                        key={lang}
                        className="flex items-start gap-2 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedLangs.includes(lang)}
                          onChange={() => toggleLang(lang)}
                          className="mt-0.5 accent-[#111111]"
                        />
                        <span>{lang}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 bg-[#111111] text-white px-5 py-2.5 text-xs font-mono uppercase tracking-wider hover:bg-[#2A2A2A] cursor-pointer"
                >
                  <Check size={14} />
                  <span>{saving ? "Saving..." : "Save Changes"}</span>
                </button>
              </form>
            )}
          </aside>

          {/* RIGHT COLUMN: Complete History of Translated Sentences */}
          <main className="w-full px-6 lg:px-12 py-10">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#E6E6E4]">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#666666] mb-1">
                  Contribution Record
                </p>
                <h2 className="font-serif text-3xl font-normal">
                  Sentences You Translated ({translations.length})
                </h2>
              </div>

              <Link
                href="/translate"
                className="inline-flex items-center gap-2 border border-[#111111] px-4 py-2.5 text-xs font-mono uppercase tracking-wider hover:bg-[#111111] hover:text-white transition-colors"
              >
                <ArrowLeft size={14} />
                <span>Back to Translating</span>
              </Link>
            </div>

            {translations.length === 0 ? (
              <div className="border border-[#E6E6E4] p-10">
                <p className="text-sm text-[#555555] mb-5">
                  You have not submitted any translations yet. Open the
                  workspace to translate your first 5-sentence batch.
                </p>
                <Link
                  href="/translate"
                  className="inline-flex items-center gap-2 bg-[#111111] text-white px-5 py-3 text-sm font-medium"
                >
                  <span>Start Translating</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#E6E6E4] border-y border-[#E6E6E4]">
                {translations.map((item) => (
                  <div
                    key={item.sentence_id}
                    className="py-5 grid grid-cols-1 md:grid-cols-[120px_1fr_1fr] gap-4 items-baseline"
                  >
                    <div className="font-mono text-xs text-[#777777]">
                      ID #{String(item.sentence_id).padStart(3, "0")}
                    </div>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#888888] mb-1">
                        English Source
                      </p>
                      <p className="font-serif text-base text-[#333333]">
                        {item.sentence_text}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#888888] mb-1">
                        Kocha Rabha Translation
                      </p>
                      <p className="text-base font-medium text-[#111111]">
                        {item.translated_text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}