"use client";

import {
  CloudUpload,
  ShieldCheck,
} from "lucide-react";

import {
  useState,
} from "react";

import {
  createClient,
} from "@/lib/supabase/client";

import type {
  Citation,
  NodePositions,
  Paper,
} from "@/types/paper";

type CloudMigrationProps = {
  papers: Paper[];
  citations: Citation[];
  nodePositions: NodePositions;
};

type MessageType =
  | "success"
  | "error"
  | "";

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

  return "クラウド移行中にエラーが発生しました。";
}

export default function CloudMigration({
  papers,
  citations,
  nodePositions,
}: CloudMigrationProps) {
  const [
    migrating,
    setMigrating,
  ] = useState(false);

  const [
    message,
    setMessage,
  ] = useState("");

  const [
    messageType,
    setMessageType,
  ] = useState<MessageType>("");

  async function migrateToCloud() {
    if (papers.length === 0) {
      setMessage(
        "移行する論文がありません。"
      );

      setMessageType("error");
      return;
    }

    const shouldMigrate =
      window.confirm(
        "この端末の論文・引用関係・ノード位置をSupabaseへコピーしますか？\n\n移行成功後も、この端末のlocalStorageデータは残ります。"
      );

    if (!shouldMigrate) {
      return;
    }

    setMigrating(true);
    setMessage("");
    setMessageType("");

    const supabase =
      createClient();

    const insertedPaperIds:
      string[] = [];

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
          "ログイン状態を確認できませんでした。再度ログインしてください。"
        );
      }

      const userId =
        userData.user.id;

      /*
       * クラウド側に既存データがある場合は、
       * 意図しない重複を防ぐため移行を中止します。
       */
      const [
        papersCheck,
        citationsCheck,
        positionsCheck,
      ] = await Promise.all([
        supabase
          .from("papers")
          .select("id")
          .limit(1),

        supabase
          .from("citations")
          .select("id")
          .limit(1),

        supabase
          .from("node_positions")
          .select("paper_id")
          .limit(1),
      ]);

      if (papersCheck.error) {
        throw papersCheck.error;
      }

      if (citationsCheck.error) {
        throw citationsCheck.error;
      }

      if (positionsCheck.error) {
        throw positionsCheck.error;
      }

      const cloudHasData =
        (papersCheck.data?.length ??
          0) > 0 ||
        (citationsCheck.data
          ?.length ?? 0) > 0 ||
        (positionsCheck.data
          ?.length ?? 0) > 0;

      if (cloudHasData) {
        throw new Error(
          "クラウド側にはすでにデータがあります。重複を防ぐため移行を中止しました。"
        );
      }

      /*
       * ローカルの文字列IDを、
       * Supabaseで使えるUUIDへ変換します。
       */
      const paperIdMap =
        new Map<string, string>();

      papers.forEach((paper) => {
        paperIdMap.set(
          paper.id,
          crypto.randomUUID()
        );
      });

      const paperRows =
        papers.map((paper) => {
          const cloudPaperId =
            paperIdMap.get(
              paper.id
            );

          if (!cloudPaperId) {
            throw new Error(
              "論文IDの変換に失敗しました。"
            );
          }

          insertedPaperIds.push(
            cloudPaperId
          );

          return {
            id:
              cloudPaperId,

            user_id:
              userId,

            openalex_id:
              paper.openAlexId ??
              null,

            doi:
              paper.doi ??
              null,

            arxiv_id:
              paper.arxivId ??
              null,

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

            referenced_works:
              paper.referencedWorks ??
              [],

            created_at:
              paper.createdAt,
          };
        });

      const {
        error: papersError,
      } =
        await supabase
          .from("papers")
          .insert(paperRows);

      if (papersError) {
        throw papersError;
      }

      /*
       * 引用関係の論文IDも、
       * 変換後のUUIDへ置き換えます。
       */
      const citationRows =
        citations
          .map((citation) => {
            const citingPaperId =
              paperIdMap.get(
                citation
                  .citingPaperId
              );

            const citedPaperId =
              paperIdMap.get(
                citation
                  .citedPaperId
              );

            if (
              !citingPaperId ||
              !citedPaperId ||
              citingPaperId ===
                citedPaperId
            ) {
              return null;
            }

            return {
              id:
                crypto.randomUUID(),

              user_id:
                userId,

              citing_paper_id:
                citingPaperId,

              cited_paper_id:
                citedPaperId,
            };
          })
          .filter(
            (
              row
            ): row is {
              id: string;
              user_id: string;
              citing_paper_id: string;
              cited_paper_id: string;
            } => row !== null
          );

      if (
        citationRows.length > 0
      ) {
        const {
          error: citationsError,
        } =
          await supabase
            .from("citations")
            .insert(
              citationRows
            );

        if (citationsError) {
          throw citationsError;
        }
      }

      /*
       * ノード位置のキーも、
       * 新しい論文UUIDへ変換します。
       */
      const positionRows =
        Object.entries(
          nodePositions
        )
          .map(
            ([
              localPaperId,
              position,
            ]) => {
              const cloudPaperId =
                paperIdMap.get(
                  localPaperId
                );

              if (!cloudPaperId) {
                return null;
              }

              return {
                user_id:
                  userId,

                paper_id:
                  cloudPaperId,

                x:
                  position.x,

                y:
                  position.y,
              };
            }
          )
          .filter(
            (
              row
            ): row is {
              user_id: string;
              paper_id: string;
              x: number;
              y: number;
            } => row !== null
          );

      if (
        positionRows.length > 0
      ) {
        const {
          error: positionsError,
        } =
          await supabase
            .from(
              "node_positions"
            )
            .insert(
              positionRows
            );

        if (positionsError) {
          throw positionsError;
        }
      }

      setMessage(
        "クラウド移行が完了しました。論文" +
          String(
            paperRows.length
          ) +
          "件、引用関係" +
          String(
            citationRows.length
          ) +
          "件、ノード位置" +
          String(
            positionRows.length
          ) +
          "件を保存しました。"
      );

      setMessageType(
        "success"
      );
    } catch (migrationError) {
      /*
       * 論文追加後に途中で失敗した場合、
       * 追加した論文を削除します。
       *
       * 外部キーのon delete cascadeにより、
       * 引用関係とノード位置も削除されます。
       */
      if (
        insertedPaperIds.length >
        0
      ) {
        await supabase
          .from("papers")
          .delete()
          .in(
            "id",
            insertedPaperIds
          );
      }

      setMessage(
        getErrorMessage(
          migrationError
        )
      );

      setMessageType(
        "error"
      );
    } finally {
      setMigrating(false);
    }
  }

  return (
    <section className="rounded-2xl border border-sky-300/20 bg-sky-300/[0.04] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-300/10 text-sky-300">
            <CloudUpload className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-semibold">
              クラウドへ移行
            </h2>

            <p className="mt-1 text-sm leading-6 text-slate-400">
              この端末に保存されている
              Paper Trailデータを
              Supabaseへコピーします。
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={
            migrating ||
            papers.length === 0
          }
          onClick={
            migrateToCloud
          }
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-300 px-5 py-3 text-sm font-medium text-slate-950 transition enabled:hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {migrating ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950/20 border-t-slate-950" />
              移行中
            </>
          ) : (
            <>
              <CloudUpload className="h-4 w-4" />
              この端末のデータを移行
            </>
          )}
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-xs text-slate-500">
            移行対象の論文
          </p>

          <p className="mt-2 text-xl font-semibold text-slate-200">
            {papers.length}件
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-xs text-slate-500">
            移行対象の引用関係
          </p>

          <p className="mt-2 text-xl font-semibold text-slate-200">
            {citations.length}件
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-xs text-slate-500">
            移行対象の位置
          </p>

          <p className="mt-2 text-xl font-semibold text-slate-200">
            {
              Object.keys(
                nodePositions
              ).length
            }
            件
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-xl border border-sky-300/15 bg-black/20 p-4">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />

        <p className="text-xs leading-5 text-slate-400">
          クラウド側に既存データがある場合は、
          重複を防ぐため移行を中止します。
          移行成功後もlocalStorageと
          JSONバックアップは削除されません。
        </p>
      </div>

      {message && (
        <div
          className={[
            "mt-4 rounded-xl border p-4",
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
    </section>
  );
}