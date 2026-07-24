export type OpenAlexPaper = {
  openAlexId: string;
  doi?: string;
  title: string;
  authors: string[];
  publicationYear?: number;
  url?: string;
  citedByCount: number;
  topics: string[];
  referencedWorks: string[];
};

export type OpenAlexPapersResponse = {
  papers: OpenAlexPaper[];
  requestedIds?: string[];
  foundCount?: number;
};

export type OpenAlexErrorResponse = {
  error: string;
};