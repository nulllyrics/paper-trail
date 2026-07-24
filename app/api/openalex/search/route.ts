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

type OpenAlexResponse = {
  results: OpenAlexWork[];
};

export async function GET(
  request: NextRequest
) {
  const query =
    request.nextUrl.searchParams
      .get("q")
      ?.trim();

  if (!query) {
    return NextResponse.json(
      {
        error:
          "検索する論文タイトルを入力してください。",
      },
      {
        status: 400,
      }
    );
  }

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

  try {
    const endpoint = new URL(
      OPENALEX_WORKS_URL
    );

    endpoint.searchParams.set(
      "search",
      query
    );

    endpoint.searchParams.set(
      "per-page",
      "5"
    );

    endpoint.searchParams.set(
      "api_key",
      apiKey
    );

    const openAlexResponse =
      await fetch(endpoint, {
        headers: {
          Accept:
            "application/json",
        },
        cache: "no-store",
      });

    if (!openAlexResponse.ok) {
      const responseText =
        await openAlexResponse.text();

      console.error(
        "OpenAlex search failed",
        openAlexResponse.status,
        responseText
      );

      return NextResponse.json(
        {
          error:
            "OpenAlexから論文情報を取得できませんでした。",
        },
        {
          status: 502,
        }
      );
    }

    const data =
      (await openAlexResponse.json()) as OpenAlexResponse;

    const papers =
      data.results.map((work) => {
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
                Boolean(
                  authorName
                )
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
      });

    return NextResponse.json({
      papers,
    });
  } catch (error) {
    console.error(
      "OpenAlex API error",
      error
    );

    return NextResponse.json(
      {
        error:
          "論文検索中に予期しないエラーが発生しました。",
      },
      {
        status: 500,
      }
    );
  }
}