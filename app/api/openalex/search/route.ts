import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  mapOpenAlexWork,
  normalizeDoi,
  type OpenAlexListResponse,
  type OpenAlexWork,
} from "@/lib/openalex";

export const runtime = "nodejs";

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
          "DOIまたは論文タイトルを入力してください。",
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
          "OPENALEX_API_KEYが設定されていません。",
      },
      {
        status: 500,
      }
    );
  }

  try {
    const doi = normalizeDoi(query);

    /*
     * DOI形式なら、DOIによる完全一致検索を行います。
     */
    if (doi) {
      const endpoint = new URL(
        "https://api.openalex.org/works"
      );

     endpoint.searchParams.set(
       "filter",
        `doi:https://do*.org/${doi}`
      );

      endpoint.searchParams.set(
        "per-page",
        "1"
      );

      endpoint.searchParams.set(
        "api_key",
        apiKey
      );
     const response = await fetch(
        endpoint,
        {
         headers: {
            Accept:"application/json",
          },
         cache: "no-store",
       }
      );

      if (!response.ok ){
        console.error(
         "OpenAlex DOI lookup failed",
         response.status,
          await response.text()
        )};

       return NextResponse.json(
         {
            error:
             "OpenAlexから論文情報を取得できませんでした。"
            },
          {
           status: 502,
          }
        );
      }

      const data =
        (await response.json()) as OpenAlexListResponse;

      if (data.results.length === 0) {
        return NextResponse.json(
          {
            error:
              "指定されたDOIの論文が見つかりませんでした。",
          },
          {
            status: 404,
          }
        );
      }

      return NextResponse.json({
        papers: [
          mapOpenAlexWork(
            data.results[0]
          ),
        ],
      });
    }

    /*
     * DOIでなければ、
     * 論文タイトルまたはキーワードとして検索します。
     */
    const endpoint = new URL(
           "https://api.openalex.org/works*
    );

    endpoint.searchParams.set(
      "search",
      query
   );

    endpoint.searchParams.set(
      "per-page",
      "10"
   );

    endpoint.searchParams.set(      "api_key",
      apiKey;

    const response = await fetch(
      endpoint,
      {
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

   if (!response.ok) {
      console.error(
        "OpenAlex search failed",
        response.status,
       await response.text()
      );
      return NextResponse.json(
       {
          error:
           "OpenAlexの検索に失敗しました。",
        }
        {
          status: 502,
       }
      );
    }

    const.data =
      (await response.json() as OpenAlexListResponse;

    const papers = data.results.map(
     (work: OpenAlexWork) =>
        mapOpenAlexWork(work)
    );

    return NextResponse.json({
      papers,
    });
  } catch (error) {
   console.error(
      "OpenAlex API*route error",
      error
    );

   return NextResponse.json(
     {
        error:
          "論文検索中に*期しないエラーが発生しました。",
      },
      {        status: 500,
      }
    )
  }
}