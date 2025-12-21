-- GET ALL FEEDBACKS - Tüm geri bildirimleri getirme (pagination)
-- =====================================================
DROP FUNCTION IF EXISTS get_all_feedbacks(INTEGER, INTEGER, TEXT);
CREATE FUNCTION get_all_feedbacks(
    p_limit INTEGER DEFAULT 20,
    p_offset INTEGER DEFAULT 0,
    p_status TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT COALESCE(
        json_agg(t),
        '[]'::json
    ) INTO v_result
    FROM (
        SELECT 
            f.id,
            f.user_id,
            f.type,
            f.message,
            f.metadata,
            f.status,
            f.created_at,
            f.updated_at
        FROM feedback f
        WHERE (p_status IS NULL OR f.status = p_status)
        ORDER BY f.created_at DESC
        LIMIT p_limit
        OFFSET p_offset
    ) t;
    
    RETURN v_result;
END;
$$;
