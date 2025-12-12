import { api, APIError, ErrCode } from "encore.dev/api";
import { secret } from "encore.dev/config";

const rawgKey = secret("RAWG_API_KEY");

interface SearchParams {
  query: string;
}

interface GameResult {
  id: number;
  name: string;
  background_image: string;
  rating: number;
  released: string;
  metacritic?: number;
}

interface SearchResponse {
  results: GameResult[];
}

export const search = api(
  { expose: true, method: "GET", path: "/games/search" },
  async ({ query }: SearchParams): Promise<SearchResponse> => {
    const key = rawgKey();
    if (!key) {
        throw new APIError(ErrCode.Internal, "RAWG API key is not configured");
    }

    // url for rawg api
    const url = `https://api.rawg.io/api/games?key=${key}&search=${encodeURIComponent(query)}&page_size=10`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
          throw new APIError(ErrCode.Internal, `Failed to fetch from RAWG API: ${response.statusText}`);
      }
      
      const data = await response.json() as { results: any[] };
      
      const results: GameResult[] = (data.results || []).map((game: any) => ({
        id: game.id,
        name: game.name,
        background_image: game.background_image,
        rating: game.rating,
        released: game.released,
        metacritic: game.metacritic
      }));
  
      return { results };
    } catch (e) {
      if (e instanceof APIError) throw e;
      throw new APIError(ErrCode.Internal, "An unexpected error occurred while contacting RAWG API");
    }
  }
);
