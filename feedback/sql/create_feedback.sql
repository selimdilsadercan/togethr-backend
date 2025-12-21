-- CREATE FEEDBACK - Yeni geri bildirim oluşturma
-- =====================================================
DROP FUNCTION IF EXISTS create_feedback(UUID, TEXT, TEXT, TEXT);
CREATE FUNCTION create_feedback(
    p_user_id UUID,
    p_type TEXT,
    p_message TEXT,
    p_metadata TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_feedback feedback;
BEGIN
    INSERT INTO feedback (user_id, type, message, metadata)
    VALUES (p_user_id, p_type, p_message, p_metadata)
    RETURNING * INTO v_feedback;
    
    RETURN row_to_json(v_feedback);
END;
$$;
