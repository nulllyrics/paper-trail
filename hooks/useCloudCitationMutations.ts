"use client";

import {
  useCallback,
  useState,
} from "react";

import {
  createClient,
} from "@/lib/supabase/client";

import type {
  Citation,
} from "@/types/paper";

function getErrorMessage(
  error: unknown
) {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "引用関係のクラウド保存中にエラーが発生しました。";
}

export function useCloudCitationMutations() {
  const [
    savingCloudCitation,
    setSavingCloudCitation,
  ] = useState(false);

  const [
    cloudCitationError,
    setCloudCitationError,
  ] = useState("");

  const addCloudCitation =
    useCallback(
      async (
        citation: Citation
      ) => {
        setSavingCloudCitation(
          true
        );

        setCloudCitationError(
          ""
        );

        const supabase =
          createClient();

        try {
          const {
            data: userData,
            error: userError,
          } =
            await supabase.auth
              .getUser();

          if (
            userError ||
            !userData.user
          ) {
            throw new Error(
              "ログイン状態を確認できませんでした。"
            );
          }

          const {
            error,
          } =
            await supabase
              .from("citations")
              .insert({
                id:
                  citation.id,

                user_id:
                  userData.user.id,

                citing_paper_id:
                  citation.citingPaperId,

                cited_paper_id:
                  citation.citedPaperId,
              });

          if (error) {
            throw error;
          }
        } catch (error) {
          const message =
            getErrorMessage(
              error
            );

          setCloudCitationError(
            message
          );

          throw new Error(
            message
          );
        } finally {
          setSavingCloudCitation(
            false
          );
        }
      },
      []
    );

  const deleteCloudCitation =
    useCallback(
      async (
        citationId: string
      ) => {
        setSavingCloudCitation(
          true
        );

        setCloudCitationError(
          ""
        );

        const supabase =
          createClient();

        try {
          const {
            data,
            error,
          } =
            await supabase
              .from("citations")
              .delete()
              .eq(
                "id",
                citationId
              )
              .select("id");

          if (error) {
            throw error;
          }

          if (
            !data ||
            data.length === 0
          ) {
            throw new Error(
              "削除対象の引用関係がクラウドに見つかりませんでした。"
            );
          }
        } catch (error) {
          const message =
            getErrorMessage(
              error
            );

          setCloudCitationError(
            message
          );

          throw new Error(
            message
          );
        } finally {
          setSavingCloudCitation(
            false
          );
        }
      },
      []
    );

  function clearCloudCitationError() {
    setCloudCitationError("");
  }

  return {
    savingCloudCitation,
    cloudCitationError,
    addCloudCitation,
    deleteCloudCitation,
    clearCloudCitationError,
  };
}