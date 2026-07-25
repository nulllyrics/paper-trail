"use client";

import {
  useCallback,
  useState,
} from "react";

import {
  createClient,
} from "@/lib/supabase/client";

import type {
  Paper,
} from "@/types/paper";

type CloudPaperChanges = Partial<
  Pick<
    Paper,
    | "openAlexId"
    | "doi"
    | "arxivId"
    | "referencedWorks"
    | "title"
    | "authors"
    | "publicationYear"
    | "url"
    | "tags"
    | "memo"
    | "status"
  >
>;

type PaperInsertRow = {
  id: string;
  user_id: string;
  openalex_id: string | null;
  doi: string | null;
  arxiv_id: string | null;
  referenced_works: string[];
  title: string;
  authors: string[];
  publication_year: number | null;
  url: string | null;
  tags: string[];
  memo: string;
  status: Paper["status"];
  created_at: string;
};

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

  return "クラウドへの保存中にエラーが発生しました。";
}

function createPaperInsertRow(
  paper: Paper,
  userId: string
): PaperInsertRow {
  return {
    id: paper.id,
    user_id: userId,

    openalex_id:
      paper.openAlexId ??
      null,

    doi:
      paper.doi ??
      null,

    arxiv_id:
      paper.arxivId ??
      null,

    referenced_works:
      paper.referencedWorks ??
      [],

    title:
      paper.title,

    authors:
      paper.authors,

    publication_year:
      paper.publicationYear ??
      null,

    url:
      paper.url ??
      null,

    tags:
      paper.tags,

    memo:
      paper.memo,

    status:
      paper.status,

    created_at:
      paper.createdAt,
  };
}

function createPaperUpdateRow(
  changes: CloudPaperChanges
) {
  const updateRow: Record<
    string,
    unknown
  > = {};

  if (
    changes.openAlexId !==
    undefined
  ) {
    updateRow.openalex_id =
      changes.openAlexId ||
      null;
  }

  if (changes.doi !== undefined) {
    updateRow.doi =
      changes.doi ||
      null;
  }

  if (
    changes.arxivId !==
    undefined
  ) {
    updateRow.arxiv_id =
      changes.arxivId ||
      null;
  }

  if (
    changes.referencedWorks !==
    undefined
  ) {
    updateRow.referenced_works =
      changes.referencedWorks;
  }

  if (
    changes.title !== undefined
  ) {
    updateRow.title =
      changes.title;
  }

  if (
    changes.authors !== undefined
  ) {
    updateRow.authors =
      changes.authors;
  }

  if (
    changes.publicationYear !==
    undefined
  ) {
    updateRow.publication_year =
      changes.publicationYear;
  }

  if (changes.url !== undefined) {
    updateRow.url =
      changes.url ||
      null;
  }

  if (
    changes.tags !== undefined
  ) {
    updateRow.tags =
      changes.tags;
  }

  if (
    changes.memo !== undefined
  ) {
    updateRow.memo =
      changes.memo;
  }

  if (
    changes.status !== undefined
  ) {
    updateRow.status =
      changes.status;
  }

  return updateRow;
}

export function useCloudPaperMutations() {
  const [
    savingCloudPaper,
    setSavingCloudPaper,
  ] = useState(false);

  const [
    cloudPaperError,
    setCloudPaperError,
  ] = useState("");

  const addCloudPaper =
    useCallback(
      async (
        paper: Paper
      ) => {
        setSavingCloudPaper(true);
        setCloudPaperError("");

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

          const insertRow =
            createPaperInsertRow(
              paper,
              userData.user.id
            );

          const {
            error,
          } =
            await supabase
              .from("papers")
              .insert(
                insertRow
              );

          if (error) {
            throw error;
          }
        } catch (error) {
          const message =
            getErrorMessage(error);

          setCloudPaperError(
            message
          );

          throw new Error(
            message
          );
        } finally {
          setSavingCloudPaper(
            false
          );
        }
      },
      []
    );

  const updateCloudPaper =
    useCallback(
      async (
        paperId: string,
        changes:
          CloudPaperChanges
      ) => {
        const updateRow =
          createPaperUpdateRow(
            changes
          );

        if (
          Object.keys(
            updateRow
          ).length === 0
        ) {
          return;
        }

        setSavingCloudPaper(true);
        setCloudPaperError("");

        const supabase =
          createClient();

        try {
          const {
  data,
  error,
} =
  await supabase
    .from("papers")
    .update(updateRow)
    .eq("id", paperId)
    .select("id");

if (error) {
  throw error;
}

if (
  !data ||
  data.length === 0
) {
  throw new Error(
    "更新対象の論文がクラウドに見つかりませんでした。クラウドデータを画面へ適用してから再度お試しください。"
  );
}
        } catch (error) {
          const message =
            getErrorMessage(error);

          setCloudPaperError(
            message
          );

          throw new Error(
            message
          );
        } finally {
          setSavingCloudPaper(
            false
          );
        }
      },
      []
    );

  const deleteCloudPaper =
    useCallback(
      async (
        paperId: string
      ) => {
        setSavingCloudPaper(true);
        setCloudPaperError("");

        const supabase =
          createClient();

        try {
          const {
            error,
          } =
            await supabase
              .from("papers")
              .delete()
              .eq("id", paperId);

          if (error) {
            throw error;
          }
        } catch (error) {
          const message =
            getErrorMessage(error);

          setCloudPaperError(
            message
          );

          throw new Error(
            message
          );
        } finally {
          setSavingCloudPaper(
            false
          );
        }
      },
      []
    );

  function clearCloudPaperError() {
    setCloudPaperError("");
  }

  return {
    savingCloudPaper,
    cloudPaperError,
    addCloudPaper,
    updateCloudPaper,
    deleteCloudPaper,
    clearCloudPaperError,
  };
}