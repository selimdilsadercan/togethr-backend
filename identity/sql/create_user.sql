-- CREATE USER - Yeni kullanıcı oluşturma
-- =====================================================
DROP FUNCTION IF EXISTS create_user(TEXT, TEXT, TEXT);
CREATE FUNCTION create_user(
    p_clerk_id TEXT,
    p_username TEXT,
    p_role TEXT DEFAULT 'regular'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user RECORD;
BEGIN
    INSERT INTO "user" (clerk_id, username, role)
    VALUES (p_clerk_id, p_username, p_role)
    RETURNING id, clerk_id, username, role, status, is_onboarding_finished, avatar, created_at, updated_at INTO v_user;
    
    RETURN json_build_object(
        'id', v_user.id,
        'clerk_id', v_user.clerk_id,
        'username', v_user.username,
        'role', v_user.role,
        'status', v_user.status,
        'is_onboarding_finished', v_user.is_onboarding_finished,
        'avatar', v_user.avatar,
        'created_at', v_user.created_at,
        'updated_at', v_user.updated_at
    );
END;
$$;
