import { api } from "encore.dev/api"
import { supabase } from "../supabase"

// =====================================================
// TYPE DEFINITIONS
// =====================================================

export interface ActivityList {
    id: string
    owner_id: string
    title: string
    description: string | null
    category: string | null
    is_public: boolean
    created_at: string
    updated_at: string
    item_count?: number
}

export interface User {
    user_id: string
    username: string
    email: string
    role: string
    status: string
    created_at: string
}

export interface ActivityListWithItems extends ActivityList {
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
    isPublic?: boolean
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
    limit?: number
    offset?: number
    category?: string
}

export interface GetPublicListsResponse {
    success: boolean
    lists?: ActivityList[]
    error?: string
}

export interface GetAllListsRequest {
    clerkId: string
    limit?: number
    offset?: number
    category?: string
}

export interface GetAllListsResponse {
    success: boolean
    lists?: ActivityList[]
    error?: string
}

export interface UpdateListRequest {
    listId: string
    title?: string
    description?: string
    category?: string
    isPublic?: boolean
}

export interface UpdateListResponse {
    success: boolean
    list?: ActivityList
    error?: string
}

export interface DeleteListRequest {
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
                p_is_public: req.isPublic ?? false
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
 * Get all lists for a specific user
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
 * Get public lists with optional filtering and pagination
 */
export const getPublicLists = api(
    { method: "GET", path: "/list/public", expose: true },
    async (req: GetPublicListsRequest): Promise<GetPublicListsResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_public_lists', {
                p_limit: req.limit ?? 20,
                p_offset: req.offset ?? 0,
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

/**
 * Get all lists (admin only) with optional filtering and pagination
 */
export const getAllLists = api(
    { method: "GET", path: "/list/admin/all/:clerkId", expose: true },
    async (req: GetAllListsRequest): Promise<GetAllListsResponse> => {
        try {
            // Get user from Clerk ID
            const { data: userData, error: userError } = await supabase.rpc('get_user_by_clerk_id', {
                p_clerk_id: req.clerkId
            })

            if (userError || !userData) {
                return { success: false, error: 'User not found' }
            }

            const user = userData as User

            // Check if user is admin
            const { data: isAdmin, error: adminError } = await supabase.rpc('is_user_admin', {
                p_user_id: user.user_id
            })

            if (adminError || !isAdmin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            // Get all lists
            const { data, error } = await supabase.rpc('get_all_lists', {
                p_limit: req.limit ?? 20,
                p_offset: req.offset ?? 0,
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

/**
 * Update an existing list
 */
export const updateList = api(
    { method: "PUT", path: "/list/:listId", expose: true },
    async (req: UpdateListRequest): Promise<UpdateListResponse> => {
        try {
            const { data, error } = await supabase.rpc('update_list', {
                p_list_id: req.listId,
                p_title: req.title ?? null,
                p_description: req.description ?? null,
                p_category: req.category ?? null,
                p_is_public: req.isPublic ?? null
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
