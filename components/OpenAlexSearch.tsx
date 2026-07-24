"use client";

import { BookOpen, Check, Search } from "lucide-react";

import { useMemo, useState } from "react";

import type { Paper } from "@/types/paper";

type SearchResult = {
  openAlexId: string;
  doi?: string;
  title: string;
  authors: string[];
  publicationYear?: number;
  url?: string;
  citedByCount: number;
  topics: string[];
  referencedWorks?: string[];
};

type SearchResponse = {
  papers: SearchResult[];
};

type ErrorResponse = {
  error: string;
};

type OpenAlexSearchProps = {
  existingPapers: Paper[];

  onAdd: (paper: Paper) => void;

  onAdded: (paperId: string) => void;
};

function normalizeDoi(doi?: string) {
  return doi
    ?.trim()
    .toLowerCase()
    .replace(/^https?:\/\/doi\.org\//, "");
}

export default function OpenAlexSearch({
  existingPapers,
  onAdd,
  onAdded,
}: OpenAlexSearchProps) {
  const [query, setQuery] = useState("");

  const [results, setResults] = useState<SearchResult[]>([]);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const existingOpenAlexIds = useMemo(() => {
    return new Set(
      existingPapers
        .map((paper) => paper.openAlexId)
        .filter((value): value is string => Boolean(value)),
    );
  }, [existingPapers]);

  const existingDois = useMemo(() => {
    return new Set(
      existingPapers
        .map((paper) => normalizeDoi(paper.doi))
        .filter((value): value is string => Boolean(value)),
    );
  }, [existingPapers]);

  function isRegistered(result: SearchResult) {
    if (existingOpenAlexIds.has(result.openAlexId)) {
      return true;
    }

    const doi = normalizeDoi(result.doi);

    if (doi && existingDois.has(doi)) {
      return true;
    }

    return false;
  }

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedQuery = query.trim();

    if (!normalizedQuery) {
      setError("論文タイトルまたはキーワードを入力してください。");

      return;
    }

    setLoading(true);
    setError("");
    setResults([]);

    try {
      const path = "/api/openalex/search";

      const parameters = new URLSearchParams({
        q: normalizedQuery,
      });

      const response = await fetch(`${path}?${parameters.toString()}`);

      const data = (await response.json()) as SearchResponse | ErrorResponse;

      if (!response.ok || "error" in data) {
        const message =
          "error" in data ? data.error : "論文検索に失敗しました。";

        throw new Error(message);
      }

      setResults(data.papers);

      if (data.papers.length === 0) {
        setError("条件に一致する論文が見つかりませんでした。");
      }
    } catch (searchError) {
      if (searchError instanceof Error) {
        setError(searchError.message);
      } else {
        setError("論文検索中にエラーが発生しました。");
      }
    } finally {
      setLoading(false);
    }
  }

  function addSearchResult(result: SearchResult) {
    if (isRegistered(result)) {
      return;
    }

    const paperId = crypto.randomUUID();

    const newPaper: Paper = {
      id: paperId,
      openAlexId: result.openAlexId,
      doi: result.doi,
      referencedWorks: result.referencedWorks,
      title: result.title,
      authors: result.authors,
      publicationYear: result.publicationYear,
      url: result.url,
      tags: result.topics,
      memo: "",
      status: "unread",
      createdAt: new Date().toISOString(),
    };

    onAdd(newPaper);
    onAdded(paperId);
  }

  return (
    <section className="rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.04] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-300/10 text-cyan-300">
          <Search className="h-5 w-5" />
        </div>

        <div>
          <h2 className="font-semibold">OpenAlexから論文を探す</h2>

          <p className="mt-1 text-sm leading-6 text-slate-400">
            論文タイトルまたはキーワードで検索できます。
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSearch}
        className="mt-6 flex flex-col gap-3 sm:flex-row"
      >
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);

            setError("");
          }}
          placeholder="例：Attention Is All You Need"
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50"
        />

        <button
          type="submit"
          disabled={loading}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-5 py-3 font-medium text-slate-950 transition enabled:hover:bg-cyan-200 disabled:cursor-wait disabled:opacity-60"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950/20 border-t-slate-950" />
              検索中
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              検索
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-4 rounded-xl border border-red-300/20 bg-red-300/[0.06] p-4">
          <p className="text-sm text-red-200">{error}</p>
        </div>
      )}

      {results.length > 0 && (
        <div className="mt-6">
          <p className="text-sm text-slate-400">
            検索結果：
            {results.length}件
          </p>

          <div className="mt-4 space-y-3">
            {results.map((result) => {
              const registered = isRegistered(result);

              return (
                <article
                  key={result.openAlexId}
                  className="rounded-xl border border-white/10 bg-black/20 p-4"
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-cyan-300/10 px-2.5 py-1 text-xs text-cyan-200">
                          OpenAlex
                        </span>

                        <span className="text-xs text-slate-500">
                          被引用数：
                          {result.citedByCount.toLocaleString()}
                        </span>
                      </div>

                      <h3 className="mt-3 font-semibold leading-7">
                        {result.title}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        {result.authors.length > 0
                          ? result.authors.slice(0, 5).join(", ")
                          : "著者不明"}

                        {result.authors.length > 5 ? " ほか" : ""}

                        {result.publicationYear
                          ? ` · ${result.publicationYear}`
                          : ""}
                      </p>

                      {result.doi && (
                        <p className="mt-2 break-all text-xs text-slate-500">
                          DOI：
                          {normalizeDoi(result.doi)}
                        </p>
                      )}

                      {result.topics.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {result.topics.map((topic) => (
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

                    {result.topics.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {result.topics.map((topic) => (
                          <span
                            key={topic}
                            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-400"
                          >
                            #{topic}
                          </span>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={registered}
                      onClick={() => addSearchResult(result)}
                      className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-300 px-4 py-2.5 text-sm font-medium text-slate-950 transition enabled:hover:bg-teal-200 disabled:cursor-not-allowed disabled:bg-teal-300/15 disabled:text-teal-200"
                    >
                      {registered ? (
                        <>
                          <Check className="h-4 w-4" />
                          登録済み
                        </>
                      ) : (
                        <>
                          <BookOpen className="h-4 w-4" />
                          未読で登録
                        </>
                      )}
                    </button>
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
