import { api } from "encore.dev/api"
import { supabase } from "../supabase"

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
    clerkId: string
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
    clerkId: string
    listId: string
}

export interface GetListResponse {
    success: boolean
    list?: ActivityListWithItems
    error?: string
}

export interface GetUserListsRequest {
    clerkId: string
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
    clerkId: string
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
    clerkId: string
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
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            const { data, error } = await supabase.rpc('create_list', {
                p_owner_id: userValidation.userId,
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
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            const { data, error } = await supabase.rpc('get_list', {
                p_list_id: req.listId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data) {
                return { success: false, error: 'List not found' }
            }

            // Check if user owns list or list is public
            if (data.owner_id !== userValidation.userId && !data.is_public) {
                return { success: false, error: 'Unauthorized: Cannot access this list' }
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
 * Get all lists for the authenticated user
 */
export const getUserLists = api(
    { method: "GET", path: "/list/user", expose: true },
    async (req: GetUserListsRequest): Promise<GetUserListsResponse> => {
        try {
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            const { data, error } = await supabase.rpc('get_user_lists', {
                p_user_id: userValidation.userId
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

            if (userError || !userData || userData.length === 0) {
                return { success: false, error: 'User not found' }
            }

            const user = userData[0] as User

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
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            // Validate ownership
            const ownershipValidation = await validateListOwnership(userValidation.userId!, req.listId)
            if (!ownershipValidation.success) {
                return { success: false, error: ownershipValidation.error }
            }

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
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            // Validate ownership
            const ownershipValidation = await validateListOwnership(userValidation.userId!, req.listId)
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
