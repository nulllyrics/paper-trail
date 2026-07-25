"use client";

import {
  Cloud,
  CloudDownload,
  Database,
  RefreshCw,
} from "lucide-react";

import {
  useCloudPaperData,
} from "@/hooks/useCloudPaperData";

import type {
  Citation,
  NodePositions,
  Paper,
} from "@/types/paper";

type CloudDataStatusProps = {
  localPapers: Paper[];
  localCitations: Citation[];
  localNodePositions: NodePositions;

  onApplyCloudData: (
    papers: Paper[],
    citations: Citation[],
    nodePositions: NodePositions
  ) => void;
};

export default function CloudDataStatus({
  localPapers,
  localCitations,
  localNodePositions,
  onApplyCloudData,
}: CloudDataStatusProps) {
  const {
    cloudPapers,
    cloudCitations,
    cloudNodePositions,
    loadingCloudData,
    cloudDataLoaded,
    cloudError,
    loadCloudData,
  } = useCloudPaperData();

  const localPositionCount =
    Object.keys(
      localNodePositions
    ).length;

  const cloudPositionCount =
    Object.keys(
      cloudNodePositions
    ).length;

  const dataMatches =
    cloudDataLoaded &&
    localPapers.length ===
      cloudPapers.length &&
    localCitations.length ===
      cloudCitations.length &&
    localPositionCount ===
      cloudPositionCount;
    
    function applyCloudData() {
  if (!cloudDataLoaded) {
    return;
  }

  const shouldApply =
    window.confirm(
      "クラウドデータを現在の画面へ適用しますか？\n\nこの端末の表示内容とlocalStorageは、クラウドの内容で置き換えられます。"
    );

  if (!shouldApply) {
    return;
  }

  onApplyCloudData(
    cloudPapers,
    cloudCitations,
    cloudNodePositions
  );
}

  return (
    <section className="rounded-2xl border border-blue-300/20 bg-blue-300/[0.04] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-300/10 text-blue-300">
            <Database className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-semibold">
              クラウドデータの確認
            </h2>

            <p className="mt-1 text-sm leading-6 text-slate-400">
              Supabaseに保存されたデータを読み込み、
              この端末のデータと件数を比較します。
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loadingCloudData}
          onClick={() => {
            void loadCloudData();
          }}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-300 px-5 py-3 text-sm font-medium text-slate-950 transition enabled:hover:bg-blue-200 disabled:cursor-wait disabled:opacity-50"
        >
          {loadingCloudData ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              読み込み中
            </>
          ) : (
            <>
              <CloudDownload className="h-4 w-4" />
              クラウドから読み込む
            </>
          )}
        </button>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-white/10">
        <div className="grid grid-cols-3 bg-white/[0.04] text-xs text-slate-500">
          <div className="p-3">
            データ
          </div>

          <div className="p-3 text-center">
            この端末
          </div>

          <div className="p-3 text-center">
            クラウド
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-white/10 text-sm">
          <div className="p-3 text-slate-400">
            論文
          </div>

          <div className="p-3 text-center text-slate-200">
            {localPapers.length}
          </div>

          <div className="p-3 text-center text-blue-200">
            {cloudDataLoaded
              ? cloudPapers.length
              : "—"}
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-white/10 text-sm">
          <div className="p-3 text-slate-400">
            引用関係
          </div>

          <div className="p-3 text-center text-slate-200">
            {localCitations.length}
          </div>

          <div className="p-3 text-center text-blue-200">
            {cloudDataLoaded
              ? cloudCitations.length
              : "—"}
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-white/10 text-sm">
          <div className="p-3 text-slate-400">
            ノード位置
          </div>

          <div className="p-3 text-center text-slate-200">
            {localPositionCount}
          </div>

          <div className="p-3 text-center text-blue-200">
            {cloudDataLoaded
              ? cloudPositionCount
              : "—"}
          </div>
        </div>
      </div>

      {cloudDataLoaded && (
        <div
          className={[
            "mt-4 flex items-start gap-3 rounded-xl border p-4",
            dataMatches
              ? "border-teal-300/20 bg-teal-300/[0.06]"
              : "border-amber-300/20 bg-amber-300/[0.06]",
          ].join(" ")}
        >
          <Cloud
            className={[
              "mt-0.5 h-4 w-4 shrink-0",
              dataMatches
                ? "text-teal-300"
                : "text-amber-300",
            ].join(" ")}
          />

          <div>
            <p
              className={[
                "text-sm",
                dataMatches
                  ? "text-teal-200"
                  : "text-amber-200",
              ].join(" ")}
            >
              {dataMatches
                ? "この端末とクラウドの件数は一致しています。"
                : "この端末とクラウドで件数が異なります。"}
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              現時点では件数のみ比較しています。
              クラウドデータはまだメイン画面へ
              適用していません。
            </p>
          </div>
        </div>
      )}

      {cloudDataLoaded && (
  <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-blue-300/20 bg-blue-300/[0.06] p-4 sm:flex-row sm:items-center">
    <div>
      <p className="text-sm font-medium text-blue-100">
        クラウドデータを使用する
      </p>

      <p className="mt-1 text-xs leading-5 text-slate-400">
        Supabaseから取得した論文・引用関係・
        ノード位置を現在のマップへ反映します。
      </p>
    </div>

    <button
      type="button"
      onClick={applyCloudData}
      className="shrink-0 rounded-xl bg-blue-300 px-5 py-3 text-sm font-medium text-slate-950 transition hover:bg-blue-200"
    >
      クラウドデータをこの画面へ適用
    </button>
  </div>
)}

      {cloudError && (
        <div className="mt-4 rounded-xl border border-red-300/20 bg-red-300/[0.06] p-4">
          <p className="text-sm leading-6 text-red-200">
            {cloudError}
          </p>
        </div>
      )}
    </section>
  );
}