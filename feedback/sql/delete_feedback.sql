-- DELETE FEEDBACK - Geri bildirim silme
-- =====================================================
DROP FUNCTION IF EXISTS delete_feedback(UUID);
CREATE FUNCTION delete_feedback(p_feedback_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM feedback WHERE id = p_feedback_id;
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    RETURN json_build_object('success', v_deleted_count > 0, 'deleted_count', v_deleted_count);
END;
$$;
