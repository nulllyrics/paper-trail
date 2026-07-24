import type {
  Citation,
  Paper,
} from "@/types/paper";

export const initialPapers: Paper[] = [
  {
    id: "attention",
    title: "Attention Is All You Need",
    authors: [
      "Ashish Vaswani",
      "Noam Shazeer",
      "Niki Parmar",
    ],
    publicationYear: 2017,
    tags: [
      "Transformer",
      "NLP",
    ],
    memo:
      "自己注意機構を中心とした系列変換モデル。",
    status: "read",
    createdAt:
      "2026-07-23T00:00:00.000Z",
  },
  {
    id: "bert",
    title:
      "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding",
    authors: [
      "Jacob Devlin",
      "Ming-Wei Chang",
      "Kenton Lee",
      "Kristina Toutanova",
    ],
    publicationYear: 2018,
    tags: [
      "Transformer",
      "事前学習",
    ],
    memo:
      "MLMによる双方向事前学習。",
    status: "reading",
    createdAt:
      "2026-07-23T00:00:00.000Z",
  },
  {
    id: "gpt3",
    title:
      "Language Models are Few-Shot Learners",
    authors: [
      "Tom Brown et al.",
    ],
    publicationYear: 2020,
    tags: [
      "LLM",
      "Few-shot",
    ],
    memo: "",
    status: "unread",
    createdAt:
      "2026-07-23T00:00:00.000Z",
  },
  {
    id: "rag",
    title:
      "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
    authors: [
      "Patrick Lewis et al.",
    ],
    publicationYear: 2020,
    tags: [
      "RAG",
      "検索",
    ],
    memo: "",
    status: "unread",
    createdAt:
      "2026-07-23T00:00:00.000Z",
  },
];

export const initialCitations: Citation[] = [
  {
    id: "bert-attention",
    citingPaperId: "bert",
    citedPaperId: "attention",
  },
  {
    id: "gpt3-attention",
    citingPaperId: "gpt3",
    citedPaperId: "attention",
  },
  {
    id: "gpt3-bert",
    citingPaperId: "gpt3",
    citedPaperId: "bert",
  },
  {
    id: "rag-attention",
    citingPaperId: "rag",
    citedPaperId: "attention",
  },
];
