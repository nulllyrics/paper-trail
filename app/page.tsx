"use client";

import AuthGuard from "@/components/AuthGuard";
import CitationForm from "@/components/CitationForm";
import CitationNetwork from "@/components/CitationNetwork";
import DataBackup from "@/components/DataBackup";
import OpenAlexSearch from "@/components/OpenAlexSearch";
import PaperDetails from "@/components/PaperDetails";
import RecommendationList from "@/components/RecommendationList";
import ReferenceCandidates from "@/components/ReferenceCandidates";
import { usePaperStorage } from "@/hooks/usePaperStorage";
import { getRecommendations } from "@/lib/recommendations";
import PaperForm from "@/components/PaperForm";

import { BookOpen, Check, Clock3, RotateCcw, Search, X } from "lucide-react";

import { useMemo, useState } from "react";

import type { ReadingStatus } from "@/types/paper";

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

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [searchQuery, setSearchQuery] = useState("");

  const [selectedPaperId, setSelectedPaperId] = useState<string>();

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

  function handleDeletePaper(paperId: string) {
    deletePaper(paperId);
    setSelectedPaperId(undefined);
  }

  const recommendations = useMemo(() => {
    return getRecommendations(papers, citations);
  }, [papers, citations]);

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
      <main className="min-h-screen bg-[#071312] text-slate-100">
        <header className="border-b border-white/10 px-5 py-7">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-teal-300">
              Paper Trail
          </p>

          <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
            論文リーディングマップ
          </h1>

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
          onNodePositionChange={updateNodePosition}
          onResetNodePositions={resetNodePositions}
        />

        <PaperDetails
          paper={selectedPaper}
          onUpdate={updatePaper}
          onDelete={handleDeletePaper}
        />

        <ReferenceCandidates
          key={selectedPaper?.id ?? "no-selected-paper"}
          paper={selectedPaper}
          existingPapers={papers}
          citations={citations}
          onAddPaper={addPaper}
          onAddCitation={addCitation}
          onSelectPaper={setSelectedPaperId}
        />

        <OpenAlexSearch
          existingPapers={papers}
          onAdd={addPaper}
          onAdded={setSelectedPaperId}
        />

        <PaperForm onAdd={addPaper} onAdded={setSelectedPaperId} />

        <CitationForm
          papers={papers}
          citations={citations}
          onAdd={addCitation}
          onDelete={deleteCitation}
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

                        updatePaper(paper.id, {
                          status,
                        });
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
