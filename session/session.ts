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

// =====================================================
// START SESSION
// =====================================================

export interface StartSessionRequest {
    sessionId: string
    userId: string
}

export interface StartSessionResponse {
    success: boolean
    session?: ActivitySession
    error?: string
}

export const startSession = api(
    { method: "POST", path: "/start-session/:sessionId", expose: true },
    async (req: StartSessionRequest): Promise<StartSessionResponse> => {
        try {
            const { data, error } = await supabase.rpc('start_session', {
                p_session_id: req.sessionId,
                p_user_id: req.userId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data || !data.success) {
                return { success: false, error: data?.error || 'Failed to start session' }
            }

            return { success: true, session: data.session as ActivitySession }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

// =====================================================
// SUBMIT VOTE
// =====================================================

export interface SubmitVoteRequest {
    sessionId: string
    userId: string
    itemId: string
    voteValue: number  // 1 = like, -1 = dislike
}

export interface Vote {
    id: string
    session_id: string
    user_id: string
    item_id: string
    vote_value: number
    created_at: string
}

export interface SubmitVoteResponse {
    success: boolean
    vote?: Vote
    error?: string
}

export const submitVote = api(
    { method: "POST", path: "/submit-vote/:sessionId", expose: true },
    async (req: SubmitVoteRequest): Promise<SubmitVoteResponse> => {
        try {
            const { data, error } = await supabase.rpc('submit_vote', {
                p_session_id: req.sessionId,
                p_user_id: req.userId,
                p_item_id: req.itemId,
                p_vote_value: req.voteValue
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data || !data.success) {
                return { success: false, error: data?.error || 'Failed to submit vote' }
            }

            return { success: true, vote: data.vote as Vote }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

// =====================================================
// GET SESSION VOTES
// =====================================================

export interface GetSessionVotesRequest {
    sessionId: string
    userId?: string  // Optional: filter by specific user
}

export interface VoteWithDetails {
    id: string
    user_id?: string
    username?: string
    item_id: string
    item_name: string
    item_image_url?: string
    vote_value: number
    created_at: string
}

export interface ItemResult {
    item_id: string
    item_name: string
    item_image_url?: string
    positive_votes: number
    negative_votes: number
    total_votes: number
    score: number
}

export interface GetSessionVotesResponse {
    success: boolean
    total_participants?: number
    votes?: VoteWithDetails[]
    results?: ItemResult[]
    error?: string
}

export const getSessionVotes = api(
    { method: "GET", path: "/get-session-votes/:sessionId", expose: true },
    async (req: GetSessionVotesRequest): Promise<GetSessionVotesResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_session_votes', {
                p_session_id: req.sessionId,
                p_user_id: req.userId ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data || !data.success) {
                return { success: false, error: data?.error || 'Failed to get session votes' }
            }

            return {
                success: true,
                total_participants: data.total_participants,
                votes: data.votes as VoteWithDetails[],
                results: data.results as ItemResult[]
            }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

// =====================================================
// LEAVE SESSION
// =====================================================

export interface LeaveSessionRequest {
    sessionId: string
    userId: string
}

export interface LeaveSessionResponse {
    success: boolean
    message?: string
    error?: string
}

export const leaveSession = api(
    { method: "POST", path: "/leave-session/:sessionId", expose: true },
    async (req: LeaveSessionRequest): Promise<LeaveSessionResponse> => {
        try {
            const { data, error } = await supabase.rpc('leave_session', {
                p_session_id: req.sessionId,
                p_user_id: req.userId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data || !data.success) {
                return { success: false, error: data?.error || 'Failed to leave session' }
            }

            return { success: true, message: data.message }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

// =====================================================
// GET USER ACTIVE SESSIONS
// =====================================================

export interface GetUserActiveSessionsRequest {
    userId: string
}

export interface GetUserActiveSessionsResponse {
    success: boolean
    sessions?: ActivitySession[]
    error?: string
}

export const getUserActiveSessions = api(
    { method: "GET", path: "/get-user-active-sessions/:userId", expose: true },
    async (req: GetUserActiveSessionsRequest): Promise<GetUserActiveSessionsResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_user_active_sessions', {
                p_user_id: req.userId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, sessions: (data as ActivitySession[]) ?? [] }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)