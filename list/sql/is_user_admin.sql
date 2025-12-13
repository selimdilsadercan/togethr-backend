-- CHECK IF USER IS ADMIN - Kullanıcının admin olup olmadığını kontrol etme
-- =====================================================
DROP FUNCTION IF EXISTS is_user_admin(UUID);
CREATE FUNCTION is_user_admin(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_is_admin BOOLEAN;
BEGIN
    SELECT (role = 'system_admin') INTO v_is_admin
    FROM app_user
    WHERE id = p_user_id;
    
    RETURN COALESCE(v_is_admin, FALSE);
END;
$$;
