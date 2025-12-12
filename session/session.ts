import { api } from "encore.dev/api"
import { supabase } from "../supabase"

export interface User {
    user_id: string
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
    clerkId: string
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

export interface GetUserByClerkIdRequest {
    clerkId: string
}

export interface GetUserByClerkIdResponse {
    success: boolean
    user?: User
    error?: string
}

export const getUserByClerkId = api(
    { method: "GET", path: "/get-user-by-clerk-id/:clerkId", expose: true },
    async (req: GetUserByClerkIdRequest): Promise<GetUserByClerkIdResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_user_by_clerk_id', {
                p_clerk_id: req.clerkId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data || data.length === 0) {
                return { success: false, error: 'User not found' }
            }

            return { success: true, user: data[0] as User }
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
            // First get the user ID from Clerk ID
            const { data: userData, error: userError } = await supabase.rpc('get_user_by_clerk_id', {
                p_clerk_id: req.clerkId
            })

            if (userError || !userData || userData.length === 0) {
                return { success: false, error: 'User not found' }
            }

            const userId = userData[0].user_id

            // Now create session with the actual user UUID
            const { data, error } = await supabase.rpc('create_session', {
                p_user_id: userId,
                p_list_id: req.listId ?? null,
                p_session_name: req.sessionName ?? 'New Session'
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data || data.length === 0) {
                return { success: false, error: 'Failed to create session' }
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