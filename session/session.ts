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
    clerkId: string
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

export interface GetAllUsersRequest {
    clerkId: string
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
    clerkId: string
    sessionCode: string
}

export interface JoinWithSessionCodeResponse {
    success: boolean
    sessionId?: string
    session?: ActivitySession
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

export const getAllUsers = api(
    { method: "GET", path: "/admin/users/:clerkId", expose: true },
    async (req: GetAllUsersRequest): Promise<GetAllUsersResponse> => {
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
            console.log('=== CREATE SESSION DEBUG ===');
            console.log('Request received:', JSON.stringify(req, null, 2));
            console.log('Clerk ID:', req.clerkId);
            
            // First get the user ID from Clerk ID
            const { data: userData, error: userError } = await supabase.rpc('get_user_by_clerk_id', {
                p_clerk_id: req.clerkId
            })

            console.log('User lookup result:', {
                error: userError,
                data: userData,
                dataLength: userData?.length
            });

            if (userError) {
                console.error('User lookup error:', userError);
                return { success: false, error: `User lookup error: ${userError.message}` }
            }

            if (!userData || userData.length === 0) {
                console.log('No user found for Clerk ID:', req.clerkId);
                
                // Let's check if there are any users at all in the database
                const { data: allUsers, error: allUsersError } = await supabase
                    .from('app_user')
                    .select('id, username, email, firebase_uid')
                    .limit(5);
                
                console.log('Sample users in database:', {
                    error: allUsersError,
                    data: allUsers
                });
                
                return { success: false, error: `User not found for Clerk ID: ${req.clerkId}` }
            }

            const userId = userData[0].user_id
            console.log('Found user UUID:', userId);
            console.log('User details:', userData[0]);

            // Now create session with the actual user UUID
            const { data, error } = await supabase.rpc('create_session', {
                p_user_id: userId,
                p_list_id: req.listId ?? null,
                p_session_name: req.sessionName ?? 'New Session'
            })

            console.log('Session creation result:', {
                error: error,
                data: data,
                dataLength: data?.length
            });

            if (error) {
                console.error('Session creation error:', error);
                return { success: false, error: `Session creation error: ${error.message}` }
            }

            if (!data || data.length === 0) {
                console.error('No session data returned');
                return { success: false, error: 'Failed to create session - no data returned' }
            }

            console.log('Session created successfully:', data[0]);
            console.log('=== END DEBUG ===');

            return { success: true, session: data[0] as ActivitySession }
        } catch (error) {
            console.error('Unexpected error in createSession:', error);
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
            // Validate user
            const { data: userData, error: userError } = await supabase.rpc('get_user_by_clerk_id', {
                p_clerk_id: req.clerkId
            })

            if (userError || !userData || userData.length === 0) {
                return { success: false, error: 'User not found' }
            }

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
            // Validate user
            const { data: userData, error: userError } = await supabase.rpc('get_user_by_clerk_id', {
                p_clerk_id: req.clerkId
            })

            if (userError || !userData || userData.length === 0) {
                return { success: false, error: 'User not found' }
            }

            const { data, error } = await supabase.rpc('get_session', {
                p_session_id: req.sessionId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            if (!data) {
                return { success: false, error: 'Session not found' }
            }

            // Optionally: Check if user is a participant in the session
            // For now, any authenticated user can view session details

            return { success: true, data: data as SessionDetails }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)