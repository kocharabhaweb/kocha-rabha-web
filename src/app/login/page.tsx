"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { StepHeader } from "@/components/StepHeader";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlError = params.get("error");
    if (urlError) setError(urlError);

    async function checkSession() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      router.replace(profile ? "/translate" : "/consent");
    }
    checkSession();
  }, [router, supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    if (mode === "signup") {
      const redirectUrl = `${window.location.origin}/auth/callback`;
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      if (!data.session) {
        setNotice(
          "Account created. Open the confirmation link sent to your email to continue to the consent form."
        );
        setMode("signin");
        setLoading(false);
        return;
      }

      router.replace("/consent");
    } else {
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", data.user.id)
          .maybeSingle();

        router.replace(profile ? "/translate" : "/consent");
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <StepHeader currentStep={1} />

      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <p className="font-mono text-xs tracking-widest uppercase text-[#666666] mb-3">
            Contributor Onboarding
          </p>
          <h1 className="font-serif text-3xl font-normal tracking-tight mb-2">
            Sign in to Contribute
          </h1>
          <p className="text-sm text-[#555555] mb-8">
            Create an account or sign in to complete consent and submit
            translations.
          </p>

          <div className="grid grid-cols-2 border border-[#111111] mb-8">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={`py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                mode === "signin"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F7F7F5]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                mode === "signup"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F7F7F5]"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[#444444] mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3.5 py-2.5 text-sm bg-white"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-wider text-[#444444] mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full border border-[#D4D4D0] focus:border-[#111111] outline-none px-3.5 py-2.5 pr-10 text-sm bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666666] hover:text-[#111111] cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2">
                {error}
              </p>
            )}

            {notice && (
              <p className="text-xs text-[#111111] border border-[#111111] bg-[#F7F7F5] px-3 py-2">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#111111] text-white py-3 text-sm font-medium hover:bg-[#2A2A2A] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading
                ? "Please wait..."
                : mode === "signin"
                ? "Continue"
                : "Create Account & Continue"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}