import {
  NextRequest,
  NextResponse,
} from "next/server";

const OPENALEX_WORKS_URL = [
  "https:",
  "",
  "api.openalex.org",
  "works",
].join("/");

type ReferenceRequest = {
  openAlexIds?: unknown;
};

type OpenAlexWork = {
  id: string;
  doi: string | null;
  title: string;
  publication_year: number | null;
  cited_by_count: number;

  referenced_works?: string[];

  authorships?: {
    author?: {
      display_name?: string;
    };
  }[];

  primary_location?: {
    landing_page_url?: string | null;
  } | null;

  best_oa_location?: {
    landing_page_url?: string | null;
    pdf_url?: string | null;
  } | null;

  topics?: {
    id: string;
    display_name: string;
    score?: number;
  }[];
};

function getShortOpenAlexId(
  openAlexId: string
) {
  const trimmedId =
    openAlexId.trim();

  const lastPart =
    trimmedId
      .split("/")
      .filter(Boolean)
      .at(-1);

  return lastPart ?? "";
}

function mapOpenAlexWork(
  work: OpenAlexWork
) {
  const authors =
    (work.authorships ?? [])
      .map(
        (authorship) =>
          authorship.author
            ?.display_name
      )
      .filter(
        (
          authorName
        ): authorName is string =>
          Boolean(authorName)
      );

  const topics =
    (work.topics ?? [])
      .slice(0, 5)
      .map(
        (topic) =>
          topic.display_name
      )
      .filter(Boolean);

  const url =
    work.best_oa_location
      ?.landing_page_url ??
    work.primary_location
      ?.landing_page_url ??
    work.best_oa_location
      ?.pdf_url ??
    work.doi ??
    work.id;

  return {
    openAlexId:
      work.id,

    doi:
      work.doi ??
      undefined,

    title:
      work.title,

    authors,

    publicationYear:
      work.publication_year ??
      undefined,

    url:
      url ??
      undefined,

    citedByCount:
      work.cited_by_count ??
      0,

    topics,

    referencedWorks:
      work.referenced_works ??
      [],
  };
}

export async function POST(
  request: NextRequest
) {
  const apiKey =
    process.env.OPENALEX_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "OpenAlex APIキーが設定されていません。",
      },
      {
        status: 500,
      }
    );
  }

  let requestData:
    ReferenceRequest;

  try {
    requestData =
      (await request.json()) as ReferenceRequest;
  } catch {
    return NextResponse.json(
      {
        error:
          "送信データを読み込めませんでした。",
      },
      {
        status: 400,
      }
    );
  }

  if (
    !Array.isArray(
      requestData.openAlexIds
    )
  ) {
    return NextResponse.json(
      {
        error:
          "openAlexIdsを配列で送信してください。",
      },
      {
        status: 400,
      }
    );
  }

  const shortIds =
    requestData.openAlexIds
      .filter(
        (
          value
        ): value is string =>
          typeof value ===
            "string" &&
          value.trim().length > 0
      )
      .map(
        getShortOpenAlexId
      )
      .filter(
        (id) =>
          /^W\d+$/i.test(id)
      );

  const uniqueIds = [
    ...new Set(shortIds),
  ].slice(0, 10);

  if (
    uniqueIds.length === 0
  ) {
    return NextResponse.json(
      {
        error:
          "有効なOpenAlex Work IDがありません。",
      },
      {
        status: 400,
      }
    );
  }

  try {
    const works =
      await Promise.all(
        uniqueIds.map(
          async (openAlexId) => {
            const endpoint =
              new URL(
                `${OPENALEX_WORKS_URL}/${openAlexId}`
              );

            endpoint.searchParams.set(
              "api_key",
              apiKey
            );

            const response =
              await fetch(
                endpoint,
                {
                  headers: {
                    Accept:
                      "application/json",
                  },
                  cache:
                    "no-store",
                }
              );

            if (!response.ok) {
              console.error(
                "OpenAlex work lookup failed",
                openAlexId,
                response.status,
                await response.text()
              );

              return null;
            }

            return (
              await response.json()
            ) as OpenAlexWork;
          }
        )
      );

    const papers =
      works
        .filter(
          (
            work
          ): work is OpenAlexWork =>
            work !== null
        )
        .map(
          mapOpenAlexWork
        );

    return NextResponse.json({
      papers,
      requestedIds:
        uniqueIds,
      foundCount:
        papers.length,
    });
  } catch (error) {
    console.error(
      "OpenAlex references API error",
      error
    );

    return NextResponse.json(
      {
        error:
          "参考文献の取得中に予期しないエラーが発生しました。",
      },
      {
        status: 500,
      }
    );
  }
}