import type {
  Citation,
  Paper,
} from "@/types/paper";

export type RecommendedPaper = {
  paper: Paper;
  score: number;
  reasons: string[];
};

export function getRecommendations(
  papers: Paper[],
  citations: Citation[]
): RecommendedPaper[] {
  const readPaperIds = new Set(
    papers
      .filter(
        (paper) =>
          paper.status === "read"
      )
      .map(
        (paper) => paper.id
      )
  );

  return papers
    .filter(
      (paper) =>
        paper.status === "unread"
    )
    .map((paper) => {
      let score = 0;

      const connectedReadPaperIds =
        new Set<string>();

      for (const citation of citations) {
        const unreadPaperCitesReadPaper =
          citation.citingPaperId ===
            paper.id &&
          readPaperIds.has(
            citation.citedPaperId
          );

        if (
          unreadPaperCitesReadPaper
        ) {
          score += 5;

          connectedReadPaperIds.add(
            citation.citedPaperId
          );
        }

        const readPaperCitesUnreadPaper =
          citation.citedPaperId ===
            paper.id &&
          readPaperIds.has(
            citation.citingPaperId
          );

        if (
          readPaperCitesUnreadPaper
        ) {
          score += 4;

          connectedReadPaperIds.add(
            citation.citingPaperId
          );
        }
      }

      const reasons: string[] = [];

      if (
        connectedReadPaperIds.size > 0
      ) {
        reasons.push(
          `読了論文${connectedReadPaperIds.size}件と接続`
        );
      }

      if (paper.tags.length > 0) {
        score += 1;

        reasons.push(
          "分野タグが設定済み"
        );
      }

      return {
        paper,
        score,
        reasons,
      };
    })
    .filter(
      (recommendation) =>
        recommendation.score > 0
    )
    .sort(
      (
        firstRecommendation,
        secondRecommendation
      ) => {
        if (
          firstRecommendation.score !==
          secondRecommendation.score
        ) {
          return (
            secondRecommendation.score -
            firstRecommendation.score
          );
        }

        return firstRecommendation.paper.title
          .localeCompare(
            secondRecommendation.paper.title
          );
      }
    );
}