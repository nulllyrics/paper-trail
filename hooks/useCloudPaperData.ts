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
  NodePositions,
  Paper,
  ReadingStatus,
} from "@/types/paper";

type PaperRow = {
  id: string;
  openalex_id: string | null;
  doi: string | null;
  arxiv_id: string | null;
  title: string;
  authors: string[];
  publication_year: number | null;
  url: string | null;
  tags: string[];
  memo: string;
  status: string;
  referenced_works: string[];
  created_at: string;
};

type CitationRow = {
  id: string;
  citing_paper_id: string;
  cited_paper_id: string;
};

type NodePositionRow = {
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

function mapPaperRow(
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
      row.authors ?? [],

    publicationYear:
      row.publication_year ??
      undefined,

    url:
      row.url ??
      undefined,

    tags:
      row.tags ?? [],

    memo:
      row.memo ?? "",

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

function mapCitationRow(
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

export function useCloudPaperData() {
  const [
    cloudPapers,
    setCloudPapers,
  ] = useState<Paper[]>([]);

  const [
    cloudCitations,
    setCloudCitations,
  ] = useState<Citation[]>([]);

  const [
    cloudNodePositions,
    setCloudNodePositions,
  ] = useState<NodePositions>({});

  const [
    loadingCloudData,
    setLoadingCloudData,
  ] = useState(false);

  const [
    cloudDataLoaded,
    setCloudDataLoaded,
  ] = useState(false);

  const [
    cloudError,
    setCloudError,
  ] = useState("");

  const loadCloudData =
    useCallback(async () => {
      setLoadingCloudData(true);
      setCloudError("");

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
              "id, openalex_id, doi, arxiv_id, title, authors, publication_year, url, tags, memo, status, referenced_works, created_at"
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

        if (
          citationsResult.error
        ) {
          throw citationsResult.error;
        }

        if (
          positionsResult.error
        ) {
          throw positionsResult.error;
        }

        const loadedPapers =
          (
            papersResult.data ??
            []
          ).map((row) =>
            mapPaperRow(
              row as unknown as PaperRow
            )
          );

        const loadedCitations =
          (
            citationsResult.data ??
            []
          ).map((row) =>
            mapCitationRow(
              row as unknown as CitationRow
            )
          );

        const loadedPositions =
          (
            positionsResult.data ??
            []
          ).reduce<NodePositions>(
            (
              positions,
              row
            ) => {
              const positionRow =
                row as unknown as NodePositionRow;

              positions[
                positionRow.paper_id
              ] = {
                x:
                  positionRow.x,

                y:
                  positionRow.y,
              };

              return positions;
            },
            {}
          );

        setCloudPapers(
          loadedPapers
        );

        setCloudCitations(
          loadedCitations
        );

        setCloudNodePositions(
          loadedPositions
        );

        setCloudDataLoaded(
          true
        );
      } catch (error) {
        setCloudPapers([]);
        setCloudCitations([]);
        setCloudNodePositions({});

        setCloudError(
          error instanceof Error
            ? error.message
            : "クラウドデータを読み込めませんでした。"
        );

        setCloudDataLoaded(
          false
        );
      } finally {
        setLoadingCloudData(
          false
        );
      }
    }, []);

  return {
    cloudPapers,
    cloudCitations,
    cloudNodePositions,
    loadingCloudData,
    cloudDataLoaded,
    cloudError,
    loadCloudData,
  };
}