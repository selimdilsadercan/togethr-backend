import { api } from "encore.dev/api"
import { supabase } from "../supabase"

// =====================================================
// HELPER FUNCTIONS
// =====================================================

async function isUserAdmin(userId: string): Promise<boolean> {
    const { data, error } = await supabase.rpc('is_user_admin', {
        p_user_id: userId
    })
    return !error && data === true
}

// =====================================================
// TYPE DEFINITIONS
// =====================================================

export interface Report {
    id: string
    reporter_id: string
    list_id: string
    reason: string
    description: string | null
    status: string
    created_at: string
    updated_at: string
}

export interface ReportWithDetails extends Report {
    reporter_username: string | null
    list_title: string | null
}

// =====================================================
// REQUEST/RESPONSE INTERFACES
// =====================================================

export interface CreateReportRequest {
    userId: string
    listId: string
    reason: string
    description?: string
}

export interface CreateReportResponse {
    success: boolean
    report?: Report
    error?: string
}

export interface GetReportRequest {
    reportId: string
}

export interface GetReportResponse {
    success: boolean
    report?: Report
    error?: string
}

export interface GetAllReportsRequest {
    userId: string
    limit?: number
    offset?: number
    status?: string
}

export interface GetAllReportsResponse {
    success: boolean
    reports?: ReportWithDetails[]
    error?: string
}

export interface UpdateReportStatusRequest {
    userId: string
    reportId: string
    status: string
}

export interface UpdateReportStatusResponse {
    success: boolean
    report?: Report
    error?: string
}

export interface DeleteReportRequest {
    userId: string
    reportId: string
}

export interface DeleteReportResponse {
    success: boolean
    error?: string
}

// =====================================================
// API ENDPOINTS
// =====================================================

/**
 * Create a new report for a list
 */
export const createReport = api(
    { method: "POST", path: "/report", expose: true },
    async (req: CreateReportRequest): Promise<CreateReportResponse> => {
        try {
            const { data, error } = await supabase.rpc('create_report', {
                p_reporter_id: req.userId,
                p_list_id: req.listId,
                p_reason: req.reason,
                p_description: req.description ?? null
            })

            if (error) {
                // Check for unique constraint violation
                if (error.code === '23505') {
                    return { success: false, error: 'You have already reported this list' }
                }
                return { success: false, error: error.message }
            }

            return { success: true, report: data as Report }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get a single report by ID
 */
export const getReport = api(
    { method: "GET", path: "/report/:reportId", expose: true },
    async (req: GetReportRequest): Promise<GetReportResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_report', {
                p_report_id: req.reportId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data) {
                return { success: false, error: 'Report not found' }
            }

            return { success: true, report: data as Report }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get all reports (admin only)
 */
export const getAllReports = api(
    { method: "GET", path: "/report/admin/all/:userId", expose: true },
    async (req: GetAllReportsRequest): Promise<GetAllReportsResponse> => {
        try {
            // Check if user is admin
            const admin = await isUserAdmin(req.userId)
            if (!admin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            const { data, error } = await supabase.rpc('get_all_reports', {
                p_limit: req.limit ?? 20,
                p_offset: req.offset ?? 0,
                p_status: req.status ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, reports: (data as ReportWithDetails[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Update report status (admin only)
 */
export const updateReportStatus = api(
    { method: "PUT", path: "/report/:reportId/status", expose: true },
    async (req: UpdateReportStatusRequest): Promise<UpdateReportStatusResponse> => {
        try {
            // Check if user is admin
            const admin = await isUserAdmin(req.userId)
            if (!admin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            const { data, error } = await supabase.rpc('update_report_status', {
                p_report_id: req.reportId,
                p_status: req.status
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { success: boolean; error?: string } & Report
            if (!result.success) {
                return { success: false, error: result.error }
            }

            return { success: true, report: result as Report }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Delete a report (admin only)
 */
export const deleteReport = api(
    { method: "DELETE", path: "/report/:reportId", expose: true },
    async (req: DeleteReportRequest): Promise<DeleteReportResponse> => {
        try {
            // Check if user is admin
            const admin = await isUserAdmin(req.userId)
            if (!admin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            const { data, error } = await supabase.rpc('delete_report', {
                p_report_id: req.reportId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { success: boolean; deleted_count: number }
            if (!result.success) {
                return { success: false, error: 'Report not found or already deleted' }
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
