import { api, APIError, ErrCode } from "encore.dev/api";
import { secret } from "encore.dev/config";

const tmdbApiKey = secret("TMDB_API_KEY");

interface SearchParams {
    query: string;
}

interface MovieResult {
    id: number;
    title: string;
    original_title: string;
    overview: string;
    poster_path: string | null;
    backdrop_path: string | null;
    release_date: string;
    vote_average: number;
    vote_count: number;
    genre_ids: number[];
    popularity: number;
}

interface SearchResponse {
    results: MovieResult[];
}

export const search = api(
    { expose: true, method: "GET", path: "/movies/search" },
    async ({ query }: SearchParams): Promise<SearchResponse> => {
        const key = tmdbApiKey();
        if (!key) {
            throw new APIError(ErrCode.Internal, "TMDB API key is not configured");
        }

        const url = `https://api.themoviedb.org/3/search/movie?api_key=${key}&query=${encodeURIComponent(query)}&language=tr-TR&page=1`;

        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new APIError(ErrCode.Internal, `Failed to fetch from TMDB API: ${response.statusText}`);
            }

            const data = await response.json() as { results: any[] };

            const results: MovieResult[] = (data.results || []).slice(0, 10).map((movie: any) => ({
                id: movie.id,
                title: movie.title,
                original_title: movie.original_title,
                overview: movie.overview,
                poster_path: movie.poster_path,
                backdrop_path: movie.backdrop_path,
                release_date: movie.release_date,
                vote_average: movie.vote_average,
                vote_count: movie.vote_count,
                genre_ids: movie.genre_ids || [],
                popularity: movie.popularity
            }));

            return { results };
        } catch (e) {
            if (e instanceof APIError) throw e;
            throw new APIError(ErrCode.Internal, "An unexpected error occurred while contacting TMDB API");
        }
    }
);
