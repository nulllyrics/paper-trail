"use client";

import {
  Link2,
  Plus,
  Trash2,
} from "lucide-react";

import {
  useMemo,
  useState,
} from "react";

import type {
  Citation,
  Paper,
} from "@/types/paper";

type CitationFormProps = {
  papers: Paper[];
  citations: Citation[];

  onAdd: (
    citation: Citation
  ) => void;

  onDelete: (
    citationId: string
  ) => void;
};

export default function CitationForm({
  papers,
  citations,
  onAdd,
  onDelete,
}: CitationFormProps) {
  const [
    citingPaperId,
    setCitingPaperId,
  ] = useState("");

  const [
    citedPaperId,
    setCitedPaperId,
  ] = useState("");

  const [
    message,
    setMessage,
  ] = useState("");

  const paperMap = useMemo(() => {
    return new Map(
      papers.map((paper) => [
        paper.id,
        paper,
      ])
    );
  }, [papers]);

  function handleSubmit(
    event:
      React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setMessage("");

    if (
      !citingPaperId ||
      !citedPaperId
    ) {
      setMessage(
        "2本の論文を選択してください。"
      );

      return;
    }

    if (
      citingPaperId === citedPaperId
    ) {
      setMessage(
        "同じ論文同士は接続できません。"
      );

      return;
    }

    const alreadyExists =
      citations.some(
        (citation) =>
          citation.citingPaperId ===
            citingPaperId &&
          citation.citedPaperId ===
            citedPaperId
      );

    if (alreadyExists) {
      setMessage(
        "その引用関係はすでに登録されています。"
      );

      return;
    }

    const newCitation: Citation = {
      id: crypto.randomUUID(),
      citingPaperId,
      citedPaperId,
    };

    onAdd(newCitation);

    setCitingPaperId("");
    setCitedPaperId("");

    setMessage(
      "引用関係を追加しました。"
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cyan-300/10 text-cyan-300">
          <Link2 className="h-5 w-5" />
        </div>

        <div>
          <h2 className="font-semibold">
            引用関係を編集
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-400">
            矢印は「引用する論文」から
            「引用された論文」へ向きます。
          </p>
        </div>
      </div>

      {papers.length < 2 ? (
        <div className="mt-6 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] p-4">
          <p className="text-sm text-amber-200">
            引用関係を作成するには、
            2本以上の論文を登録してください。
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-6"
        >
          <div className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <label>
              <span className="mb-2 block text-sm font-medium text-slate-300">
                引用する論文
              </span>

              <select
                value={citingPaperId}
                onChange={(event) => {
                  setCitingPaperId(
                    event.target.value
                  );

                  setMessage("");

                  if (
                    event.target.value ===
                    citedPaperId
                  ) {
                    setCitedPaperId("");
                  }
                }}
                className="w-full rounded-xl border border-white/10 bg-[#10201e] px-4 py-3 text-sm outline-none transition focus:border-cyan-300/50"
              >
                <option value="">
                  選択してください
                </option>

                {papers.map((paper) => (
                  <option
                    key={paper.id}
                    value={paper.id}
                  >
                    {paper.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="pb-3 text-center text-xl text-cyan-300">
              →
            </div>

            <label>
              <span className="mb-2 block text-sm font-medium text-slate-300">
                引用された論文
              </span>

              <select
                value={citedPaperId}
                onChange={(event) => {
                  setCitedPaperId(
                    event.target.value
                  );

                  setMessage("");
                }}
                className="w-full rounded-xl border border-white/10 bg-[#10201e] px-4 py-3 text-sm outline-none transition focus:border-cyan-300/50"
              >
                <option value="">
                  選択してください
                </option>

                {papers.map((paper) => (
                  <option
                    key={paper.id}
                    value={paper.id}
                    disabled={
                      paper.id ===
                      citingPaperId
                    }
                  >
                    {paper.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {message && (
            <p
              className={[
                "mt-4 text-sm",
                message ===
                "引用関係を追加しました。"
                  ? "text-teal-300"
                  : "text-red-300",
              ].join(" ")}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            className="mt-5 flex items-center gap-2 rounded-xl bg-cyan-300 px-5 py-3 font-medium text-slate-950 transition hover:bg-cyan-200"
          >
            <Plus className="h-4 w-4" />
            引用関係を追加
          </button>
        </form>
      )}

      <div className="my-6 h-px bg-white/10" />

      <div>
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-sm font-medium text-slate-300">
            登録済みの引用関係
          </h3>

          <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">
            {citations.length}件
          </span>
        </div>

        {citations.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/15 p-6 text-center">
            <p className="text-sm text-slate-500">
              引用関係はまだ登録されていません。
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {citations.map((citation) => {
              const citingPaper =
                paperMap.get(
                  citation.citingPaperId
                );

              const citedPaper =
                paperMap.get(
                  citation.citedPaperId
                );

              if (
                !citingPaper ||
                !citedPaper
              ) {
                return null;
              }

              return (
                <article
                  key={citation.id}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-4"
                >
                  <Link2 className="h-4 w-4 shrink-0 text-cyan-300" />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {citingPaper.title}
                    </p>

                    <p className="my-1 text-xs text-slate-500">
                      ↓ 引用
                    </p>

                    <p className="truncate text-sm text-slate-300">
                      {citedPaper.title}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const shouldDelete =
                        window.confirm(
                          "この引用関係を削除しますか？"
                        );

                      if (shouldDelete) {
                        onDelete(
                          citation.id
                        );
                      }
                    }}
                    aria-label="引用関係を削除"
                    title="引用関係を削除"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-red-300/20 bg-red-300/10 text-red-200 transition hover:bg-red-300/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}