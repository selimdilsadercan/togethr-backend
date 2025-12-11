-- DELETE LIST - Liste silme
-- =====================================================
DROP FUNCTION IF EXISTS delete_list(UUID);
CREATE FUNCTION delete_list(p_list_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM activity_list WHERE id = p_list_id;
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    RETURN json_build_object('success', v_deleted_count > 0, 'deleted_count', v_deleted_count);
END;
$$;
