-- GET ALL USERS - Tüm kullanıcıları istatistiklerle getir (Admin only)
-- =====================================================
DROP FUNCTION IF EXISTS get_all_users(INTEGER, INTEGER);
CREATE FUNCTION get_all_users(
    p_limit INTEGER DEFAULT 20,
    p_offset INTEGER DEFAULT 0
)
RETURNS TABLE(
    id UUID,
    clerk_id TEXT,
    username TEXT,
    role TEXT,
    status TEXT,
    is_onboarding_finished BOOLEAN,
    avatar TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    lists_count BIGINT,
    friends_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id,
        u.clerk_id,
        u.username,
        u.role,
        u.status,
        u.is_onboarding_finished,
        u.avatar,
        u.created_at,
        u.updated_at,
        COALESCE((
            SELECT COUNT(*) 
            FROM activity_list al 
            WHERE al.owner_id = u.id
        ), 0) AS lists_count,
        COALESCE((
            SELECT COUNT(*) 
            FROM user_friendship uf 
            WHERE uf.user_id = u.id
        ), 0) AS friends_count
    FROM "user" u
    ORDER BY u.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$$;
