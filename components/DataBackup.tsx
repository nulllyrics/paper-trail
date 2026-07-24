"use client";

import {
  Download,
  HardDriveDownload,
  Upload,
} from "lucide-react";

import {
  useRef,
  useState,
} from "react";

import type {
  Citation,
  NodePositions,
  Paper,
  ReadingStatus,
} from "@/types/paper";

type DataBackupProps = {
  papers: Paper[];
  citations: Citation[];
  nodePositions: NodePositions;

  onRestore: (
    papers: Paper[],
    citations: Citation[],
    nodePositions: NodePositions
  ) => void;
};

type BackupData = {
  version: 1;
  exportedAt: string;
  papers: Paper[];
  citations: Citation[];
  nodePositions: NodePositions;
};

function createFileName() {
  const now = new Date();

  const year =
    String(now.getFullYear());

  const month =
    String(
      now.getMonth() + 1
    ).padStart(2, "0");

  const day =
    String(
      now.getDate()
    ).padStart(2, "0");

  const hours =
    String(
      now.getHours()
    ).padStart(2, "0");

  const minutes =
    String(
      now.getMinutes()
    ).padStart(2, "0");

  return (
    "paper-trail-backup-" +
    year +
    month +
    day +
    "-" +
    hours +
    minutes +
    ".json"
  );
}

function isReadingStatus(
  value: unknown
): value is ReadingStatus {
  return (
    value === "unread" ||
    value === "reading" ||
    value === "read"
  );
}

function isPaper(
  value: unknown
): value is Paper {
  if (
    typeof value !== "object" ||
    value === null
  ) {
    return false;
  }

  const paper =
    value as Record<
      string,
      unknown
    >;

  return (
    typeof paper.id === "string" &&
    typeof paper.title === "string" &&
    Array.isArray(paper.authors) &&
    paper.authors.every(
      (author) =>
        typeof author === "string"
    ) &&
    Array.isArray(paper.tags) &&
    paper.tags.every(
      (tag) =>
        typeof tag === "string"
    ) &&
    typeof paper.memo === "string" &&
    isReadingStatus(
      paper.status
    ) &&
    typeof paper.createdAt ===
      "string"
  );
}

function isCitation(
  value: unknown
): value is Citation {
  if (
    typeof value !== "object" ||
    value === null
  ) {
    return false;
  }

  const citation =
    value as Record<
      string,
      unknown
    >;

  return (
    typeof citation.id === "string" &&
    typeof citation.citingPaperId ===
      "string" &&
    typeof citation.citedPaperId ===
      "string"
  );
}

function isNodePositions(
  value: unknown
): value is NodePositions {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  return Object.values(
    value
  ).every((position) => {
    if (
      typeof position !== "object" ||
      position === null
    ) {
      return false;
    }

    const positionObject =
      position as Record<
        string,
        unknown
      >;

    return (
      typeof positionObject.x ===
        "number" &&
      Number.isFinite(
        positionObject.x
      ) &&
      typeof positionObject.y ===
        "number" &&
      Number.isFinite(
        positionObject.y
      )
    );
  });
}

function parseBackupData(
  value: unknown
): BackupData {
  if (
    typeof value !== "object" ||
    value === null
  ) {
    throw new Error(
      "バックアップファイルの形式が正しくありません。"
    );
  }

  const backup =
    value as Record<
      string,
      unknown
    >;

  if (backup.version !== 1) {
    throw new Error(
      "対応していないバックアップ形式です。"
    );
  }

  if (
    !Array.isArray(
      backup.papers
    ) ||
    !backup.papers.every(
      isPaper
    )
  ) {
    throw new Error(
      "論文データの形式が正しくありません。"
    );
  }

  if (
    !Array.isArray(
      backup.citations
    ) ||
    !backup.citations.every(
      isCitation
    )
  ) {
    throw new Error(
      "引用関係の形式が正しくありません。"
    );
  }

  const positions =
    backup.nodePositions ?? {};

  if (
    !isNodePositions(
      positions
    )
  ) {
    throw new Error(
      "ノード位置の形式が正しくありません。"
    );
  }

  const paperIds = new Set(
    backup.papers.map(
      (paper) =>
        (paper as Paper).id
    )
  );

  const validCitations =
    (
      backup.citations as Citation[]
    ).filter(
      (citation) =>
        paperIds.has(
          citation.citingPaperId
        ) &&
        paperIds.has(
          citation.citedPaperId
        ) &&
        citation.citingPaperId !==
          citation.citedPaperId
    );

  return {
    version: 1,

    exportedAt:
      typeof backup.exportedAt ===
      "string"
        ? backup.exportedAt
        : new Date()
            .toISOString(),

    papers:
      backup.papers as Paper[],

    citations:
      validCitations,

    nodePositions:
      positions,
  };
}

export default function DataBackup({
  papers,
  citations,
  nodePositions,
  onRestore,
}: DataBackupProps) {
  const fileInputRef =
    useRef<HTMLInputElement>(
      null
    );

  const [
    message,
    setMessage,
  ] = useState("");

  const [
    messageType,
    setMessageType,
  ] = useState<
    "success" | "error" | ""
  >("");

  function exportBackup() {
    const backupData: BackupData = {
      version: 1,

      exportedAt:
        new Date()
          .toISOString(),

      papers,
      citations,
      nodePositions,
    };

    const jsonText =
      JSON.stringify(
        backupData,
        null,
        2
      );

    const fileBlob =
      new Blob(
        [jsonText],
        {
          type:
            "application/json",
        }
      );

    const downloadUrl =
      URL.createObjectURL(
        fileBlob
      );

    const downloadLink =
      document.createElement(
        "a"
      );

    downloadLink.href =
      downloadUrl;

    downloadLink.download =
      createFileName();

    document.body.appendChild(
      downloadLink
    );

    downloadLink.click();
    downloadLink.remove();

    URL.revokeObjectURL(
      downloadUrl
    );

    setMessage(
      "バックアップを保存しました。"
    );

    setMessageType(
      "success"
    );
  }

  function openFilePicker() {
    fileInputRef.current
      ?.click();
  }

  async function importBackup(
    event:
      React.ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0];

    event.target.value = "";

    if (!file) {
      return;
    }

    if (
      !file.name
        .toLowerCase()
        .endsWith(".json")
    ) {
      setMessage(
        "JSONファイルを選択してください。"
      );

      setMessageType(
        "error"
      );

      return;
    }

    try {
      const fileText =
        await file.text();

      const parsedValue:
        unknown =
          JSON.parse(fileText);

      const backupData =
        parseBackupData(
          parsedValue
        );

      const shouldRestore =
        window.confirm(
          "現在のデータをバックアップ内容で置き換えますか？\n\n現在の論文・引用関係・メモ・ノード位置は上書きされます。"
        );

      if (!shouldRestore) {
        return;
      }

      onRestore(
        backupData.papers,
        backupData.citations,
        backupData.nodePositions
      );

      setMessage(
        "バックアップを復元しました。"
      );

      setMessageType(
        "success"
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "バックアップを読み込めませんでした。"
      );

      setMessageType(
        "error"
      );
    }
  }

  return (
    <section className="rounded-2xl border border-emerald-300/20 bg-emerald-300/[0.04] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-300/10 text-emerald-300">
            <HardDriveDownload className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-semibold">
              データのバックアップ
            </h2>

            <p className="mt-1 text-sm leading-6 text-slate-400">
              論文・引用関係・読書メモ・
              ノード位置を保存または復元します。
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={
              exportBackup
            }
            disabled={
              papers.length === 0
            }
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-300 px-5 py-3 text-sm font-medium text-slate-950 transition enabled:hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            JSONを保存
          </button>

          <button
            type="button"
            onClick={
              openFilePicker
            }
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-5 py-3 text-sm font-medium text-emerald-100 transition hover:bg-emerald-300/15"
          >
            <Upload className="h-4 w-4" />
            JSONから復元
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={
              importBackup
            }
            className="hidden"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-xs text-slate-500">
            論文
          </p>

          <p className="mt-2 text-xl font-semibold text-slate-200">
            {papers.length}件
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-xs text-slate-500">
            引用関係
          </p>

          <p className="mt-2 text-xl font-semibold text-slate-200">
            {citations.length}件
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
          <p className="text-xs text-slate-500">
            保存済みの位置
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

      {message && (
        <div
          className={[
            "mt-4 rounded-xl border p-4",
            messageType ===
            "success"
              ? "border-emerald-300/20 bg-emerald-300/[0.06]"
              : "border-red-300/20 bg-red-300/[0.06]",
          ].join(" ")}
        >
          <p
            className={[
              "text-sm",
              messageType ===
              "success"
                ? "text-emerald-200"
                : "text-red-200",
            ].join(" ")}
          >
            {message}
          </p>
        </div>
      )}

      <p className="mt-4 text-xs leading-5 text-slate-500">
        復元すると、現在のデータは選択した
        JSONバックアップの内容で置き換えられます。
      </p>
    </section>
  );
}