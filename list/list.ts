import { api } from "encore.dev/api"
import { supabase } from "../supabase"

// =====================================================
// HELPER FUNCTIONS
// =====================================================

async function validateListOwnership(userId: string, listId: string): Promise<{ success: boolean; list?: any; error?: string }> {
    const { data, error } = await supabase.rpc('get_list', {
        p_list_id: listId
    })
    if (error || !data) {
        return { success: false, error: 'List not found' }
    }
    if (data.owner_id !== userId) {
        return { success: false, error: 'Unauthorized: Not the list owner' }
    }
    return { success: true, list: data }
}

async function isUserAdmin(userId: string): Promise<boolean> {
    const { data, error } = await supabase.rpc('is_user_admin', {
        p_user_id: userId
    })
    return !error && data === true
}

// =====================================================
// TYPE DEFINITIONS
// =====================================================

export type ListType = 'private' | 'public' | 'curated'

export interface ActivityList {
    id: string
    owner_id: string
    title: string
    description: string | null
    category: string | null
    type: ListType
    is_popular: boolean
    created_at: string
    updated_at: string
    item_count?: number
}

export interface ActivityListWithItems extends ActivityList {
    owner_username: string | null
    owner_avatar: string | null
    items: ActivityItem[]
}

export interface ActivityItem {
    id: string
    list_id?: string
    name: string
    image_url: string | null
    metadata: string | null
    created_at: string
    updated_at?: string
}

// =====================================================
// REQUEST/RESPONSE INTERFACES
// =====================================================

export interface CreateListRequest {
    ownerId: string
    title: string
    description?: string
    category?: string
    type?: ListType
}

export interface CreateListResponse {
    success: boolean
    list?: ActivityList
    error?: string
}

export interface GetListRequest {
    listId: string
}

export interface GetListResponse {
    success: boolean
    list?: ActivityListWithItems
    error?: string
}

export interface GetUserListsRequest {
    userId: string
}

export interface GetUserListsResponse {
    success: boolean
    lists?: ActivityList[]
    error?: string
}

export interface GetPublicListsRequest {
    category?: string
    type?: ListType
}

export interface GetPublicListsResponse {
    success: boolean
    lists?: ActivityList[]
    error?: string
}

export interface GetAllListsRequest {
    userId: string
    limit?: number
    offset?: number
    category?: string
    type?: ListType
}

export interface GetAllListsResponse {
    success: boolean
    lists?: ActivityList[]
    error?: string
}

export interface UpdateListRequest {
    userId: string
    listId: string
    title?: string
    description?: string
    category?: string
    type?: ListType
}

export interface UpdateListResponse {
    success: boolean
    list?: ActivityList
    error?: string
}

export interface DeleteListRequest {
    userId: string
    listId: string
}

export interface DeleteListResponse {
    success: boolean
    error?: string
}

// =====================================================
// API ENDPOINTS
// =====================================================

/**
 * Create a new activity list
 */
export const createList = api(
    { method: "POST", path: "/list", expose: true },
    async (req: CreateListRequest): Promise<CreateListResponse> => {
        try {
            const { data, error } = await supabase.rpc('create_list', {
                p_owner_id: req.ownerId,
                p_title: req.title,
                p_description: req.description ?? null,
                p_category: req.category ?? null,
                p_type: req.type ?? 'private'
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, list: data as ActivityList }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get a single list by ID with all items
 */
export const getList = api(
    { method: "GET", path: "/list/:listId", expose: true },
    async (req: GetListRequest): Promise<GetListResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_list', {
                p_list_id: req.listId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data) {
                return { success: false, error: 'List not found' }
            }

            return { success: true, list: data as ActivityListWithItems }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get all lists for the user
 */
export const getUserLists = api(
    { method: "GET", path: "/list/user/:userId", expose: true },
    async (req: GetUserListsRequest): Promise<GetUserListsResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_user_lists', {
                p_user_id: req.userId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, lists: (data as ActivityList[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get public lists with optional filtering
 */
export const getPublicLists = api(
    { method: "GET", path: "/list/public", expose: true },
    async (req: GetPublicListsRequest): Promise<GetPublicListsResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_public_lists', {
                p_category: req.category ?? null,
                p_type: req.type ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, lists: (data as ActivityList[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get all lists (admin only) with optional filtering and pagination
 */
export const getAllLists = api(
    { method: "GET", path: "/list/admin/all/:userId", expose: true },
    async (req: GetAllListsRequest): Promise<GetAllListsResponse> => {
        try {
            // Check if user is admin
            const admin = await isUserAdmin(req.userId)
            if (!admin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            // Get all lists
            const { data, error } = await supabase.rpc('get_all_lists', {
                p_limit: req.limit ?? 20,
                p_offset: req.offset ?? 0,
                p_category: req.category ?? null,
                p_type: req.type ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, lists: (data as ActivityList[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Update an existing list
 */
export const updateList = api(
    { method: "PUT", path: "/list/:listId", expose: true },
    async (req: UpdateListRequest): Promise<UpdateListResponse> => {
        try {
            // Validate ownership
            const ownershipValidation = await validateListOwnership(req.userId, req.listId)
            if (!ownershipValidation.success) {
                return { success: false, error: ownershipValidation.error }
            }

            const { data, error } = await supabase.rpc('update_list', {
                p_list_id: req.listId,
                p_title: req.title ?? null,
                p_description: req.description ?? null,
                p_category: req.category ?? null,
                p_type: req.type ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data) {
                return { success: false, error: 'List not found' }
            }

            return { success: true, list: data as ActivityList }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Delete a list
 */
export const deleteList = api(
    { method: "DELETE", path: "/list/:listId", expose: true },
    async (req: DeleteListRequest): Promise<DeleteListResponse> => {
        try {
            // Validate ownership
            const ownershipValidation = await validateListOwnership(req.userId, req.listId)
            if (!ownershipValidation.success) {
                return { success: false, error: ownershipValidation.error }
            }

            const { data, error } = await supabase.rpc('delete_list', {
                p_list_id: req.listId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { success: boolean; deleted_count: number }
            if (!result.success) {
                return { success: false, error: 'List not found or already deleted' }
            }

            return { success: true }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

export interface GetCuratedListsRequest {
    category?: string
}

export interface GetCuratedListsResponse {
    success: boolean
    lists?: ActivityList[]
    error?: string
}

/**
 * Get curated lists with optional filtering
 */
export const getCuratedLists = api(
    { method: "GET", path: "/list/curated", expose: true },
    async (req: GetCuratedListsRequest): Promise<GetCuratedListsResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_curated_lists', {
                p_category: req.category ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, lists: (data as ActivityList[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

export interface GetUserPrivateListsRequest {
    userId: string
}

export interface GetUserPrivateListsResponse {
    success: boolean
    lists?: ActivityList[]
    error?: string
}

/**
 * Get user's private lists only
 */
export const getUserPrivateLists = api(
    { method: "GET", path: "/list/user/:userId/private", expose: true },
    async (req: GetUserPrivateListsRequest): Promise<GetUserPrivateListsResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_user_private_lists', {
                p_user_id: req.userId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, lists: (data as ActivityList[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

export interface GetPopularListsRequest {
    category?: string
}

export interface GetPopularListsResponse {
    success: boolean
    lists?: ActivityList[]
    error?: string
}

/**
 * Get popular lists (is_popular = true)
 */
export const getPopularLists = api(
    { method: "GET", path: "/list/popular", expose: true },
    async (req: GetPopularListsRequest): Promise<GetPopularListsResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_popular_lists', {
                p_category: req.category ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, lists: (data as ActivityList[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)
