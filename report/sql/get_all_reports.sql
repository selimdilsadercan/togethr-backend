-- GET ALL REPORTS - Tüm raporları getirme (pagination)
-- =====================================================
DROP FUNCTION IF EXISTS get_all_reports(INTEGER, INTEGER, TEXT);
CREATE FUNCTION get_all_reports(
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
            r.id,
            r.reporter_id,
            r.list_id,
            r.reason,
            r.description,
            r.status,
            r.created_at,
            r.updated_at,
            u.username as reporter_username,
            l.title as list_title
        FROM report r
        LEFT JOIN "user" u ON r.reporter_id = u.id
        LEFT JOIN activity_list l ON r.list_id = l.id
        WHERE (p_status IS NULL OR r.status = p_status)
        ORDER BY r.created_at DESC
        LIMIT p_limit
        OFFSET p_offset
    ) t;
    
    RETURN v_result;
END;
$$;
