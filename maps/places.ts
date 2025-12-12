import { api, APIError, ErrCode } from "encore.dev/api";
import { secret } from "encore.dev/config";

const googleMapsKey = secret("GOOGLE_MAPS_KEY");

interface SearchParams {
  query: string;
}

interface PlaceResult {
  name: string;
  formatted_address: string;
  place_id: string;
  rating?: number;
  user_ratings_total?: number;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
}

interface SearchResponse {
  results: PlaceResult[];
}

export const search = api(
  { expose: true, method: "GET", path: "/maps/search" },
  async ({ query }: SearchParams): Promise<SearchResponse> => {
    const key = googleMapsKey();
    if (!key) {
        throw new APIError(ErrCode.Internal, "Google Maps API key is not configured");
    }

    const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(
      query
    )}&key=${key}&language=tr&region=TR`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
          throw new APIError(ErrCode.Internal, `Failed to fetch from Google Maps API: ${response.statusText}`);
      }
      
      const data = await response.json() as { status: string; results: PlaceResult[]; error_message?: string };
      
      if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
           throw new APIError(ErrCode.Internal, `Google Maps API Error: ${data.error_message || data.status}`);
      }
  
      return { results: data.results || [] };
    } catch (e) {
      if (e instanceof APIError) throw e;
      throw new APIError(ErrCode.Internal, "An unexpected error occurred while contacting Google Maps");
    }
  }
);
