"use client";

import AuthGuard from "@/components/AuthGuard";
import CitationForm from "@/components/CitationForm";
import CitationNetwork from "@/components/CitationNetwork";
import CloudAutoLoader from "@/components/CloudAutoLoader";
import CloudDataStatus from "@/components/CloudDataStatus";
import CloudMigration from "@/components/CloudMigration";
import DataBackup from "@/components/DataBackup";
import OpenAlexSearch from "@/components/OpenAlexSearch";
import PaperDetails from "@/components/PaperDetails";
import RecommendationList from "@/components/RecommendationList";
import ReferenceCandidates from "@/components/ReferenceCandidates";
import {useCloudCitationMutations} from "@/hooks/useCloudCitationMutations";
import {useCloudPaperMutations} from "@/hooks/useCloudPaperMutations";
import {useCloudNodePositionMutations} from "@/hooks/useCloudNodePositionMutations";
import { usePaperStorage } from "@/hooks/usePaperStorage";
import { getRecommendations } from "@/lib/recommendations";
import PaperForm from "@/components/PaperForm";

import { BookOpen, Check, Clock3, RotateCcw, Search, X } from "lucide-react";

import {useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Citation, NodePosition, NodePositions, Paper, ReadingStatus } from "@/types/paper";

type StatusFilter = "all" | ReadingStatus;

export default function HomePage() {
  const {
    papers,
    citations,
    nodePositions,
    loaded,
    addPaper,
    updatePaper,
    deletePaper,
    addCitation,
    deleteCitation,
    updateNodePosition,
    restoreData,
    resetNodePositions,
    resetData,
  } = usePaperStorage();

  const {
  savingCloudPaper,
  cloudPaperError,
  addCloudPaper,
  updateCloudPaper,
  deleteCloudPaper,
  clearCloudPaperError,
  } = useCloudPaperMutations();

  const {
  savingCloudCitation,
  cloudCitationError,
  addCloudCitation,
  deleteCloudCitation,
  clearCloudCitationError,
} = useCloudCitationMutations();

const {
  savingCloudNodePosition,
  cloudNodePositionError,
  saveCloudNodePosition,
  deleteCloudNodePositions,
  clearCloudNodePositionError,
} = useCloudNodePositionMutations();


  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [searchQuery, setSearchQuery] = useState("");

  const [selectedPaperId, setSelectedPaperId] = useState<string>();

  const [cloudDataActive, setCloudDataActive] = useState(false);

  const [cloudSaveMessage, setCloudSaveMessage] = useState("");

  const [
  cloudStartupMessage,
  setCloudStartupMessage,
] = useState(
  "クラウドデータを確認しています。"
);


  const memoSaveTimers =
  useRef<
    Map<
      string,
      ReturnType<
        typeof setTimeout
      >
    >
  >(new Map());

  const pendingCloudPaperSaves =
  useRef<
    Map<
      string,
      Promise<void>
    >
  >(new Map());

  useEffect(() => {
  const timers =
    memoSaveTimers.current;

  return () => {
    timers.forEach(
      (timer) => {
        clearTimeout(timer);
      }
    );

    timers.clear();
  };
}, []);

  const readCount = papers.filter((paper) => paper.status === "read").length;

  const readingCount = papers.filter(
    (paper) => paper.status === "reading",
  ).length;

  const unreadCount = papers.filter(
    (paper) => paper.status === "unread",
  ).length;

  const filteredPapers = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return papers.filter((paper) => {
      const matchesStatus =
        statusFilter === "all" || paper.status === statusFilter;

      if (!matchesStatus) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const searchableText = [
        paper.title,
        ...paper.authors,
        ...paper.tags,
        paper.publicationYear ? String(paper.publicationYear) : "",
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(normalizedQuery);
    });
  }, [papers, statusFilter, searchQuery]);

  const filteredCitations = useMemo(() => {
    const visiblePaperIds = new Set(filteredPapers.map((paper) => paper.id));

    return citations.filter(
      (citation) =>
        visiblePaperIds.has(citation.citingPaperId) &&
        visiblePaperIds.has(citation.citedPaperId),
    );
  }, [filteredPapers, citations]);

  const selectedPaper = useMemo(() => {
    return papers.find((paper) => paper.id === selectedPaperId);
  }, [papers, selectedPaperId]);

  function handleDeletePaper(
  paperId: string
) {
  setCloudSaveMessage("");
  clearCloudPaperError();
  clearCloudCitationError();
clearCloudNodePositionError();


  /*
   * ローカルモードでは、
   * 従来どおりすぐ削除します。
   */
  if (!cloudDataActive) {
    deletePaper(paperId);
    setSelectedPaperId(
      undefined
    );

    return;
  }

  setCloudSaveMessage(
    "論文をクラウドから削除中です。"
  );

  /*
   * クラウドからの削除に成功してから、
   * 画面とlocalStorageから削除します。
   */
  void deleteCloudPaper(
    paperId
  )
    .then(() => {
      deletePaper(paperId);

      setSelectedPaperId(
        undefined
      );

      setCloudSaveMessage(
        "論文をクラウドから削除しました。"
      );
    })
    .catch(() => {
      setCloudSaveMessage("");
    });
}

  function handleAddPaper(
  paper: Paper
) {
  addPaper(paper);

  setCloudSaveMessage("");
  clearCloudPaperError();

  if (!cloudDataActive) {
    return;
  }

  setCloudSaveMessage(
    "論文をクラウドへ追加中です。"
  );

  const savePromise =
    addCloudPaper(paper)
      .then(() => {
        setCloudSaveMessage(
          "論文をクラウドへ追加しました。"
        );
      })
      .catch((error) => {
        setCloudSaveMessage("");

        throw error;
      })
      .finally(() => {
        pendingCloudPaperSaves
          .current
          .delete(
            paper.id
          );
      });

  pendingCloudPaperSaves
    .current
    .set(
      paper.id,
      savePromise
    );

  void savePromise.catch(
    () => {
      // エラー内容はcloudPaperErrorへ保存されます。
    }
  );
}

function handleAddCitation(
  citation: Citation
) {
  /*
   * 画面とlocalStorageへ
   * 引用関係を追加します。
   */
  addCitation(citation);

  setCloudSaveMessage("");
  clearCloudCitationError();

  if (!cloudDataActive) {
    return;
  }

  setCloudSaveMessage(
    "引用関係をクラウドへ追加中です。"
  );

  void (async () => {
    try {
      /*
       * 接続先の論文がクラウドへ追加中なら、
       * 追加完了を待ちます。
       */
      const citingPaperSave =
        pendingCloudPaperSaves
          .current
          .get(
            citation.citingPaperId
          );

      const citedPaperSave =
        pendingCloudPaperSaves
          .current
          .get(
            citation.citedPaperId
          );

      if (citingPaperSave) {
        await citingPaperSave;
      }

      if (citedPaperSave) {
        await citedPaperSave;
      }

      await addCloudCitation(
        citation
      );

      setCloudSaveMessage(
        "引用関係をクラウドへ追加しました。"
      );
    } catch {
      setCloudSaveMessage("");
    }
  })();
}

function handleNodePositionChange(
  paperId: string,
  position: NodePosition
) {
  /*
   * 画面とlocalStorageは
   * ドラッグ終了直後に更新します。
   */
  updateNodePosition(
    paperId,
    position
  );

  setCloudSaveMessage("");
  clearCloudNodePositionError();

  if (!cloudDataActive) {
    return;
  }

  setCloudSaveMessage(
    "ノード位置をクラウドへ保存中です。"
  );

  void saveCloudNodePosition(
    paperId,
    position
  )
    .then(() => {
      setCloudSaveMessage(
        "ノード位置をクラウドへ保存しました。"
      );
    })
    .catch(() => {
      setCloudSaveMessage("");
    });
}

function handleResetNodePositions() {
  setCloudSaveMessage("");
  clearCloudNodePositionError();

  /*
   * ローカルモードでは、
   * 端末内の配置だけをリセットします。
   */
  if (!cloudDataActive) {
    resetNodePositions();
    return;
  }

  setCloudSaveMessage(
    "クラウドのノード配置をリセット中です。"
  );

  /*
   * クラウド削除に成功してから、
   * 画面とlocalStorageもリセットします。
   */
  void deleteCloudNodePositions()
    .then(() => {
      resetNodePositions();

      setCloudSaveMessage(
        "クラウドのノード配置をリセットしました。"
      );
    })
    .catch(() => {
      setCloudSaveMessage("");
    });
}


function handleDeleteCitation(
  citationId: string
) {
  setCloudSaveMessage("");
  clearCloudCitationError();

  if (!cloudDataActive) {
    deleteCitation(
      citationId
    );

    return;
  }

  setCloudSaveMessage(
    "引用関係をクラウドから削除中です。"
  );

  void deleteCloudCitation(
    citationId
  )
    .then(() => {
      deleteCitation(
        citationId
      );

      setCloudSaveMessage(
        "引用関係をクラウドから削除しました。"
      );
    })
    .catch(() => {
      setCloudSaveMessage("");
    });
}

  function handleUpdatePaper(
    paperId: string,
    changes: Partial<Paper>
  ) {
  /*
   * 先に画面とlocalStorageを更新します。
   */
  updatePaper(
    paperId,
    changes
  );

  setCloudSaveMessage("");
  clearCloudPaperError();

  if (!cloudDataActive) {
    return;
  }

  if (
    changes.memo !== undefined
  ) {
    const currentTimer =
      memoSaveTimers.current.get(
        paperId,
      );
    
    if (currentTimer) {
      clearTimeout(
        currentTimer
      );
    }

    setCloudSaveMessage(
      "メモの入力完了を待っています。"
    );

    const nextTimer = 
    setTimeout(() => {
      memoSaveTimers.current.delete(
        paperId
      );

      setCloudSaveMessage(
        "クラウドへ保存中..."
      );

      void updateCloudPaper(
        paperId,
        {
          memo:
          changes.memo,
        }
      )
        .then(() => {
          setCloudSaveMessage(
            "クラウドへ保存しました。"
          );
        })
        .catch(() => {
          setCloudSaveMessage("");
        });
    }, 800);

    memoSaveTimers.current.set(
      paperId,
      nextTimer
    );

    return;
  }
}

  const recommendations = useMemo(() => {
    return getRecommendations(papers, citations);
  }, [papers, citations]);

  const handleCloudAutoLoaded =
  useCallback(
    (
      cloudPapers: Paper[],
      cloudCitations: Citation[],
      cloudNodePositions:
        NodePositions
    ) => {
      restoreData(
        cloudPapers,
        cloudCitations,
        cloudNodePositions
      );

      setCloudDataActive(
        true
      );

      setCloudStartupMessage(
        "クラウドデータを自動で読み込みました。"
      );

      setCloudSaveMessage(
        "クラウドデータを使用しています。"
      );

      clearCloudPaperError();
      clearCloudCitationError();
      clearCloudNodePositionError();

      setSelectedPaperId(
        undefined
      );

      setSearchQuery("");
      setStatusFilter("all");
    },
    [
      restoreData,
      clearCloudPaperError,
      clearCloudCitationError,
      clearCloudNodePositionError,
    ]
  );

const handleCloudAutoEmpty =
  useCallback(() => {
    setCloudDataActive(false);

    setCloudStartupMessage(
      "クラウドに論文がありません。この端末のデータを引き続き表示しています。"
    );
  }, []);

const handleCloudAutoError =
  useCallback(
    (message: string) => {
      setCloudDataActive(false);

      setCloudStartupMessage(
        "クラウドの自動読込に失敗しました：" +
          message
      );
    },
    []
  );

  if (!loaded) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#071312] text-slate-100">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-white/10 border-t-teal-300" />

          <p className="mt-4 text-sm text-slate-400">
            論文データを読み込んでいます
          </p>
        </div>
      </main>
    );
  }

  return (
    <AuthGuard>
      <CloudAutoLoader
        onLoaded={handleCloudAutoLoaded}
        onEmpty={handleCloudAutoEmpty}
        onError={handleCloudAutoError}
      />

      <main className="min-h-screen bg-[#071312] text-slate-100">
        <header className="border-b border-white/10 px-5 py-7">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-teal-300">
              Paper Trail
          </p>

          <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
            論文リーディングマップ
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-2">
  <span
    className={[
      "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium",
      cloudDataActive
        ? "bg-teal-300/10 text-teal-200"
        : "bg-slate-300/10 text-slate-400",
    ].join(" ")}
  >
    <span
      className={[
        "h-2 w-2 rounded-full",
        cloudDataActive
          ? "bg-teal-300"
          : "bg-slate-500",
      ].join(" ")}
    />

    {cloudDataActive
      ? "クラウド同期中"
      : "ローカルモード"}
  </span>

  <p className="text-xs text-slate-500">
    {cloudStartupMessage}
  </p>
</div>

          <p className="mt-2 text-sm text-slate-400">
            読むほど、知識のつながりが見えてくる。
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-6 px-5 py-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => setStatusFilter("read")}
            className={[
              "rounded-2xl border p-5 text-left transition",
              statusFilter === "read"
                ? "border-teal-300/60 bg-teal-300/15"
                : "border-teal-300/20 bg-teal-300/[0.06] hover:bg-teal-300/10",
            ].join(" ")}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">読了</p>

              <Check className="h-5 w-5 text-teal-300" />
            </div>

            <p className="mt-3 text-3xl font-semibold text-teal-200">
              {readCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("reading")}
            className={[
              "rounded-2xl border p-5 text-left transition",
              statusFilter === "reading"
                ? "border-cyan-300/60 bg-cyan-300/15"
                : "border-cyan-300/20 bg-cyan-300/[0.06] hover:bg-cyan-300/10",
            ].join(" ")}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">読書中</p>

              <Clock3 className="h-5 w-5 text-cyan-300" />
            </div>

            <p className="mt-3 text-3xl font-semibold text-cyan-200">
              {readingCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("unread")}
            className={[
              "rounded-2xl border p-5 text-left transition",
              statusFilter === "unread"
                ? "border-amber-300/60 bg-amber-300/15"
                : "border-amber-300/20 bg-amber-300/[0.06] hover:bg-amber-300/10",
            ].join(" ")}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">未読</p>

              <BookOpen className="h-5 w-5 text-amber-300" />
            </div>

            <p className="mt-3 text-3xl font-semibold text-amber-200">
              {unreadCount}
            </p>
          </button>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">論文を検索</span>

              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="タイトル・著者・タグ・出版年で検索"
                className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-600 focus:border-teal-300/50"
              />
            </label>

            {(searchQuery || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
                className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm transition hover:bg-white/10"
              >
                <X className="h-4 w-4" />
                絞り込みを解除
              </button>
            )}
          </div>

          <p className="mt-4 text-sm text-slate-500">
            {papers.length}件中 {filteredPapers.length}件を表示
          </p>
        </section>
        <CitationNetwork
          papers={filteredPapers}
          citations={filteredCitations}
          nodePositions={nodePositions}
          selectedPaperId={selectedPaperId}
          onSelectPaper={setSelectedPaperId}
          onNodePositionChange={handleNodePositionChange}
          onResetNodePositions={handleResetNodePositions}
        />

        <PaperDetails
          paper={selectedPaper}
          onUpdate={handleUpdatePaper}
          onDelete={handleDeletePaper}
        />

        <ReferenceCandidates
          key={selectedPaper?.id ?? "no-selected-paper"}
          paper={selectedPaper}
          existingPapers={papers}
          citations={citations}
          onAddPaper={handleAddPaper}
          onAddCitation={handleAddCitation}
          onSelectPaper={setSelectedPaperId}
        />

        <OpenAlexSearch
          existingPapers={papers}
          onAdd={handleAddPaper}
          onAdded={setSelectedPaperId}
        />

        <PaperForm onAdd={handleAddPaper} onAdded={setSelectedPaperId} />

        <CitationForm
          papers={papers}
          citations={citations}
          onAdd={handleAddCitation}
          onDelete={handleDeleteCitation}
        />

        <DataBackup
          papers={papers}
          citations={citations}
          nodePositions={nodePositions}
          onRestore={(
            restoredPapers,
            restoredCitations,
            restoredNodePositions,
          ) => {
            restoreData(
              restoredPapers,
              restoredCitations,
              restoredNodePositions,
            );
            setSelectedPaperId(undefined);

            setSearchQuery("");
            setStatusFilter("all");
          }}
        />
{ !cloudDataActive && (
        <CloudMigration
  papers={papers}
  citations={citations}
  nodePositions={
    nodePositions
  }
/>
)}

<section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
  <h2 className="text-sm font-medium text-slate-300">
    クラウドの確認・復旧
  </h2>

  <p className="mt-2 text-xs leading-5 text-slate-500">
    通常はログイン後にクラウドデータが
    自動的に読み込まれます。
    下の機能は、同期状況の確認や
    手動での再読み込みに使用します。
  </p>
</section>

<CloudDataStatus
  localPapers={papers}
  localCitations={citations}
  localNodePositions={nodePositions}
  onApplyCloudData={(
    cloudPapers,
    cloudCitations,
    cloudNodePositions
  ) => {
    restoreData(
      cloudPapers,
      cloudCitations,
      cloudNodePositions
    );

    setCloudDataActive(true);
setCloudSaveMessage(
  "クラウドデータを使用しています。"
);
clearCloudPaperError();

    setSelectedPaperId(
      undefined
    );

    setSearchQuery("");
    setStatusFilter("all");
  }}
/>

{cloudDataActive && (
  <section className="rounded-2xl border border-sky-300/20 bg-sky-300/[0.04] p-5">
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h2 className="font-medium text-sky-100">
          クラウド保存モード
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          読書状態とメモの変更を
          Supabaseへ保存します。
        </p>
      </div>

      <span
        className={[
          "w-fit rounded-full px-3 py-1.5 text-xs font-medium",
          savingCloudPaper ||
          savingCloudCitation ||
          savingCloudNodePosition
            ? "bg-amber-300/10 text-amber-200"
            : "bg-teal-300/10 text-teal-200",
        ].join(" ")}
      >
        {savingCloudPaper ||
          savingCloudCitation ||
          savingCloudNodePosition
          ? "保存中"
          : "クラウド接続中"}
      </span>
    </div>

    {cloudSaveMessage && (
      <p className="mt-3 text-sm text-teal-200">
        {cloudSaveMessage}
      </p>
    )}

    {cloudPaperError && (
      <div className="mt-3 rounded-xl border border-red-300/20 bg-red-300/[0.06] p-4">
        <p className="text-sm leading-6 text-red-200">
          {cloudPaperError}
        </p>

        <p className="mt-2 text-xs leading-5 text-slate-500">
          画面とlocalStorageは更新されていますが、
          Supabaseへの保存に失敗しました。
          {cloudCitationError && (
  <div className="mt-3 rounded-xl border border-red-300/20 bg-red-300/[0.06] p-4">
    <p className="text-sm leading-6 text-red-200">
      {cloudCitationError}
    </p>

    <p className="mt-2 text-xs leading-5 text-slate-500">
      画面またはlocalStorageの引用関係と、
      Supabaseの内容が一致していない可能性があります。
    </p>
  </div>
)}
          {cloudNodePositionError && (
  <div className="mt-3 rounded-xl border border-red-300/20 bg-red-300/[0.06] p-4">
    <p className="text-sm leading-6 text-red-200">
      {cloudNodePositionError}
    </p>

    <p className="mt-2 text-xs leading-5 text-slate-500">
      画面とlocalStorageのノード位置は
      更新されていますが、
      Supabaseへの保存に失敗しました。
    </p>
  </div>
)}
        </p>
      </div>
    )}
  </section>
)}

        <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">登録済み論文</h2>

              <p className="mt-1 text-sm text-slate-400">
                論文 {papers.length}件・引用関係 {citations.length}件
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {statusFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className="rounded-xl border border-teal-300/20 bg-teal-300/10 px-4 py-2.5 text-sm text-teal-200 transition hover:bg-teal-300/15"
                >
                  すべて表示
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const shouldReset = window.confirm(
                    "現在の変更を破棄して、サンプルデータへ戻しますか？",
                  );

                  if (!shouldReset) {
                    return;
                  }

                  resetData();
                  setStatusFilter("all");
                  setSearchQuery("");
                  setSelectedPaperId(undefined);
                }}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
                リセット
              </button>
            </div>
          </div>

          <p className="mt-5 text-sm text-slate-500">
            {papers.length}件中 {filteredPapers.length}件を表示
          </p>

          <RecommendationList
            recommendations={recommendations}
            onSelectPaper={setSelectedPaperId}
          />

          {filteredPapers.length === 0 ? (
            <div className="mt-5 rounded-xl border border-dashed border-white/15 p-8 text-center">
              <p className="text-slate-400">該当する論文がありません。</p>

              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className="mt-4 rounded-xl bg-teal-300 px-4 py-2.5 text-sm font-medium text-slate-950"
              >
                すべて表示
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {filteredPapers.map((paper) => (
                <article
                  key={paper.id}
                  className={[
                    "rounded-xl border bg-black/20 p-4 transition",
                    paper.id === selectedPaperId
                      ? "border-teal-300/50"
                      : "border-white/10",
                  ].join(" ")}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={() => setSelectedPaperId(paper.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap gap-2">
                        {paper.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-400"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>

                      <h3 className="mt-3 font-medium leading-7">
                        {paper.title}
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-400">
                        {paper.authors.join(", ") || "著者不明"}
c
                        {paper.publicationYear
                          ? ` · ${paper.publicationYear}`
                          : ""}
                      </p>

                      {paper.memo && (
                        <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">
                          {paper.memo}
                        </p>
                      )}
                    </button>

                    <select
                      value={paper.status}
                      onChange={(event) => {
                        const status = event.target.value as ReadingStatus;

                        void handleUpdatePaper(paper.id, { status });
                      }}
                      className="shrink-0 rounded-xl border border-white/10 bg-[#10201e] px-4 py-3 text-sm outline-none focus:border-teal-300/50"
                    >
                      <option value="unread">未読</option>

                      <option value="reading">読書中</option>

                      <option value="read">読了</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
    </AuthGuard>
  );
}
