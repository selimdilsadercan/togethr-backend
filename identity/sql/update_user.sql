-- UPDATE USER - Kullanıcı bilgilerini güncelleme
-- =====================================================
DROP FUNCTION IF EXISTS update_user(UUID, TEXT);
CREATE FUNCTION update_user(
    p_user_id UUID,
    p_username TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user RECORD;
BEGIN
    UPDATE "user"
    SET 
        username = COALESCE(p_username, username),
        updated_at = NOW()
    WHERE id = p_user_id
    RETURNING id, clerk_id, username, role, status, created_at, updated_at INTO v_user;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'User not found');
    END IF;
    
    RETURN json_build_object(
        'success', true,
        'user_id', v_user.id,
        'clerk_id', v_user.clerk_id,
        'username', v_user.username,
        'role', v_user.role,
        'status', v_user.status,
        'created_at', v_user.created_at,
        'updated_at', v_user.updated_at
    );
END;
$$;
