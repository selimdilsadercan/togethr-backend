-- GET USER BY USERNAME - Username ile kullanıcı bulma
-- =====================================================
DROP FUNCTION IF EXISTS get_user_by_username(TEXT);
CREATE FUNCTION get_user_by_username(p_username TEXT)
RETURNS TABLE(
    id UUID,
    clerk_id TEXT,
    username TEXT,
    role TEXT,
    status TEXT,
    is_onboarding_finished BOOLEAN,
    avatar TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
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
        u.updated_at
    FROM "user" u
    WHERE u.username = p_username
    AND u.status = 'active';
END;
$$;
