"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const ONBOARDING_STEPS = [
  { id: 1, label: "01 ACCOUNT" },
  { id: 2, label: "02 CONSENT" },
  { id: 3, label: "03 PROFILE" },
];

export function StepHeader({
  currentStep,
  showSignOut = false,
}: {
  currentStep: 1 | 2 | 3;
  showSignOut?: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    sessionStorage.removeItem("kr_consent");
    router.replace("/");
  }

  return (
    <header className="w-full border-b border-[#E6E6E4] bg-white">
      <div className="w-full px-6 lg:px-12 py-4 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        <div className="justify-self-start">
          <Link
            href="/"
            className="font-mono text-xs text-[#666666] hover:text-[#111111]"
          >
            &larr; Home
          </Link>
        </div>

        <div className="flex items-center justify-center gap-3 sm:gap-4 overflow-x-auto">
          {ONBOARDING_STEPS.map((step, idx) => (
            <div key={step.id} className="flex items-center gap-3 sm:gap-4 shrink-0">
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
              {idx < ONBOARDING_STEPS.length - 1 && (
                <span className="text-[#D4D4D0] font-mono text-xs">/</span>
              )}
            </div>
          ))}
        </div>

        <div className="justify-self-end">
          {showSignOut && (
            <button
              onClick={handleSignOut}
              className="font-mono text-xs text-[#666666] hover:text-[#111111] underline underline-offset-4 cursor-pointer"
            >
              Sign out
            </button>
          )}
        </div>
      </div>
    </header>
  );
}