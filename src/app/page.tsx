"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    async function routeUser() {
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
      } else {
        router.replace("/consent");
      }
    }
    routeUser();
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center">
      <p className="font-mono text-xs tracking-widest text-[#777777] uppercase">
        Loading session...
      </p>
    </main>
  );
}
