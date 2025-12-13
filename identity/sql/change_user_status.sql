-- CHANGE USER STATUS - Kullanıcı durumunu değiştirme (Ban/Deactivate/Activate)
-- =====================================================
DROP FUNCTION IF EXISTS change_user_status(UUID, TEXT);
CREATE FUNCTION change_user_status(
    p_user_id UUID,
    p_new_status TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user RECORD;
BEGIN
    -- Status validasyonu
    IF p_new_status NOT IN ('active', 'banned', 'deactivated') THEN
        RETURN json_build_object('success', false, 'error', 'Invalid status');
    END IF;

    UPDATE "user"
    SET 
        status = p_new_status,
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
