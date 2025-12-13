-- GET USER BY CLERK ID - Clerk ID ile kullanıcı bulma
-- =====================================================
DROP FUNCTION IF EXISTS get_user_by_clerk_id(TEXT);
CREATE FUNCTION get_user_by_clerk_id(p_clerk_id TEXT)
RETURNS TABLE(
    user_id UUID,
    clerk_id TEXT,
    username TEXT,
    role TEXT,
    status TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id AS user_id,
        u.clerk_id,
        u.username,
        u.role,
        u.status,
        u.created_at,
        u.updated_at
    FROM "user" u
    WHERE u.clerk_id = p_clerk_id
    AND u.status = 'active';
END;
$$;
