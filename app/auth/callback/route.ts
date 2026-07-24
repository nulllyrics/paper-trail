import {
  NextResponse,
} from "next/server";

import {
  createClient,
} from "@/lib/supabase/server";

export async function GET(
  request: Request
) {
  const requestUrl =
    new URL(request.url);

  const code =
    requestUrl.searchParams.get(
      "code"
    );

  const origin =
    requestUrl.origin;

  if (code) {
    const supabase =
      await createClient();

    const {
      error,
    } =
      await supabase.auth
        .exchangeCodeForSession(
          code
        );

    if (!error) {
      return NextResponse.redirect(
        origin
      );
    }
  }

  const errorUrl =
    new URL(
      "/auth",
      origin
    );

  errorUrl.searchParams.set(
    "error",
    "メール確認に失敗しました。もう一度お試しください。"
  );

  return NextResponse.redirect(
    errorUrl
  );
}