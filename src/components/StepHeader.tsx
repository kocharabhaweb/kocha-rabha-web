"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const STEPS = [
  { id: 1, label: "01 ACCOUNT" },
  { id: 2, label: "02 CONSENT" },
  { id: 3, label: "03 PROFILE" },
  { id: 4, label: "04 TRANSLATE" },
];

export function StepHeader({
  currentStep,
  contributorId,
  showSignOut = false,
}: {
  currentStep: 1 | 2 | 3 | 4;
  contributorId?: string | null;
  showSignOut?: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    sessionStorage.removeItem("kr_consent");
    router.replace("/login");
  }

  return (
    <header className="border-b border-[#E6E6E4] bg-white">
      <div className="max-w-3xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 overflow-x-auto">
          {STEPS.map((step, idx) => (
            <div key={step.id} className="flex items-center gap-4 shrink-0">
              <span
                className={`font-mono text-xs tracking-wider ${
                  step.id === currentStep
                    ? "text-[#111111] font-medium"
                    : step.id < currentStep
                    ? "text-[#555555]"
                    : "text-[#B0B0AC]"
                }`}
              >
                {step.label}
              </span>
              {idx < STEPS.length - 1 && (
                <span className="text-[#D4D4D0] font-mono text-xs">/</span>
              )}
            </div>
          ))}
        </div>

        {(contributorId || showSignOut) && (
          <div className="flex items-center gap-4">
            {contributorId && (
              <span className="font-mono text-xs px-2.5 py-1 border border-[#E6E6E4] text-[#444444]">
                {contributorId}
              </span>
            )}
            {showSignOut && (
              <button
                onClick={handleSignOut}
                className="font-mono text-xs text-[#666666] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
              >
                Sign out
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
