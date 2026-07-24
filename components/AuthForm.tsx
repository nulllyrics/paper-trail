"use client";

import {
  BookOpen,
  LogIn,
  UserPlus,
} from "lucide-react";

import {
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  createClient,
} from "@/lib/supabase/client";

type AuthMode =
  | "login"
  | "signup";

export default function AuthForm() {
  const router = useRouter();

  const [
    mode,
    setMode,
  ] = useState<AuthMode>(
    "login"
  );

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    password,
    setPassword,
  ] = useState("");

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    message,
    setMessage,
  ] = useState("");

  const [
    messageType,
    setMessageType,
  ] = useState<
    "success" | "error" | ""
  >("");

  async function handleSubmit(
    event:
      React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const normalizedEmail =
      email.trim();

    if (!normalizedEmail) {
      setMessage(
        "メールアドレスを入力してください。"
      );

      setMessageType("error");
      return;
    }

    if (password.length < 8) {
      setMessage(
        "パスワードは8文字以上で入力してください。"
      );

      setMessageType("error");
      return;
    }

    setLoading(true);
    setMessage("");
    setMessageType("");

    const supabase =
      createClient();

    try {
      if (mode === "signup") {
        const redirectUrl =
          window.location.origin +
          "/auth/callback";

        const {
          data,
          error,
        } =
          await supabase.auth.signUp({
            email:
              normalizedEmail,

            password,

            options: {
              emailRedirectTo:
                redirectUrl,
            },
          });

        if (error) {
          throw error;
        }

        if (data.session) {
          setMessage(
            "登録とログインが完了しました。"
          );

          setMessageType(
            "success"
          );

          router.push("/");
          router.refresh();
          return;
        }

        setMessage(
          "確認メールを送信しました。メール内のリンクを開いて登録を完了してください。"
        );

        setMessageType(
          "success"
        );

        return;
      }

      const {
        error,
      } =
        await supabase.auth
          .signInWithPassword({
            email:
              normalizedEmail,
            password,
          });

      if (error) {
        throw error;
      }

      setMessage(
        "ログインしました。"
      );

      setMessageType(
        "success"
      );

      router.push("/");
      router.refresh();
    } catch (authError) {
      setMessage(
        authError instanceof Error
          ? authError.message
          : "認証処理に失敗しました。"
      );

      setMessageType(
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  function changeMode(
    nextMode: AuthMode
  ) {
    setMode(nextMode);
    setMessage("");
    setMessageType("");
    setPassword("");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#071312] px-5 py-10 text-slate-100">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl sm:p-8">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-300/10 text-teal-300">
            <BookOpen className="h-6 w-6" />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-300">
              Paper Trail
            </p>

            <h1 className="mt-1 text-xl font-semibold">
              アカウント
            </h1>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 rounded-xl border border-white/10 bg-black/20 p-1">
          <button
            type="button"
            onClick={() =>
              changeMode("login")
            }
            className={[
              "rounded-lg px-4 py-2.5 text-sm transition",
              mode === "login"
                ? "bg-teal-300 text-slate-950"
                : "text-slate-400 hover:text-slate-200",
            ].join(" ")}
          >
            ログイン
          </button>

          <button
            type="button"
            onClick={() =>
              changeMode("signup")
            }
            className={[
              "rounded-lg px-4 py-2.5 text-sm transition",
              mode === "signup"
                ? "bg-teal-300 text-slate-950"
                : "text-slate-400 hover:text-slate-200",
            ].join(" ")}
          >
            新規登録
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-5"
        >
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-300">
              メールアドレス
            </span>

            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(
                  event.target.value
                );

                setMessage("");
              }}
              required
              placeholder="name@example.com"
              className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-teal-300/50"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-300">
              パスワード
            </span>

            <input
              type="password"
              autoComplete={
                mode === "login"
                  ? "current-password"
                  : "new-password"
              }
              value={password}
              onChange={(event) => {
                setPassword(
                  event.target.value
                );

                setMessage("");
              }}
              required
              minLength={8}
              placeholder="8文字以上"
              className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-teal-300/50"
            />
          </label>

          {message && (
            <div
              className={[
                "rounded-xl border p-4",
                messageType ===
                "success"
                  ? "border-teal-300/20 bg-teal-300/[0.06]"
                  : "border-red-300/20 bg-red-300/[0.06]",
              ].join(" ")}
            >
              <p
                className={[
                  "text-sm leading-6",
                  messageType ===
                  "success"
                    ? "text-teal-200"
                    : "text-red-200",
                ].join(" ")}
              >
                {message}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-300 px-5 py-3 font-medium text-slate-950 transition enabled:hover:bg-teal-200 disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950/20 border-t-slate-950" />
                処理中
              </>
            ) : mode ===
              "login" ? (
              <>
                <LogIn className="h-4 w-4" />
                ログイン
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                アカウントを作成
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-slate-500">
          ログイン後、クラウド上の論文マップへ
          アクセスできるようになります。
        </p>
      </section>
    </main>
  );
}
