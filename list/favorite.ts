import { api } from "encore.dev/api"
import { supabase } from "../supabase"
import { ActivityList } from "./list"

// =====================================================
// HELPER FUNCTIONS
// =====================================================

async function validateUser(clerkId: string): Promise<{ success: boolean; userId?: string; error?: string }> {
    const { data, error } = await supabase.rpc('get_user_by_clerk_id', {
        p_clerk_id: clerkId
    })
    if (error || !data || data.length === 0) {
        return { success: false, error: 'User not found' }
    }
    return { success: true, userId: data[0].user_id }
}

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
    clerkId: string
    listId: string
}

export interface ToggleFavoriteResponse {
    success: boolean
    isFavorited?: boolean
    action?: 'added' | 'removed'
    error?: string
}

export interface GetFavoritesRequest {
    clerkId: string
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
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            const { data, error } = await supabase.rpc('toggle_favorite', {
                p_user_id: userValidation.userId,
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
    { method: "GET", path: "/list/favorites", expose: true },
    async (req: GetFavoritesRequest): Promise<GetFavoritesResponse> => {
        try {
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            const { data, error } = await supabase.rpc('get_favorite_lists', {
                p_user_id: userValidation.userId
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
