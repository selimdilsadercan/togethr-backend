import { api } from "encore.dev/api"
import { supabase } from "../supabase"
import { ActivityItem } from "./list"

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

async function getItemListId(itemId: string): Promise<{ success: boolean; listId?: string; error?: string }> {
    const { data, error } = await supabase
        .from('activity_item')
        .select('list_id')
        .eq('id', itemId)
        .single()
    if (error || !data) {
        return { success: false, error: 'Item not found' }
    }
    return { success: true, listId: data.list_id }
}

// =====================================================
// REQUEST/RESPONSE INTERFACES
// =====================================================

export interface AddItemRequest {
    clerkId: string
    listId: string
    name: string
    imageUrl?: string
    metadata?: string
}

export interface AddItemResponse {
    success: boolean
    item?: ActivityItem
    error?: string
}

export interface GetItemsRequest {
    clerkId: string
    listId: string
}

export interface GetItemsResponse {
    success: boolean
    items?: ActivityItem[]
    error?: string
}

export interface UpdateItemRequest {
    clerkId: string
    itemId: string
    name?: string
    imageUrl?: string
    metadata?: string
}

export interface UpdateItemResponse {
    success: boolean
    item?: ActivityItem
    error?: string
}

export interface DeleteItemRequest {
    clerkId: string
    itemId: string
}

export interface DeleteItemResponse {
    success: boolean
    error?: string
}

// =====================================================
// API ENDPOINTS
// =====================================================

/**
 * Add an item to a list
 */
export const addItem = api(
    { method: "POST", path: "/list/:listId/item", expose: true },
    async (req: AddItemRequest): Promise<AddItemResponse> => {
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

            const { data, error } = await supabase.rpc('add_item_to_list', {
                p_list_id: req.listId,
                p_name: req.name,
                p_image_url: req.imageUrl ?? null,
                p_metadata: req.metadata ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, item: data as ActivityItem }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get all items in a list
 */
export const getItems = api(
    { method: "GET", path: "/list/:listId/items", expose: true },
    async (req: GetItemsRequest): Promise<GetItemsResponse> => {
        try {
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            // Check list exists and user has access (owner or public)
            const { data: listData, error: listError } = await supabase.rpc('get_list', {
                p_list_id: req.listId
            })

            if (listError || !listData) {
                return { success: false, error: 'List not found' }
            }

            if (listData.owner_id !== userValidation.userId && !listData.is_public) {
                return { success: false, error: 'Unauthorized: Cannot access this list' }
            }

            const { data, error } = await supabase.rpc('get_list_items', {
                p_list_id: req.listId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, items: (data as ActivityItem[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Update an item
 */
export const updateItem = api(
    { method: "PUT", path: "/list/item/:itemId", expose: true },
    async (req: UpdateItemRequest): Promise<UpdateItemResponse> => {
        try {
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            // Get item's list ID
            const itemList = await getItemListId(req.itemId)
            if (!itemList.success) {
                return { success: false, error: itemList.error }
            }

            // Validate ownership of parent list
            const ownershipValidation = await validateListOwnership(userValidation.userId!, itemList.listId!)
            if (!ownershipValidation.success) {
                return { success: false, error: ownershipValidation.error }
            }

            const { data, error } = await supabase.rpc('update_item', {
                p_item_id: req.itemId,
                p_name: req.name ?? null,
                p_image_url: req.imageUrl ?? null,
                p_metadata: req.metadata ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data) {
                return { success: false, error: 'Item not found' }
            }

            return { success: true, item: data as ActivityItem }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Delete an item
 */
export const deleteItem = api(
    { method: "DELETE", path: "/list/item/:itemId", expose: true },
    async (req: DeleteItemRequest): Promise<DeleteItemResponse> => {
        try {
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            // Get item's list ID
            const itemList = await getItemListId(req.itemId)
            if (!itemList.success) {
                return { success: false, error: itemList.error }
            }

            // Validate ownership of parent list
            const ownershipValidation = await validateListOwnership(userValidation.userId!, itemList.listId!)
            if (!ownershipValidation.success) {
                return { success: false, error: ownershipValidation.error }
            }

            const { data, error } = await supabase.rpc('delete_item', {
                p_item_id: req.itemId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { success: boolean; deleted_count: number }
            if (!result.success) {
                return { success: false, error: 'Item not found or already deleted' }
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
