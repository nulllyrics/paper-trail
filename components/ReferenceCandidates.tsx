"use client";

import {
  BookOpen,
  Check,
  ExternalLink,
  Library,
  Plus,
  RefreshCw,
} from "lucide-react";

import { useState } from "react";

import type {
  OpenAlexErrorResponse,
  OpenAlexPaper,
  OpenAlexPapersResponse,
} from "@/types/openalex";

import type { Citation, Paper } from "@/types/paper";

type CandidateFilter = "all" | "unregistered" | "unconnected";

type CandidateSort = "citations" | "newest" | "title";

const REFERENCES_PER_PAGE = 10;

type ReferenceCandidatesProps = {
  paper?: Paper;
  existingPapers: Paper[];
  citations: Citation[];

  onAddPaper: (paper: Paper) => void;

  onAddCitation: (citation: Citation) => void;

  onSelectPaper: (paperId: string) => void;
};

function normalizeOpenAlexId(openAlexId?: string) {
  if (!openAlexId) {
    return "";
  }

  return (
    openAlexId.trim().split("/").filter(Boolean).at(-1)?.toLowerCase() ?? ""
  );
}

export default function ReferenceCandidates({
  paper,
  existingPapers,
  citations,
  onAddPaper,
  onAddCitation,
  onSelectPaper,
}: ReferenceCandidatesProps) {
  const [candidates, setCandidates] = useState<OpenAlexPaper[]>([]);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [selectedCandidateIds, setSelectedCandidateIds] = useState<Set<string>>(
    () => new Set(),
  );

  const [candidateFilter, setCandidateFilter] =
    useState<CandidateFilter>("all");

  const [candidateSort, setCandidateSort] =
    useState<CandidateSort>("citations");

  const [referencePage, setReferencePage] = useState(0);
  if (!paper) {
    return null;
  }

  const referenceIds = paper.referencedWorks ?? [];

  const totalReferencePages = Math.max(
    1,
    Math.ceil(referenceIds.length / REFERENCES_PER_PAGE),
  );

  const currentPageStart = referencePage * REFERENCES_PER_PAGE;

  const currentPageEnd = Math.min(
    currentPageStart + REFERENCES_PER_PAGE,
    referenceIds.length,
  );

  const hasPreviousPage = referencePage > 0;

  const hasNextPage = currentPageEnd < referenceIds.length;

  const existingOpenAlexIds = new Set(
    existingPapers
      .map((existingPaper) => normalizeOpenAlexId(existingPaper.openAlexId))
      .filter(Boolean),
  );

  function findRegisteredPaper(candidate: OpenAlexPaper) {
    const candidateOpenAlexId = normalizeOpenAlexId(candidate.openAlexId);

    return existingPapers.find(
      (existingPaper) =>
        normalizeOpenAlexId(existingPaper.openAlexId) === candidateOpenAlexId,
    );
  }

  function citationAlreadyExists(candidate: OpenAlexPaper) {
    if (!paper) {
      return false;
    }

    const registeredPaper = findRegisteredPaper(candidate);

    if (!registeredPaper) {
      return false;
    }

    return citations.some(
      (citation) =>
        citation.citingPaperId === paper.id &&
        citation.citedPaperId === registeredPaper.id,
    );
  }

  async function loadReferences() {
    if (referenceIds.length === 0) {
      setError("この論文には参考文献IDが保存されていません。");

      return;
    }

    setLoading(true);
    setError("");
    setCandidates([]);
    setReferencePage(0);

    try {
      const response = await fetch("/api/openalex/references", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          openAlexIds: referenceIds.slice(0, REFERENCES_PER_PAGE),
        }),
      });

      const data = (await response.json()) as
        OpenAlexPapersResponse | OpenAlexErrorResponse;

      if (!response.ok || "error" in data) {
        const message =
          "error" in data ? data.error : "参考文献を取得できませんでした。";

        throw new Error(message);
      }

      setCandidates(data.papers);

      setSelectedCandidateIds(new Set());

      if (data.papers.length === 0) {
        setError("取得できる参考文献がありませんでした。");
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "参考文献の取得中にエラーが発生しました。",
      );
    } finally {
      setLoading(false);
    }
  }
  const visibleCandidates = candidates
    .filter((candidate) => {
      const registeredPaper = findRegisteredPaper(candidate);

      const connectionExists = citationAlreadyExists(candidate);

      if (candidateFilter === "unregistered") {
        return !registeredPaper;
      }

      if (candidateFilter === "unconnected") {
        return !connectionExists;
      }

      return true;
    })
    .sort((firstCandidate, secondCandidate) => {
      if (candidateSort === "newest") {
        return (
          (secondCandidate.publicationYear ?? 0) -
          (firstCandidate.publicationYear ?? 0)
        );
      }

      if (candidateSort === "title") {
        return firstCandidate.title.localeCompare(secondCandidate.title);
      }

      return secondCandidate.citedByCount - firstCandidate.citedByCount;
    });
  const selectableCandidates = visibleCandidates.filter(
    (candidate) => !citationAlreadyExists(candidate),
  );

  const allVisibleSelected =
    selectableCandidates.length > 0 &&
    selectableCandidates.every((candidate) =>
      selectedCandidateIds.has(candidate.openAlexId),
    );

  async function moveToReferencePage(nextPage: number) {
    if (nextPage < 0 || nextPage >= totalReferencePages) {
      return;
    }

    setReferencePage(nextPage);
    setCandidates([]);
    setError("");

    setSelectedCandidateIds(new Set());

    setLoading(true);

    const nextPageStart = nextPage * REFERENCES_PER_PAGE;

    const nextPageIds = referenceIds.slice(
      nextPageStart,
      nextPageStart + REFERENCES_PER_PAGE,
    );

    try {
      const response = await fetch("/api/openalex/references", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          openAlexIds: nextPageIds,
        }),
      });

      const data = (await response.json()) as
        OpenAlexPapersResponse | OpenAlexErrorResponse;

      if (!response.ok || "error" in data) {
        const message =
          "error" in data ? data.error : "参考文献を取得できませんでした。";

        throw new Error(message);
      }

      setCandidates(data.papers);

      if (data.papers.length === 0) {
        setError("このページで取得できる参考文献がありませんでした。");
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "参考文献の取得中にエラーが発生しました。",
      );
    } finally {
      setLoading(false);
    }
  }

  function toggleCandidateSelection(candidate: OpenAlexPaper) {
    if (citationAlreadyExists(candidate)) {
      return;
    }

    setSelectedCandidateIds((currentIds) => {
      const nextIds = new Set(currentIds);

      if (nextIds.has(candidate.openAlexId)) {
        nextIds.delete(candidate.openAlexId);
      } else {
        nextIds.add(candidate.openAlexId);
      }

      return nextIds;
    });
  }

  function SelectAllVisibleCandidates() {
    setSelectedCandidateIds((currentIds) => {
      const nextIds = new Set(currentIds);

      selectableCandidates.forEach((candidate) => {
        nextIds.add(candidate.openAlexId);
      });

      return nextIds;
    });
  }

  function clearCandidateSelection() {
    setSelectedCandidateIds(new Set());
  }

  function toggleAllVisibleCandidates() {
    if (allVisibleSelected) {
      clearCandidateSelection();
      return;
    }
    SelectAllVisibleCandidates();
  }

  function addSelectedCandidates() {
    const selectedCandidates = visibleCandidates.filter(
      (candidate) =>
        selectedCandidateIds.has(candidate.openAlexId) &&
        !citationAlreadyExists(candidate),
    );

    if (selectedCandidates.length === 0) {
      return;
    }

    selectedCandidates.forEach((candidate) => {
      addCandidateToMap(candidate, false);
    });

    setSelectedCandidateIds(new Set());
  }

  function addCandidateToMap(candidate: OpenAlexPaper, selectAfterAdd = true) {
    if (!paper) {
      return;
    }

    const registeredPaper = findRegisteredPaper(candidate);

    const connectionExists = citationAlreadyExists(candidate);

    if (connectionExists) {
      return;
    }

    /*
     * すでに登録されている場合は、
     * 論文を新規登録せず引用関係だけ追加します。
     */
    if (registeredPaper) {
      const citation: Citation = {
        id: crypto.randomUUID(),
        citingPaperId: paper.id,
        citedPaperId: registeredPaper.id,
      };

      onAddCitation(citation);

      onSelectPaper(registeredPaper.id);

      return;
    }

    const newPaperId = crypto.randomUUID();

    const newPaper: Paper = {
      id: newPaperId,

      openAlexId: candidate.openAlexId,

      doi: candidate.doi,

      referencedWorks: candidate.referencedWorks,

      title: candidate.title,

      authors: candidate.authors,

      publicationYear: candidate.publicationYear,

      url: candidate.url,

      tags: candidate.topics,

      memo: "",

      status: "unread",

      createdAt: new Date().toISOString(),
    };

    const citation: Citation = {
      id: crypto.randomUUID(),

      citingPaperId: paper.id,

      citedPaperId: newPaperId,
    };

    onAddPaper(newPaper);
    onAddCitation(citation);

    if (selectAfterAdd) {
      onSelectPaper(newPaperId);
    }
  }

  return (
    <section className="rounded-2xl border border-violet-300/20 bg-violet-300/[0.04] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-300/10 text-violet-300">
            <Library className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-semibold">参考文献候補</h2>

            <p className="mt-1 text-sm leading-6 text-slate-400">
              選択中の論文が引用している文献を OpenAlexから取得します。
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadReferences}
          disabled={loading || referenceIds.length === 0}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-300 px-4 py-2.5 text-sm font-medium text-slate-950 transition enabled:hover:bg-violet-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              取得中
            </>
          ) : (
            <>
              <BookOpen className="h-4 w-4" />
              参考文献候補を取得
            </>
          )}
        </button>
      </div>

      <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4">
        <p className="text-sm text-slate-300">
          選択中：
          {paper.title}
        </p>

        <p className="mt-1 text-xs text-slate-500">
          保存されている参考文献ID：
          {referenceIds.length}件
        </p>
      </div>

      {referenceIds.length === 0 && (
        <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] p-4">
          <p className="text-sm text-amber-200">
            この論文には参考文献IDがありません。
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            OpenAlex検索から登録した論文で、
            参考文献情報が収録されている場合に利用できます。
          </p>
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-red-300/20 bg-red-300/[0.06] p-4">
          <p className="text-sm text-red-200">{error}</p>
        </div>
      )}

      {candidates.length > 0 && (
        <div className="mt-6">
          <div className="mb-4 flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-black/20 p-4 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={!hasPreviousPage || loading}
              onClick={() => {
                void moveToReferencePage(referencePage - 1);
              }}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-300 transition enabled:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              前の10件
            </button>

            <div className="text-center">
              <p className="text-sm text-slate-300">
                {referenceIds.length === 0
                  ? "0件"
                  : `${currentPageStart + 1}〜${currentPageEnd} / ${
                      referenceIds.length
                    }件`}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {referencePage + 1} / {totalReferencePages}
                ページ
              </p>
            </div>

            <button
              type="button"
              disabled={!hasNextPage || loading}
              onClick={() => {
                void moveToReferencePage(referencePage + 1);
              }}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-300 transition enabled:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              次の10件
            </button>
          </div>
          <div className="mb-4 flex flex-col justify-between gap-4 rounded-xl border border-violet-300/20 bg-violet-300/[0.06] p-4 lg:flex-row lg:items-center">
            <div>
              <p className="text-sm font-medium text-violet-100">
                候補をまとめて追加
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {selectedCandidateIds.size}
                件を選択中
                {" · "}
                表示中の選択可能候補
                {selectableCandidates.length}件
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={selectableCandidates.length === 0}
                onClick={toggleAllVisibleCandidates}
                className="rounded-xl border border-violet-300/20 bg-violet-300/10 px-4 py-2.5 text-sm text-violet-100 transition enabled:hover:bg-violet-300/15 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {allVisibleSelected ? "表示中を全解除" : "表示中を全選択"}
              </button>

              <button
                type="button"
                disabled={selectedCandidateIds.size === 0}
                onClick={clearCandidateSelection}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-300 transition enabled:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                選択を解除
              </button>

              <button
                type="button"
                disabled={selectedCandidateIds.size === 0}
                onClick={addSelectedCandidates}
                className="flex items-center justify-center gap-2 rounded-xl bg-violet-300 px-4 py-2.5 text-sm font-medium text-slate-950 transition enabled:hover:bg-violet-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                選択した候補を追加
              </button>
            </div>
          </div>

          <div className="mb-4 grid gap-3 rounded-xl border border-white/10 bg-black/20 p-4 sm:grid-cols-2">
            <label>
              <span className="mb-2 block text-xs font-medium text-slate-400">
                表示する候補
              </span>

              <select
                value={candidateFilter}
                onChange={(event) => {
                  setCandidateFilter(event.target.value as CandidateFilter);

                  setSelectedCandidateIds(new Set());
                }}
                className="w-full rounded-xl border border-white/10 bg-[#10201e] px-4 py-3 text-sm outline-none transition focus:border-violet-300/50"
              >
                <option value="all">すべて表示</option>

                <option value="unregistered">未登録のみ</option>

                <option value="unconnected">未接続のみ</option>
              </select>
            </label>

            <label>
              <span className="mb-2 block text-xs font-medium text-slate-400">
                並べ替え
              </span>

              <select
                value={candidateSort}
                onChange={(event) =>
                  setCandidateSort(event.target.value as CandidateSort)
                }
                className="w-full rounded-xl border border-white/10 bg-[#10201e] px-4 py-3 text-sm outline-none transition focus:border-violet-300/50"
              >
                <option value="citations">被引用数が多い順</option>

                <option value="newest">出版年が新しい順</option>

                <option value="title">タイトル順</option>
              </select>
            </label>
          </div>
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-medium text-slate-300">取得結果</h3>

            <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">
              {visibleCandidates.length}件
            </span>
          </div>

          {visibleCandidates.length === 0 && (
            <div className="mt-4 rounded-xl border border-dashed border-white/15 p-6 text-center">
              <p className="text-sm text-slate-400">
                条件に一致する候補がありません。
              </p>

              <button
                type="button"
                onClick={() => {
                  setCandidateFilter("all");
                  setCandidateSort("citations");
                }}
                className="mt-4 rounded-xl bg-violet-300 px-4 py-2.5 text-sm font-medium text-slate-950 transition hover:bg-violet-200"
              >
                絞り込みを解除
              </button>
            </div>
          )}

          <div className="mt-4 space-y-3">
            {visibleCandidates.map((candidate) => {
              const registered = existingOpenAlexIds.has(
                normalizeOpenAlexId(candidate.openAlexId),
              );

              const connectionExists = citationAlreadyExists(candidate);

              return (
                <article
                  key={candidate.openAlexId}
                  className="rounded-xl border border-white/10 bg-black/20 p-4"
                >
                  <label className="mb-4 flex w-fit items-center gap-2 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      checked={selectedCandidateIds.has(candidate.openAlexId)}
                      disabled={connectionExists}
                      onChange={() => {
                        toggleCandidateSelection(candidate);
                      }}
                      className="h-4 w-4 accent-violet-300 disabled:cursor-not-allowed"
                    />

                    <span>
                      {connectionExists ? "接続済み" : "一括追加の対象にする"}
                    </span>
                  </label>
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={[
                            "rounded-full px-2.5 py-1 text-xs",
                            registered
                              ? "bg-teal-300/10 text-teal-200"
                              : "bg-amber-300/10 text-amber-200",
                          ].join(" ")}
                        >
                          {registered ? "登録済み" : "未登録"}
                        </span>

                        <span className="text-xs text-slate-500">
                          被引用数：
                          {candidate.citedByCount.toLocaleString()}
                        </span>
                      </div>

                      <h4 className="mt-3 font-semibold leading-7">
                        {candidate.title}
                      </h4>

                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        {candidate.authors.length > 0
                          ? candidate.authors.slice(0, 5).join(", ")
                          : "著者不明"}

                        {candidate.authors.length > 5 ? " ほか" : ""}

                        {candidate.publicationYear
                          ? " · " + candidate.publicationYear
                          : ""}
                      </p>

                      {candidate.topics.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {candidate.topics.map((topic) => (
                            <span
                              key={topic}
                              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-400"
                            >
                              #{topic}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {candidate.url && (
                        <button
                          type="button"
                          onClick={() => {
                            window.open(
                              candidate.url,
                              "_blank",
                              "noopener,noreferrer",
                            );
                          }}
                          className="flex items-center gap-1 rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-400 transition hover:bg-white/10"
                        >
                          <ExternalLink className="h-4 w-4" />
                          論文を開く
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={connectionExists}
                        onClick={() => {
                          addCandidateToMap(candidate);

                          setSelectedCandidateIds((currentIds) => {
                            const nextIds = new Set(currentIds);

                            nextIds.delete(candidate.openAlexId);

                            return nextIds;
                          });
                        }}
                        className={[
                          "flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition",
                          connectionExists
                            ? "cursor-not-allowed border border-white/10 bg-white/10 text-slate-500"
                            : registered
                              ? "border border-teal-300/20 bg-teal-300/10 text-teal-200 hover:bg-teal-300/20"
                              : "border border-amber-300/20 bg-amber-300/10 text-amber-200 hover:bg-amber-300/20",
                        ].join(" ")}
                      >
                        {connectionExists ? (
                          <>
                            <Check className="h-4 w-4" />
                            すでに引用関係が存在
                          </>
                        ) : registered ? (
                          <>
                            <Check className="h-4 w-4" />
                            引用関係を追加
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4" />
                            未読でマップに追加
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
