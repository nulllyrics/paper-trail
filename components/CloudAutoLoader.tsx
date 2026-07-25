"use client";

import {
  useEffect,
  useRef,
} from "react";

import {
  createClient,
} from "@/lib/supabase/client";

import type {
  Citation,
  NodePositions,
  Paper,
  ReadingStatus,
} from "@/types/paper";

type CloudAutoLoaderProps = {
  onLoaded: (
    papers: Paper[],
    citations: Citation[],
    nodePositions: NodePositions
  ) => void;

  onEmpty: () => void;

  onError: (
    message: string
  ) => void;
};

type PaperRow = {
  id: string;
  openalex_id: string | null;
  doi: string | null;
  arxiv_id: string | null;
  referenced_works: string[] | null;
  title: string;
  authors: string[] | null;
  publication_year: number | null;
  url: string | null;
  tags: string[] | null;
  memo: string | null;
  status: string;
  created_at: string;
};

type CitationRow = {
  id: string;
  citing_paper_id: string;
  cited_paper_id: string;
};

type PositionRow = {
  paper_id: string;
  x: number;
  y: number;
};

function isReadingStatus(
  value: string
): value is ReadingStatus {
  return (
    value === "unread" ||
    value === "reading" ||
    value === "read"
  );
}

function mapPaper(
  row: PaperRow
): Paper {
  return {
    id: row.id,

    openAlexId:
      row.openalex_id ??
      undefined,

    doi:
      row.doi ??
      undefined,

    arxivId:
      row.arxiv_id ??
      undefined,

    referencedWorks:
      row.referenced_works ??
      [],

    title:
      row.title,

    authors:
      row.authors ??
      [],

    publicationYear:
      row.publication_year ??
      undefined,

    url:
      row.url ??
      undefined,

    tags:
      row.tags ??
      [],

    memo:
      row.memo ??
      "",

    status:
      isReadingStatus(
        row.status
      )
        ? row.status
        : "unread",

    createdAt:
      row.created_at,
  };
}

function mapCitation(
  row: CitationRow
): Citation {
  return {
    id:
      row.id,

    citingPaperId:
      row.citing_paper_id,

    citedPaperId:
      row.cited_paper_id,
  };
}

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

  return "クラウドデータを自動で読み込めませんでした。";
}

export default function CloudAutoLoader({
  onLoaded,
  onEmpty,
  onError,
}: CloudAutoLoaderProps) {
  const startedRef =
    useRef(false);

  useEffect(() => {
    if (startedRef.current) {
      return;
    }

    startedRef.current = true;

    let active = true;

    async function loadCloudData() {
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

        const [
          papersResult,
          citationsResult,
          positionsResult,
        ] = await Promise.all([
          supabase
            .from("papers")
            .select(
              "id, openalex_id, doi, arxiv_id, referenced_works, title, authors, publication_year, url, tags, memo, status, created_at"
            )
            .order(
              "created_at",
              {
                ascending: true,
              }
            ),

          supabase
            .from("citations")
            .select(
              "id, citing_paper_id, cited_paper_id"
            )
            .order(
              "created_at",
              {
                ascending: true,
              }
            ),

          supabase
            .from(
              "node_positions"
            )
            .select(
              "paper_id, x, y"
            ),
        ]);

        if (papersResult.error) {
          throw papersResult.error;
        }

        if (citationsResult.error) {
          throw citationsResult.error;
        }

        if (positionsResult.error) {
          throw positionsResult.error;
        }

        if (!active) {
          return;
        }

        const papers =
          (
            papersResult.data ??
            []
          ).map((row) =>
            mapPaper(
              row as unknown as PaperRow
            )
          );

        /*
         * クラウドに論文がない場合は、
         * ローカルデータを空配列で
         * 上書きしません。
         */
        if (papers.length === 0) {
          onEmpty();
          return;
        }

        const paperIds =
          new Set(
            papers.map(
              (paper) =>
                paper.id
            )
          );

        const citations =
          (
            citationsResult.data ??
            []
          )
            .map((row) =>
              mapCitation(
                row as unknown as CitationRow
              )
            )
            .filter(
              (citation) =>
                paperIds.has(
                  citation.citingPaperId
                ) &&
                paperIds.has(
                  citation.citedPaperId
                )
            );

        const nodePositions =
          (
            positionsResult.data ??
            []
          ).reduce<NodePositions>(
            (
              positions,
              row
            ) => {
              const positionRow =
                row as unknown as PositionRow;

              if (
                paperIds.has(
                  positionRow.paper_id
                )
              ) {
                positions[
                  positionRow.paper_id
                ] = {
                  x:
                    positionRow.x,

                  y:
                    positionRow.y,
                };
              }

              return positions;
            },
            {}
          );

        onLoaded(
          papers,
          citations,
          nodePositions
        );
      } catch (error) {
        if (!active) {
          return;
        }

        onError(
          getErrorMessage(
            error
          )
        );
      }
    }

    void loadCloudData();

    return () => {
      active = false;
    };
  }, [
    onLoaded,
    onEmpty,
    onError,
  ]);

  return null;
}