-- GET ALL USERS - Admin panel - tüm kullanıcıları getirme (pagination)
-- =====================================================
DROP FUNCTION IF EXISTS get_all_users(INTEGER, INTEGER);
CREATE FUNCTION get_all_users(
    p_limit INTEGER DEFAULT 20,
    p_offset INTEGER DEFAULT 0
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT COALESCE(
        json_agg(t),
        '[]'::json
    ) INTO v_result
    FROM (
        SELECT 
            u.id as user_id,
            u.username,
            u.email,
            u.role,
            u.status,
            u.created_at,
            u.updated_at,
            (SELECT COUNT(*) FROM activity_list WHERE owner_id = u.id) as lists_count,
            (SELECT COUNT(*) FROM user_friendship WHERE user_id = u.id) as friends_count
        FROM "user" u
        ORDER BY u.created_at DESC
        LIMIT p_limit
        OFFSET p_offset
    ) t;
    
    RETURN v_result;
END;
$$;
