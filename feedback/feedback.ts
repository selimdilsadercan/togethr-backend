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

// =====================================================
// TYPE DEFINITIONS
// =====================================================

export interface Feedback {
    id: string
    user_id: string
    type: string
    message: string
    metadata: string | null
    status: string
    created_at: string
    updated_at: string
}

// =====================================================
// REQUEST/RESPONSE INTERFACES
// =====================================================

export interface CreateFeedbackRequest {
    clerkId: string
    type: string
    message: string
    metadata?: string
}

export interface CreateFeedbackResponse {
    success: boolean
    feedback?: Feedback
    error?: string
}

export interface GetFeedbackRequest {
    feedbackId: string
}

export interface GetFeedbackResponse {
    success: boolean
    feedback?: Feedback
    error?: string
}

export interface GetAllFeedbacksRequest {
    clerkId: string
    limit?: number
    offset?: number
    status?: string
}

export interface GetAllFeedbacksResponse {
    success: boolean
    feedbacks?: Feedback[]
    error?: string
}

export interface DeleteFeedbackRequest {
    clerkId: string
    feedbackId: string
}

export interface DeleteFeedbackResponse {
    success: boolean
    error?: string
}

// =====================================================
// API ENDPOINTS
// =====================================================

/**
 * Create a new feedback
 */
export const createFeedback = api(
    { method: "POST", path: "/feedback", expose: true },
    async (req: CreateFeedbackRequest): Promise<CreateFeedbackResponse> => {
        try {
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            const { data, error } = await supabase.rpc('create_feedback', {
                p_user_id: userValidation.userId,
                p_type: req.type,
                p_message: req.message,
                p_metadata: req.metadata ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, feedback: data as Feedback }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get a single feedback by ID
 */
export const getFeedback = api(
    { method: "GET", path: "/feedback/:feedbackId", expose: true },
    async (req: GetFeedbackRequest): Promise<GetFeedbackResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_feedback', {
                p_feedback_id: req.feedbackId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data) {
                return { success: false, error: 'Feedback not found' }
            }

            return { success: true, feedback: data as Feedback }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get all feedbacks (admin only)
 */
export const getAllFeedbacks = api(
    { method: "GET", path: "/feedback/admin/all/:clerkId", expose: true },
    async (req: GetAllFeedbacksRequest): Promise<GetAllFeedbacksResponse> => {
        try {
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            // Check if user is admin
            const { data: isAdmin, error: adminError } = await supabase.rpc('is_user_admin', {
                p_user_id: userValidation.userId
            })

            if (adminError || !isAdmin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            const { data, error } = await supabase.rpc('get_all_feedbacks', {
                p_limit: req.limit ?? 20,
                p_offset: req.offset ?? 0,
                p_status: req.status ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, feedbacks: (data as Feedback[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Delete a feedback
 */
export const deleteFeedback = api(
    { method: "DELETE", path: "/feedback/:feedbackId", expose: true },
    async (req: DeleteFeedbackRequest): Promise<DeleteFeedbackResponse> => {
        try {
            // Validate user
            const userValidation = await validateUser(req.clerkId)
            if (!userValidation.success) {
                return { success: false, error: userValidation.error }
            }

            // Check if user is admin
            const { data: isAdmin, error: adminError } = await supabase.rpc('is_user_admin', {
                p_user_id: userValidation.userId
            })

            if (adminError || !isAdmin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            const { data, error } = await supabase.rpc('delete_feedback', {
                p_feedback_id: req.feedbackId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { success: boolean; deleted_count: number }
            if (!result.success) {
                return { success: false, error: 'Feedback not found or already deleted' }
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
