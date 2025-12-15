import { api, APIError, ErrCode } from "encore.dev/api";
import { secret } from "encore.dev/config";

const tmdbApiKey = secret("TMDB_API_KEY");

interface SearchParams {
    query: string;
}

interface SeriesResult {
    id: number;
    name: string;
    original_name: string;
    overview: string;
    poster_path: string | null;
    backdrop_path: string | null;
    first_air_date: string;
    vote_average: number;
    vote_count: number;
    genre_ids: number[];
    popularity: number;
}

interface SearchResponse {
    results: SeriesResult[];
}

export const search = api(
    { expose: true, method: "GET", path: "/series/search" },
    async ({ query }: SearchParams): Promise<SearchResponse> => {
        const key = tmdbApiKey();
        if (!key) {
            throw new APIError(ErrCode.Internal, "TMDB API key is not configured");
        }

        const url = `https://api.themoviedb.org/3/search/tv?api_key=${key}&query=${encodeURIComponent(query)}&language=tr-TR&page=1`;

        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new APIError(ErrCode.Internal, `Failed to fetch from TMDB API: ${response.statusText}`);
            }

            const data = await response.json() as { results: any[] };

            const results: SeriesResult[] = (data.results || []).slice(0, 10).map((series: any) => ({
                id: series.id,
                name: series.name,
                original_name: series.original_name,
                overview: series.overview,
                poster_path: series.poster_path,
                backdrop_path: series.backdrop_path,
                first_air_date: series.first_air_date,
                vote_average: series.vote_average,
                vote_count: series.vote_count,
                genre_ids: series.genre_ids || [],
                popularity: series.popularity
            }));

            return { results };
        } catch (e) {
            if (e instanceof APIError) throw e;
            throw new APIError(ErrCode.Internal, "An unexpected error occurred while contacting TMDB API");
        }
    }
);
