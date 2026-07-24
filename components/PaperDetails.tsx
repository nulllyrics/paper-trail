"use client";

import {
  BookOpen,
  Calendar,
  ExternalLink,
  Trash2,
  UserRound,
} from "lucide-react";

import type {
  Paper,
} from "@/types/paper";

type PaperDetailsProps = {
  paper?: Paper;

  onUpdate: (
    paperId: string,
    changes: Partial<Paper>
  ) => void;

  onDelete: (
    paperId: string
  ) => void;
};

function getStatusLabel(
  status: Paper["status"]
) {
  if (status === "read") {
    return "読了";
  }

  if (status === "reading") {
    return "読書中";
  }

  return "未読";
}

function getStatusClassName(
  status: Paper["status"]
) {
  if (status === "read") {
    return "bg-teal-300/10 text-teal-200";
  }

  if (status === "reading") {
    return "bg-cyan-300/10 text-cyan-200";
  }

  return "bg-amber-300/10 text-amber-200";
}

export default function PaperDetails({
  paper,
  onUpdate,
  onDelete,
}: PaperDetailsProps) {
  if (!paper) {
    return (
      <section className="rounded-2xl border border-dashed border-white/15 bg-white/[0.025] p-8 text-center">
        <BookOpen className="mx-auto h-6 w-6 text-slate-500" />

        <p className="mt-4 text-slate-300">
          論文が選択されていません。
        </p>

        <p className="mt-2 text-sm text-slate-500">
          引用ネットワーク内の論文をクリックしてください。
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">
            Selected paper
          </p>

          <h2 className="mt-3 text-xl font-semibold leading-8">
            {paper.title}
          </h2>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <span
            className={[
              "w-fit rounded-full px-3 py-1.5 text-xs font-semibold",
              getStatusClassName(
                paper.status
              ),
            ].join(" ")}
          >
            {getStatusLabel(
              paper.status
            )}
          </span>

          {paper.url && (
  <button
    type="button"
    onClick={() => {
      window.open(
        paper.url,
        "_blank",
        "noopener,noreferrer"
      );
    }}
    className="flex items-center gap-2 rounded-xl bg-teal-300 px-4 py-2.5 text-sm font-medium text-slate-950 transition hover:bg-teal-200"
  >
    <ExternalLink className="h-4 w-4" />
    論文を開く
  </button>
)}

        </div>
      </div>

      <div className="mt-5 grid gap-3 text-sm text-slate-400 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-4">
          <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />

          <div>
            <p className="text-xs text-slate-500">
              著者
            </p>

            <p className="mt-1 leading-6 text-slate-300">
              {paper.authors.length > 0
                ? paper.authors.join(", ")
                : "著者不明"}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-4">
          <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />

          <div>
            <p className="text-xs text-slate-500">
              出版年
            </p>

            <p className="mt-1 text-slate-300">
              {paper.publicationYear ??
                "出版年不明"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium text-slate-300">
          タグ
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {paper.tags.length > 0 ? (
            paper.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-400"
              >
                #{tag}
              </span>
            ))
          ) : (
            <p className="text-sm text-slate-500">
              タグはありません。
            </p>
          )}
        </div>
      </div>

      <div className="mt-5">
        <label>
          <span className="mb-2 block text-sm font-medium text-slate-300">
            読書状態
          </span>

          <select
            value={paper.status}
            onChange={(event) => {
              const status =
                event.target.value as Paper["status"];

              onUpdate(paper.id, {
                status,
              });
            }}
            className="w-full rounded-xl border border-white/10 bg-[#10201e] px-4 py-3 text-sm outline-none transition focus:border-teal-300/50 sm:w-56"
          >
            <option value="unread">
              未読
            </option>

            <option value="reading">
              読書中
            </option>

            <option value="read">
              読了
            </option>
          </select>
        </label>
      </div>

      <div className="mt-5">
        <label>
          <span className="mb-2 block text-sm font-medium text-slate-300">
            読書メモ
          </span>

          <textarea
            value={paper.memo}
            onChange={(event) => {
              onUpdate(paper.id, {
                memo: event.target.value,
              });
            }}
            rows={7}
            placeholder="論文の要点、疑問、重要な用語などを記録"
            className="w-full resize-y rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm leading-7 text-slate-300 outline-none transition placeholder:text-slate-600 focus:border-teal-300/50"
          />
        </label>

        <p className="mt-2 text-xs text-slate-500">
          入力内容はブラウザへ自動保存されます。
        </p>
      </div>

      <div className="mt-6 flex justify-end border-t border-white/10 pt-5">
        <button
          type="button"
          onClick={() => {
            const shouldDelete =
              window.confirm(
                `「${paper.title}」を削除しますか？\n\nこの論文につながっている引用関係も削除されます。`
              );

            if (!shouldDelete) {
              return;
            }

            onDelete(paper.id);
          }}
          className="flex items-center gap-2 rounded-xl border border-red-300/20 bg-red-300/10 px-4 py-2.5 text-sm text-red-200 transition hover:border-red-300/30 hover:bg-red-300/20"
        >
          <Trash2 className="h-4 w-4" />
          この論文を削除
        </button>
      </div>
    </section>
  );
}