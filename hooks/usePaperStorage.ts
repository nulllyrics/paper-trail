"use client";

import { useEffect, useState } from "react";

import { initialCitations, initialPapers } from "@/lib/initial-data";

import type {
  Citation,
  NodePosition,
  NodePositions,
  Paper,
  PaperMapData,
} from "@/types/paper";

const STORAGE_KEY = "paper-trail-data";

export function usePaperStorage() {
  const [papers, setPapers] = useState<Paper[]>([]);

  const [citations, setCitations] = useState<Citation[]>([]);

  const [nodePositions, setNodePositions] = useState<NodePositions>({});

  const [loaded, setLoaded] = useState(false);

  /*
   * ページを開いたときに、
   * localStorageから保存データを読み込みます。
   */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const savedValue = window.localStorage.getItem(STORAGE_KEY);

    if (!savedValue) {
      setPapers(initialPapers);
      setCitations(initialCitations);
      setNodePositions({});
      setLoaded(true);
      return;
    }

    try {
      const savedData = JSON.parse(savedValue) as PaperMapData;

      setPapers(savedData.papers ?? initialPapers);

      setCitations(savedData.citations ?? initialCitations);

      setNodePositions(savedData.nodePositions ?? {});
    } catch (error) {
      console.error("保存データを読み込めませんでした。", error);

      setPapers(initialPapers);
      setCitations(initialCitations);
      setNodePositions({});
    }

    setLoaded(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  /*
   * papersまたはcitationsが変更されたら、
   * localStorageへ自動保存します。
   */
  useEffect(() => {
    if (!loaded) {
      return;
    }

    const data: PaperMapData = {
      papers,
      citations,
      nodePositions,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [papers, citations, nodePositions, loaded]);

  /*
   * 論文を追加します。
   */
  function addPaper(paper: Paper) {
    setPapers((currentPapers) => [...currentPapers, paper]);
  }

  /*
   * 論文の状態やメモを更新します。
   */
  function updatePaper(paperId: string, changes: Partial<Paper>) {
    setPapers((currentPapers) =>
      currentPapers.map((paper) => {
        if (paper.id !== paperId) {
          return paper;
        }

        return {
          ...paper,
          ...changes,
        };
      }),
    );
  }

  /*
   * 論文を削除します。
   *
   * 論文に接続している引用関係も
   * 同時に削除します。
   */
  function deletePaper(paperId: string) {
    setPapers((currentPapers) =>
      currentPapers.filter((paper) => paper.id !== paperId),
    );

    setCitations((currentCitations) =>
      currentCitations.filter(
        (citation) =>
          citation.citingPaperId !== paperId &&
          citation.citedPaperId !== paperId,
      ),
    );

    setNodePositions((currentPositions) => {
      const nextPositions = {
        ...currentPositions,
      };

      delete nextPositions[paperId];

      return nextPositions;
    });
  }

  /*
   * 引用関係を追加します。
   *
   * 同じ引用関係が存在する場合は
   * 重複して追加しません。
   */
  function addCitation(citation: Citation) {
    setCitations((currentCitations) => {
      const alreadyExists = currentCitations.some(
        (currentCitation) =>
          currentCitation.citingPaperId === citation.citingPaperId &&
          currentCitation.citedPaperId === citation.citedPaperId,
      );

      if (alreadyExists) {
        return currentCitations;
      }

      return [...currentCitations, citation];
    });
  }

  /*
   * 引用関係を削除します。
   */
  function deleteCitation(citationId: string) {
    setCitations((currentCitations) =>
      currentCitations.filter((citation) => citation.id !== citationId),
    );
  }

  function updateNodePosition(paperId: string, position: NodePosition) {
    setNodePositions((currentPositions) => ({
      ...currentPositions,
      [paperId]: {
        x: position.x,
        y: position.y,
      },
    }));
  }

  function restoreData(
    restoredPapers: Paper[],
    restoredCitations: Citation[],
    restoredNodePositions: NodePositions,
  ) {
    setPapers(restoredPapers);
    setCitations(restoredCitations);
    setNodePositions(restoredNodePositions);
  }

  function resetNodePositions() {
    setNodePositions({});
  }

  function resetData() {
    setPapers(initialPapers);
    setCitations(initialCitations);
    setNodePositions({});
  }

  return {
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
  };
}
