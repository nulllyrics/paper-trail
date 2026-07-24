"use client";

import {
  ArrowRight,
  Sparkles,
} from "lucide-react";

import type {
  RecommendedPaper,
} from "@/lib/recommendations";

type RecommendationListProps = {
  recommendations:
    RecommendedPaper[];

  onSelectPaper: (
    paperId: string
  ) => void;
};

export default function RecommendationList({
  recommendations,
  onSelectPaper,
}: RecommendationListProps) {
  return (
    <section className="rounded-2xl border border-teal-300/20 bg-teal-300/[0.05] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal-300/10 text-teal-300">
          <Sparkles className="h-5 w-5" />
        </div>

        <div>
          <h2 className="font-semibold text-teal-100">
            次に読む候補
          </h2>

          <p className="mt-1 text-sm leading-6 text-slate-400">
            読了論文との引用関係を基準に、
            未読論文を推薦します。
          </p>
        </div>
      </div>

      {recommendations.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-white/15 bg-black/20 p-6 text-center">
          <p className="text-sm text-slate-400">
            現在、推薦できる未読論文はありません。
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-500">
            未読論文と読了論文の間に
            引用関係を追加すると候補が表示されます。
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {recommendations
            .slice(0, 5)
            .map(
              (
                recommendation,
                index
              ) => (
                <button
                  key={
                    recommendation
                      .paper.id
                  }
                  type="button"
                  onClick={() =>
                    onSelectPaper(
                      recommendation
                        .paper.id
                    )
                  }
                  className="flex w-full items-center gap-4 rounded-xl border border-white/10 bg-black/20 p-4 text-left transition hover:border-teal-300/30 hover:bg-teal-300/[0.06]"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal-300/10 text-sm font-semibold text-teal-200">
                    {index + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-6">
                      {
                        recommendation
                          .paper.title
                      }
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      推薦スコア：
                      {
                        recommendation
                          .score
                      }

                      {recommendation
                        .reasons.length >
                      0
                        ? ` · ${recommendation.reasons.join(
                            "、"
                          )}`
                        : ""}
                    </p>
                  </div>

                  <ArrowRight className="h-4 w-4 shrink-0 text-teal-300" />
                </button>
              )
            )}
        </div>
      )}
    </section>
  );
}