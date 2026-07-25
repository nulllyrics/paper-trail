"use client";

import {
  useCallback,
  useState,
} from "react";

import {
  createClient,
} from "@/lib/supabase/client";

import type {
  NodePosition,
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

  return "ノード位置のクラウド保存中にエラーが発生しました。";
}

export function useCloudNodePositionMutations() {
  const [
    savingCloudNodePosition,
    setSavingCloudNodePosition,
  ] = useState(false);

  const [
    cloudNodePositionError,
    setCloudNodePositionError,
  ] = useState("");

  const saveCloudNodePosition =
    useCallback(
      async (
        paperId: string,
        position: NodePosition
      ) => {
        setSavingCloudNodePosition(
          true
        );

        setCloudNodePositionError(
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
              .from(
                "node_positions"
              )
              .upsert(
                {
                  user_id:
                    userData.user.id,

                  paper_id:
                    paperId,

                  x:
                    position.x,

                  y:
                    position.y,
                },
                {
                  onConflict:
                    "user_id,paper_id",
                }
              );

          if (error) {
            throw error;
          }
        } catch (error) {
          const message =
            getErrorMessage(
              error
            );

          setCloudNodePositionError(
            message
          );

          throw new Error(
            message
          );
        } finally {
          setSavingCloudNodePosition(
            false
          );
        }
      },
      []
    );

  const deleteCloudNodePositions =
    useCallback(async () => {
      setSavingCloudNodePosition(
        true
      );

      setCloudNodePositionError(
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
            .from(
              "node_positions"
            )
            .delete()
            .eq(
              "user_id",
              userData.user.id
            );

        if (error) {
          throw error;
        }
      } catch (error) {
        const message =
          getErrorMessage(
            error
          );

        setCloudNodePositionError(
          message
        );

        throw new Error(
          message
        );
      } finally {
        setSavingCloudNodePosition(
          false
        );
      }
    }, []);

  function clearCloudNodePositionError() {
    setCloudNodePositionError(
      ""
    );
  }

  return {
    savingCloudNodePosition,
    cloudNodePositionError,
    saveCloudNodePosition,
    deleteCloudNodePositions,
    clearCloudNodePositionError,
  };
}