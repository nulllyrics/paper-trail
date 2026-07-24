export type ReadingStatus =
  | "unread"
  | "reading"
  | "read";

export type Paper = {
  id: string;
  openAlexId?: string;
  doi?: string;
  arxivId?: string;
  referencedWorks?: string[];

  title: string;
  authors: string[];
  publicationYear?: number;
  url?: string;

  tags: string[];
  memo: string;
  status: ReadingStatus;
  createdAt: string;
};

export type Citation = {
  id: string;
  citingPaperId: string;
  citedPaperId: string;
};

export type NodePosition = {
  x: number;
  y: number;
};

export type NodePositions = Record<string, NodePosition>;

export type PaperMapData = {
  papers: Paper[];
  citations: Citation[];
  nodePositions?: NodePositions;
};