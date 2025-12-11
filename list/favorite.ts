import { api } from "encore.dev/api"
import { supabase } from "../supabase"
import { ActivityList } from "./list"

// =====================================================
// EXTENDED TYPE FOR FAVORITES
// =====================================================

export interface FavoriteList extends ActivityList {
    favorited_at: string
}

// =====================================================
// REQUEST/RESPONSE INTERFACES
// =====================================================

export interface ToggleFavoriteRequest {
    userId: string
    listId: string
}

export interface ToggleFavoriteResponse {
    success: boolean
    isFavorited?: boolean
    action?: 'added' | 'removed'
    error?: string
}

export interface GetFavoritesRequest {
    userId: string
}

export interface GetFavoritesResponse {
    success: boolean
    lists?: FavoriteList[]
    error?: string
}

// =====================================================
// API ENDPOINTS
// =====================================================

/**
 * Toggle favorite status for a list
 */
export const toggleFavorite = api(
    { method: "POST", path: "/list/:listId/favorite", expose: true },
    async (req: ToggleFavoriteRequest): Promise<ToggleFavoriteResponse> => {
        try {
            const { data, error } = await supabase.rpc('toggle_favorite', {
                p_user_id: req.userId,
                p_list_id: req.listId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { is_favorited: boolean; action: 'added' | 'removed' }
            return {
                success: true,
                isFavorited: result.is_favorited,
                action: result.action
            }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get user's favorite lists
 */
export const getFavorites = api(
    { method: "GET", path: "/list/favorites/:userId", expose: true },
    async (req: GetFavoritesRequest): Promise<GetFavoritesResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_favorite_lists', {
                p_user_id: req.userId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, lists: (data as FavoriteList[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)
