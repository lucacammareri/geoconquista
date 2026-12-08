"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <AuthCallback />
    </Suspense>
  );
}

function AuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const exchange = async () => {
      const code = searchParams.get("code");
      if (code && supabase) {
        await supabase.auth.exchangeCodeForSession(code);
      }
      setLoading(false);
      router.push("/");
    };
    exchange();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900">
        <p className="text-cyan-300 font-bold">Iniciando sesión con Google...</p>
      </div>
    );
  }
  return null;
}