"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [currentUser, setCurrentUser] = useState("");
  const supabase = getSupabaseBrowserClient();

  useEffect(() => {
    async function loadUser() {
      if (!supabase) return;
      const { data } = await supabase.auth.getUser();
      setCurrentUser(data.user?.email ?? "");
    }

    void loadUser();
  }, [supabase]);

  async function handleMagicLink() {
    if (!supabase) {
      setMessage("Supabase auth is not configured yet. You can still use guest mode for uploads and job searches.");
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/auth` : undefined,
      },
    });

    setMessage(error ? error.message : "Check your email for the sign-in link.");
  }

  return (
    <div className="container-shell py-12">
      <div className="mx-auto max-w-2xl panel p-8">
        <p className="eyebrow">Authentication</p>
        <h1 className="section-title mt-5">Create an account or keep going in guest mode.</h1>
        <p className="mt-4 text-lg text-slate-600">
          Guest mode lets anyone upload a resume and search jobs. Sign-in is ready for Supabase magic links so saved jobs
          and tracking can move into a persistent account.
        </p>

        <div className="mt-8 grid gap-4">
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            Email address
            <input className="input-base" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="button-primary" type="button" onClick={handleMagicLink}>
              Email Me a Sign-In Link
            </button>
            <a className="button-secondary" href="/upload">
              Continue in Guest Mode
            </a>
          </div>
          {message ? <p className="text-sm text-slate-600">{message}</p> : null}
          {currentUser ? <p className="text-sm text-emerald-700">Signed in as {currentUser}</p> : null}
        </div>
      </div>
    </div>
  );
}
