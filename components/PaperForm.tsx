"use client";

import {
  BookPlus,
  Plus,
} from "lucide-react";

import {
  useState,
} from "react";

import type {
  Paper,
  ReadingStatus,
} from "@/types/paper";

type PaperFormProps = {
  onAdd: (
    paper: Paper
  ) => void;

  onAdded: (
    paperId: string
  ) => void;
};

export default function PaperForm({
  onAdd,
  onAdded,
}: PaperFormProps) {
  const [title, setTitle] =
    useState("");

  const [authors, setAuthors] =
    useState("");

  const [
    publicationYear,
    setPublicationYear,
  ] = useState("");

  const [url, setUrl] =
    useState("");

  const [tags, setTags] =
    useState("");

  const [status, setStatus] =
    useState<ReadingStatus>(
      "unread"
    );

  const [message, setMessage] =
    useState("");

  function handleSubmit(
    event:
      React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setMessage("");

    const normalizedTitle =
      title.trim();

    if (!normalizedTitle) {
      setMessage(
        "論文タイトルを入力してください。"
      );

      return;
    }

    const normalizedAuthors =
      authors
        .split(",")
        .map(
          (author) =>
            author.trim()
        )
        .filter(Boolean);

    const normalizedTags =
      tags
        .split(",")
        .map(
          (tag) =>
            tag.trim()
        )
        .filter(Boolean);

    const parsedYear =
      publicationYear
        ? Number(
            publicationYear
          )
        : undefined;

    if (
      parsedYear !== undefined &&
      (
        !Number.isInteger(
          parsedYear
        ) ||
        parsedYear < 1000 ||
        parsedYear > 9999
      )
    ) {
      setMessage(
        "出版年は4桁の整数で入力してください。"
      );

      return;
    }

    const paperId =
      crypto.randomUUID();

    const newPaper: Paper = {
      id: paperId,
      title:
        normalizedTitle,
      authors:
        normalizedAuthors,
      publicationYear:
        parsedYear,
      url:
        url.trim() ||
        undefined,
      tags:
        normalizedTags,
      memo: "",
      status,
      createdAt:
        new Date()
          .toISOString(),
    };

    onAdd(newPaper);
    onAdded(paperId);

    setTitle("");
    setAuthors("");
    setPublicationYear("");
    setUrl("");
    setTags("");
    setStatus("unread");

    setMessage(
      "論文を登録しました。"
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal-300/10 text-teal-300">
          <BookPlus className="h-5 w-5" />
        </div>

        <div>
          <h2 className="font-semibold">
            論文を追加
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-400">
            タイトルだけでも登録できます。
            著者とタグはカンマ区切りで入力してください。
          </p>
        </div>
      </div>

      <form
        onSubmit={
          handleSubmit
        }
        className="mt-6 space-y-5"
      >
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">
            論文タイトル
            <span className="ml-1 text-red-300">
              *
            </span>
          </span>

          <input
            value={title}
            onChange={(
              event
            ) => {
              setTitle(
                event.target.value
              );

              setMessage("");
            }}
            required
            placeholder="例：Attention Is All You Need"
            className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-teal-300/50"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">
            著者
          </span>

          <input
            value={authors}
            onChange={(
              event
            ) =>
              setAuthors(
                event.target.value
              )
            }
            placeholder="著者1, 著者2, 著者3"
            className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-teal-300/50"
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label>
            <span className="mb-2 block text-sm font-medium text-slate-300">
              出版年
            </span>

            <input
              type="number"
              min="1000"
              max="9999"
              value={
                publicationYear
              }
              onChange={(
                event
              ) =>
                setPublicationYear(
                  event.target
                    .value
                )
              }
              placeholder="2024"
              className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-teal-300/50"
            />
          </label>

          <label>
            <span className="mb-2 block text-sm font-medium text-slate-300">
              読書状態
            </span>

            <select
              value={status}
              onChange={(
                event
              ) =>
                setStatus(
                  event.target
                    .value as ReadingStatus
                )
              }
              className="w-full rounded-xl border border-white/10 bg-[#10201e] px-4 py-3 outline-none transition focus:border-teal-300/50"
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

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">
            論文URL
          </span>

          <input
            type="url"
            value={url}
            onChange={(
              event
            ) =>
              setUrl(
                event.target.value
              )
            }
            placeholder="論文ページのURL"
            className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-teal-300/50"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">
            タグ
          </span>

          <input
            value={tags}
            onChange={(
              event
            ) =>
              setTags(
                event.target.value
              )
            }
            placeholder="Transformer, 数学, 機械学習"
            className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 outline-none transition placeholder:text-slate-600 focus:border-teal-300/50"
          />
        </label>

        {message && (
          <p
            className={
              message ===
              "論文を登録しました。"
                ? "text-sm text-teal-300"
                : "text-sm text-red-300"
            }
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          className="flex items-center gap-2 rounded-xl bg-teal-300 px-5 py-3 font-medium text-slate-950 transition hover:bg-teal-200"
        >
          <Plus className="h-4 w-4" />
          論文を登録
        </button>
      </form>
    </section>
  );
}