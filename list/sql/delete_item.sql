-- DELETE ITEM - Item silme
-- =====================================================
DROP FUNCTION IF EXISTS delete_item(UUID);
CREATE FUNCTION delete_item(p_item_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM activity_item WHERE id = p_item_id;
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    RETURN json_build_object('success', v_deleted_count > 0, 'deleted_count', v_deleted_count);
END;
$$;
