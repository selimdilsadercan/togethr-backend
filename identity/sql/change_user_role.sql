-- CHANGE USER ROLE - Kullanıcı rolünü değiştirme (Admin only)
-- =====================================================
DROP FUNCTION IF EXISTS change_user_role(UUID, TEXT);
CREATE FUNCTION change_user_role(
    p_user_id UUID,
    p_new_role TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user RECORD;
BEGIN
    -- Rol validasyonu
    IF p_new_role NOT IN ('regular', 'publisher', 'system_admin') THEN
        RETURN json_build_object('success', false, 'error', 'Invalid role');
    END IF;

    UPDATE "user"
    SET 
        role = p_new_role,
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
