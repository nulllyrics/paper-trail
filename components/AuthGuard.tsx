"use client";

import {
  LogOut,
  UserRound,
} from "lucide-react";

import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  useRouter,
} from "next/navigation";

import type {
  User,
} from "@supabase/supabase-js";

import {
  createClient,
} from "@/lib/supabase/client";

type AuthGuardProps = {
  children: ReactNode;
};

export default function AuthGuard({
  children,
}: AuthGuardProps) {
  const router = useRouter();

  const [
    user,
    setUser,
  ] = useState<User | null>(
    null
  );

  const [
    checkingAuth,
    setCheckingAuth,
  ] = useState(true);

  useEffect(() => {
    const supabase =
      createClient();

    async function checkUser() {
      const {
        data,
        error,
      } =
        await supabase.auth
          .getUser();

      if (
        error ||
        !data.user
      ) {
        setUser(null);
        setCheckingAuth(false);

        router.replace(
          "/auth"
        );

        return;
      }

      setUser(data.user);
      setCheckingAuth(false);
    }

    void checkUser();

    const {
      data: authListener,
    } =
      supabase.auth
        .onAuthStateChange(
          (
            _event,
            session
          ) => {
            const nextUser =
              session?.user ??
              null;

            setUser(nextUser);

            if (!nextUser) {
              router.replace(
                "/auth"
              );
            }
          }
        );

    return () => {
      authListener.subscription
        .unsubscribe();
    };
  }, [router]);

  async function handleLogout() {
    const supabase =
      createClient();

    await supabase.auth
      .signOut();

    setUser(null);

    router.replace(
      "/auth"
    );

    router.refresh();
  }

  if (checkingAuth) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#071312] text-slate-100">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-white/10 border-t-teal-300" />

          <p className="mt-4 text-sm text-slate-400">
            ログイン状態を確認しています
          </p>
        </div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <>
      {children}

      <aside className="fixed bottom-4 right-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-white/10 bg-[#10201e]/95 p-3 shadow-2xl backdrop-blur">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal-300/10 text-teal-300">
          <UserRound className="h-4 w-4" />
        </div>

        <div className="min-w-0">
          <p className="text-xs text-slate-500">
            ログイン中
          </p>

          <p className="max-w-48 truncate text-sm text-slate-200">
            {user.email ??
              "メールアドレス不明"}
          </p>
        </div>

        <button
          type="button"
          onClick={
            handleLogout
          }
          title="ログアウト"
          className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:border-red-300/20 hover:bg-red-300/10 hover:text-red-200"
        >
          <LogOut className="h-4 w-4" />

          <span className="hidden sm:inline">
            ログアウト
          </span>
        </button>
      </aside>
    </>
  );
}