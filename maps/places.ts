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
  photoUrl?: string;
}

interface SearchResponse {
  results: PlaceResult[];
}

// Google API'den dönen ham veri tipi
interface GooglePlaceResult {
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
  photos?: Array<{
    photo_reference: string;
    height: number;
    width: number;
  }>;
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

      const data = (await response.json()) as {
        status: string;
        results: GooglePlaceResult[];
        error_message?: string;
      };

      if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
        throw new APIError(ErrCode.Internal, `Google Maps API Error: ${data.error_message || data.status}`);
      }

      // Her sonuca photoUrl ekle
      const resultsWithPhotos: PlaceResult[] = (data.results || []).map((place) => {
        const photoRef = place.photos?.[0]?.photo_reference;
        const photoUrl = photoRef
          ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${photoRef}&key=${key}`
          : undefined;

        return {
          name: place.name,
          formatted_address: place.formatted_address,
          place_id: place.place_id,
          rating: place.rating,
          user_ratings_total: place.user_ratings_total,
          geometry: place.geometry,
          photoUrl,
        };
      });

      return { results: resultsWithPhotos };
    } catch (e) {
      if (e instanceof APIError) throw e;
      throw new APIError(ErrCode.Internal, "An unexpected error occurred while contacting Google Maps");
    }
  }
);
