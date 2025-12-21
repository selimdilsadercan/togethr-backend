-- GET USER BY ID - UUID ile kullanıcı bulma
-- =====================================================
DROP FUNCTION IF EXISTS get_user_by_id(UUID);
CREATE FUNCTION get_user_by_id(p_user_id UUID)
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
    WHERE u.id = p_user_id;
END;
$$;
