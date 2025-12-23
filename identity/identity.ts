import { api } from "encore.dev/api"
import { supabase } from "../supabase"

// =====================================================
// TYPE DEFINITIONS
// =====================================================

export interface User {
    id: string
    clerk_id: string
    username: string
    role: 'regular' | 'publisher' | 'system_admin'
    status: 'active' | 'banned' | 'deactivated'
    is_onboarding_finished: boolean
    avatar: string | null
    created_at: string
    updated_at: string
}

// =====================================================
// REQUEST/RESPONSE INTERFACES
// =====================================================

// Create User
export interface CreateUserRequest {
    clerkId: string
    username: string
    role?: 'regular' | 'publisher' | 'system_admin'
}

export interface CreateUserResponse {
    success: boolean
    user?: User
    error?: string
}

// Get User
export interface GetUserByClerkIdRequest {
    clerkId: string
}

export interface GetUserByIdRequest {
    userId: string
}

export interface GetUserByUsernameRequest {
    username: string
}

export interface GetUserResponse {
    success: boolean
    user?: User
    error?: string
}

// Update User
export interface UpdateUserRequest {
    userId: string
    username?: string
    isOnboardingFinished?: boolean
    avatar?: string
}

export interface UpdateUserResponse {
    success: boolean
    user?: User
    error?: string
}

// Change Role (Admin only)
export interface ChangeUserRoleRequest {
    adminUserId: string
    targetUserId: string
    newRole: 'regular' | 'publisher' | 'system_admin'
}

export interface ChangeUserRoleResponse {
    success: boolean
    user?: User
    error?: string
}

// Change Status (Admin only)
export interface ChangeUserStatusRequest {
    adminUserId: string
    targetUserId: string
    newStatus: 'active' | 'banned' | 'deactivated'
}

export interface ChangeUserStatusResponse {
    success: boolean
    user?: User
    error?: string
}

// Delete User
export interface DeleteUserRequest {
    userId: string
}

export interface DeleteUserResponse {
    success: boolean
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

/**
 * Create a new user
 */
export const createUser = api(
    { method: "POST", path: "/identity/user", expose: true },
    async (req: CreateUserRequest): Promise<CreateUserResponse> => {
        try {
            const { data, error } = await supabase.rpc('create_user', {
                p_clerk_id: req.clerkId,
                p_username: req.username,
                p_role: req.role ?? 'regular'
            })

            if (error) {
                return { success: false, error: error.message }
            }

            return { success: true, user: data as User }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Get user by Clerk ID
 */
export const getUserByClerkId = api(
    { method: "GET", path: "/identity/user/clerk/:clerkId", expose: true },
    async (req: GetUserByClerkIdRequest): Promise<GetUserResponse> => {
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

/**
 * Get user by user ID (UUID)
 */
export const getUserById = api(
    { method: "GET", path: "/identity/user/:userId", expose: true },
    async (req: GetUserByIdRequest): Promise<GetUserResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_user_by_id', {
                p_user_id: req.userId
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

/**
 * Get user by username
 */
export const getUserByUsername = api(
    { method: "GET", path: "/identity/user/username/:username", expose: true },
    async (req: GetUserByUsernameRequest): Promise<GetUserResponse> => {
        try {
            const { data, error } = await supabase.rpc('get_user_by_username', {
                p_username: req.username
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

/**
 * Update user profile
 */
export const updateUser = api(
    { method: "PUT", path: "/identity/user/:userId", expose: true },
    async (req: UpdateUserRequest): Promise<UpdateUserResponse> => {
        try {
            const { data, error } = await supabase.rpc('update_user', {
                p_user_id: req.userId,
                p_username: req.username ?? null,
                p_is_onboarding_finished: req.isOnboardingFinished ?? null,
                p_avatar: req.avatar ?? null
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { success: boolean; error?: string } & User
            if (!result.success) {
                return { success: false, error: result.error }
            }

            return { success: true, user: result as User }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Change user role (Admin only)
 */
export const changeUserRole = api(
    { method: "PUT", path: "/identity/user/:targetUserId/role", expose: true },
    async (req: ChangeUserRoleRequest): Promise<ChangeUserRoleResponse> => {
        try {
            // Validate admin
            const admin = await isUserAdmin(req.adminUserId)
            if (!admin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            const { data, error } = await supabase.rpc('change_user_role', {
                p_user_id: req.targetUserId,
                p_new_role: req.newRole
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { success: boolean; error?: string } & User
            if (!result.success) {
                return { success: false, error: result.error }
            }

            return { success: true, user: result as User }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Change user status (Admin only) - Ban/Deactivate/Activate
 */
export const changeUserStatus = api(
    { method: "PUT", path: "/identity/user/:targetUserId/status", expose: true },
    async (req: ChangeUserStatusRequest): Promise<ChangeUserStatusResponse> => {
        try {
            // Validate admin
            const admin = await isUserAdmin(req.adminUserId)
            if (!admin) {
                return { success: false, error: 'Unauthorized: Admin access required' }
            }

            const { data, error } = await supabase.rpc('change_user_status', {
                p_user_id: req.targetUserId,
                p_new_status: req.newStatus
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { success: boolean; error?: string } & User
            if (!result.success) {
                return { success: false, error: result.error }
            }

            return { success: true, user: result as User }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error occurred'
            }
        }
    }
)

/**
 * Delete user
 */
export const deleteUser = api(
    { method: "DELETE", path: "/identity/user/:userId", expose: true },
    async (req: DeleteUserRequest): Promise<DeleteUserResponse> => {
        try {
            const { data, error } = await supabase.rpc('delete_user', {
                p_user_id: req.userId
            })

            if (error) {
                return { success: false, error: error.message }
            }

            const result = data as { success: boolean; deleted_count: number; error?: string }
            if (!result.success) {
                return { success: false, error: result.error }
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

// =====================================================
// GET ALL USERS (ADMIN)
// =====================================================

export interface GetAllUsersRequest {
    userId: string
    limit?: number
    offset?: number
}

export interface UserWithStats extends User {
    lists_count: number
    friends_count: number
}

export interface GetAllUsersResponse {
    success: boolean
    users?: UserWithStats[]
    error?: string
}

/**
 * Get all users with stats (Admin only)
 */
export const getAllUsers = api(
    { method: "GET", path: "/identity/admin/users/:userId", expose: true },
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
