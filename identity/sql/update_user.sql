-- UPDATE USER - Kullanıcı bilgilerini güncelleme
-- =====================================================
DROP FUNCTION IF EXISTS update_user(UUID, TEXT, BOOLEAN, TEXT);
CREATE FUNCTION update_user(
    p_user_id UUID,
    p_username TEXT DEFAULT NULL,
    p_is_onboarding_finished BOOLEAN DEFAULT NULL,
    p_avatar TEXT DEFAULT NULL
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
        is_onboarding_finished = COALESCE(p_is_onboarding_finished, is_onboarding_finished),
        avatar = COALESCE(p_avatar, avatar),
        updated_at = NOW()
    WHERE id = p_user_id
    RETURNING id, clerk_id, username, role, status, is_onboarding_finished, avatar, created_at, updated_at INTO v_user;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'User not found');
    END IF;
    
    RETURN json_build_object(
        'success', true,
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
