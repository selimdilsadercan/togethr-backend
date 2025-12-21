import { api } from "encore.dev/api"
import { supabase } from "../supabase"

export interface User {
    id: string
    username: string
    email: string
    role: string
    status: string
    created_at: string
}

export interface ActivitySession {
    id: string
    list_id: string
    admin_user_id: string
    name: string
    join_code: string
    mode: string
    state: string
    created_at: string
    updated_at?: string
}

export interface SessionParticipant {
    id: string
    user_id: string
    username: string
    email: string
    role: string
    joined_at: string
}

export interface SessionDetails {
    session: ActivitySession
    participants: SessionParticipant[]
}

export interface CreateSessionRequest {
    userId: string
    listId?: string
    sessionName?: string
}

export interface CreateSessionResponse {
    success: boolean
    session?: ActivitySession
    error?: string
}

export interface GetSessionRequest {
    sessionId: string
}

export interface GetSessionResponse {
    success: boolean
    data?: SessionDetails
    error?: string
}

export interface GetAllUsersRequest {
    userId: string
    limit?: number
    offset?: number
}

export interface UserWithStats extends User {
    updated_at: string
    lists_count: number
    friends_count: number
}

export interface GetAllUsersResponse {
    success: boolean
    users?: UserWithStats[]
    error?: string
}

export interface JoinWithSessionCodeRequest {
    userId: string
    sessionCode: string
}

export interface JoinWithSessionCodeResponse {
    success: boolean
    sessionId?: string
    session?: ActivitySession
    error?: string
}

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
// API ENDPOINTS
// =====================================================

export const getAllUsers = api(
    { method: "GET", path: "/admin/users/:userId", expose: true },
    async (req: GetAllUsersRequest): Promise<GetAllUsersResponse> => {
        try {
            // Check if user is admin
            const admin = await isUserAdmin(req.userId)
            if (!admin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            // Get all users with stats
            const { data, error } = await supabase.rpc('get_all_users', {
                p_limit: req.limit ?? 20,
                p_offset: req.offset ?? 0
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, users: (data as UserWithStats[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

export const createSession = api(
    { method: "POST", path: "/create-session", expose: true },
    async (req: CreateSessionRequest): Promise<CreateSessionResponse> => {
        try {
            const { data, error } = await supabase.rpc('create_session', {
                p_user_id: req.userId,
                p_list_id: req.listId ?? null,
                p_session_name: req.sessionName ?? 'New Session'
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data || data.length === 0) {
                return { success: false, error: 'Failed to create session - no data returned' }
            }

            return { success: true, session: data[0] as ActivitySession }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

export const joinWithSessionCode = api(
    { method: "POST", path: "/join-with-session-code/:sessionCode", expose: true },
    async (req: JoinWithSessionCodeRequest): Promise<JoinWithSessionCodeResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_session_by_code', {
                p_join_code: req.sessionCode
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data || data.length === 0) {
                return { success: false, error: 'Session not found' }
            }

            const sessionData = data[0] as any
            return { 
                success: true, 
                sessionId: sessionData.session_id,
                session: {
                    id: sessionData.session_id,
                    list_id: sessionData.list_id,
                    admin_user_id: sessionData.admin_user_id,
                    name: sessionData.name,
                    join_code: sessionData.join_code,
                    mode: sessionData.mode,
                    state: sessionData.state,
                    created_at: sessionData.created_at
                } as ActivitySession
            }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

export const getSession = api(
    { method: "GET", path: "/get-session/:sessionId", expose: true },
    async (req: GetSessionRequest): Promise<GetSessionResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_session', {
                p_session_id: req.sessionId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data) {
                return { success: false, error: 'Session not found' }
            }

            return { success: true, data: data as SessionDetails }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)