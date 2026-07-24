import {
  redirect,
} from "next/navigation";

import AuthForm from "@/components/AuthForm";

import {
  createClient,
} from "@/lib/supabase/server";

export default async function AuthPage() {
  const supabase =
    await createClient();

  const {
    data,
  } =
    await supabase.auth
      .getClaims();

  if (data?.claims) {
    redirect("/");
  }

  return <AuthForm />;
}