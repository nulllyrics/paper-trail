"use client";

import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
  type ReactFlowInstance,
} from "@xyflow/react";

import {
  Crosshair,
  Maximize2,
  Minimize2,
  Network,
  RotateCcw,
  Scan,
} from "lucide-react";

import {
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  Citation,
  NodePosition,
  NodePositions,
  Paper,
} from "@/types/paper";

type CitationNetworkProps = {
  papers: Paper[];
  citations: Citation[];
  nodePositions: NodePositions;
  selectedPaperId?: string;

  onSelectPaper: (paperId: string) => void;
  onNodePositionChange: (
    paperId: string,
    position: NodePosition
  ) => void;

  onResetNodePositions: () => void;
};

export default function CitationNetwork({
  papers,
  citations,
  nodePositions,
  selectedPaperId,
  onSelectPaper,   
  onNodePositionChange,
  onResetNodePositions
}: CitationNetworkProps) {
  const [fullscreen, setFullscreen] =
    useState(false);

  const reactFlowInstanceRef =
  useRef<ReactFlowInstance<
    Node,
    Edge
  > | null>(null);

  const nodes = useMemo<Node[]>(() => {
    return papers.map((paper, index) => {
      const columnCount = 3;
      const column =
        index % columnCount;
      const row = Math.floor(
        index / columnCount
      );

      let background = "#302713";
      let borderColor = "#fcd34d";

      if (paper.status === "read") {
        background = "#0c2925";
        borderColor = "#5eead4";
      }

      if (paper.status === "reading") {
        background = "#102b34";
        borderColor = "#67e8f9";
      }

      const statusLabel =
        paper.status === "read"
          ? "読了"
          : paper.status === "reading"
            ? "読書中"
            : "未読";

      return {
        id: paper.id,

        selected:
            paper.id === selectedPaperId,

        position: 
          nodePositions[paper.id] ?? {
          x: column * 320,
          y: row * 200,
        },

        data: {
          label: (
            <div>
              <p
                style={{
                  margin: 0,
                  color: borderColor,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {statusLabel}
              </p>

              <p
                style={{
                  margin: "8px 0 0",
                  lineHeight: 1.5,
                  fontWeight: 600,
                }}
              >
                {paper.title}
              </p>

              <p
                style={{
                  margin: "8px 0 0",
                  color: "#94a3b8",
                  fontSize: 12,
                }}
              >
                {paper.publicationYear ??
                  "出版年不明"}
              </p>
            </div>
          ),
        },

        style: {
          width: 250,
          padding: 16,
          borderRadius: 16,
          border: `1px solid ${borderColor}`,
          background,
          color: "#f8fafc",
          boxShadow:
            "0 12px 30px rgba(0, 0, 0, 0.35)",
        },
      };
    });
  }, [
    papers,
    nodePositions,
    selectedPaperId,
  ]);

  const edges = useMemo<Edge[]>(() => {
    const paperIds = new Set(
      papers.map((paper) => paper.id)
    );

    return citations
      .filter(
        (citation) =>
          paperIds.has(
            citation.citingPaperId
          ) &&
          paperIds.has(
            citation.citedPaperId
          )
      )
      .map((citation) => ({
        id: citation.id,

        // 引用する論文
        source:
          citation.citingPaperId,

        // 引用された論文
        target:
          citation.citedPaperId,

        type: "smoothstep",

        markerEnd: {
          type:
            MarkerType.ArrowClosed,
          color: "#94a3b8",
        },

        style: {
          stroke: "#94a3b8",
          strokeWidth: 1.5,
        },
      }));
  }, [
    papers,
    citations,
  ]);

  function showEntireNetwork() {
  reactFlowInstanceRef.current
    ?.fitView({
      padding: 0.2,
      duration: 500,
    });
}

function focusSelectedPaper() {
  if (!selectedPaperId) {
    return;
  }

  const selectedNode =
    nodes.find(
      (node) =>
        node.id === selectedPaperId
    );

  if (!selectedNode) {
    return;
  }

  reactFlowInstanceRef.current
    ?.fitView({
      nodes: [
        selectedNode,
      ],
      padding: 0.8,
      maxZoom: 1.2,
      duration: 500,
    });
}

function resetNetworkLayout() {
  const shouldReset =
    window.confirm(
      "保存したノード配置を初期状態へ戻しますか？"
    );

  if (!shouldReset) {
    return;
  }

  onResetNodePositions();

  window.setTimeout(() => {
    reactFlowInstanceRef.current
      ?.fitView({
        padding: 0.2,
        duration: 500,
      });
  }, 50);
}

  return (
    <section
      className={[
        "overflow-hidden border border-white/10 bg-[#091817] shadow-2xl",
        fullscreen
          ? "fixed inset-0 z-50 rounded-none"
          : "relative rounded-2xl",
      ].join(" ")}
    >
      <header className="flex min-h-[76px] items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-300/10 text-teal-300">
            <Network className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h2 className="font-semibold">
              引用ネットワーク
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              論文 {papers.length}件・
              引用関係 {citations.length}件
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap justify-end gap-2">
  <button
    type="button"
    onClick={
      showEntireNetwork
    }
    title="すべての論文を画面内に表示"
    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm transition hover:bg-white/10"
  >
    <Scan className="h-4 w-4" />

    <span className="hidden lg:inline">
      全体を表示
    </span>
  </button>

  <button
    type="button"
    onClick={
      focusSelectedPaper
    }
    disabled={
      !selectedPaperId
    }
    title="選択中の論文へ移動"
    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm transition enabled:hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
  >
    <Crosshair className="h-4 w-4" />

    <span className="hidden lg:inline">
      選択へ移動
    </span>
  </button>

  <button
    type="button"
    onClick={
      resetNetworkLayout
    }
    title="保存した配置を初期状態へ戻す"
    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm transition hover:bg-white/10"
  >
    <RotateCcw className="h-4 w-4" />

    <span className="hidden lg:inline">
      配置をリセット
    </span>
  </button>

  <button
    type="button"
    onClick={() =>
      setFullscreen(
        (current) => !current
      )
    }
    title={
      fullscreen
        ? "元の表示へ戻す"
        : "ネットワークを全画面表示"
    }
    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm transition hover:bg-white/10"
  >
    {fullscreen ? (
      <Minimize2 className="h-4 w-4" />
    ) : (
      <Maximize2 className="h-4 w-4" />
    )}

    <span className="hidden lg:inline">
      {fullscreen
        ? "元の表示"
        : "全画面"}
    </span>
  </button>
</div>
      </header>

      <div
        style={{
          width: "100%",
          height: fullscreen
            ? "calc(100vh - 76px)"
            : "700px",
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onInit={(instance) => {
            reactFlowInstanceRef.current =
              instance;
          }}
          onNodeClick={(_event, node) => {
            onSelectPaper?.(node.id);
            }}
          onNodeDragStop={(_event, node) => {
            onNodePositionChange?.(
              node.id,
              {
                x: node.position.x,
                y: node.position.y,
              }
            );
          }
              }
          fitView
          fitViewOptions={{
            padding: 0.2,
          }}
          minZoom={0.2}
          maxZoom={2}
          nodesDraggable
          nodesConnectable={false}
        >
          <Background
            color="rgba(255,255,255,0.1)"
            gap={32}
          />

          <div className="pointer-events-none absolute left-4 top-4 z-10 rounded-xl border border-white/10 bg-[#10201e]/90 p-3 shadow-xl backdrop-blur">
  <p className="mb-2 text-xs font-medium text-slate-300">
    読書状態
  </p>

  <div className="space-y-2 text-xs text-slate-400">
    <div className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-full bg-teal-300" />
      読了
    </div>

    <div className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-full bg-cyan-300" />
      読書中
    </div>

    <div className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
      未読
    </div>
  </div>
</div>

          <Controls
            position="bottom-left"
            showInteractive={false}
          />

          <MiniMap
            position="bottom-right"
            pannable
            zoomable
            maskColor="rgba(7,19,18,0.72)"
            nodeColor={(node) => {
              const paper =
                papers.find(
                  (item) =>
                    item.id === node.id
                );

              if (
                paper?.status === "read"
              ) {
                return "#5eead4";
              }

              if (
                paper?.status ===
                "reading"
              ) {
                return "#67e8f9";
              }

              return "#fcd34d";
            }}
          />
        </ReactFlow>
      </div>
    </section>
  );
}