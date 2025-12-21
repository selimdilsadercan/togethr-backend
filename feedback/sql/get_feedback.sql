-- GET FEEDBACK - Tek geri bildirim getirme
-- =====================================================
DROP FUNCTION IF EXISTS get_feedback(UUID);
CREATE FUNCTION get_feedback(p_feedback_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT json_build_object(
        'id', f.id,
        'user_id', f.user_id,
        'type', f.type,
        'message', f.message,
        'metadata', f.metadata,
        'status', f.status,
        'created_at', f.created_at,
        'updated_at', f.updated_at
    ) INTO v_result
    FROM feedback f
    WHERE f.id = p_feedback_id;
    
    RETURN v_result;
END;
$$;
