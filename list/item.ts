import { api } from "encore.dev/api"
import { supabase } from "../supabase"
import { ActivityItem } from "./list"

// =====================================================
// REQUEST/RESPONSE INTERFACES
// =====================================================

export interface AddItemRequest {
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
    listId: string
}

export interface GetItemsResponse {
    success: boolean
    items?: ActivityItem[]
    error?: string
}

export interface UpdateItemRequest {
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
