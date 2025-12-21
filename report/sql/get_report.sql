-- GET REPORT - Tek rapor getirme
-- =====================================================
DROP FUNCTION IF EXISTS get_report(UUID);
CREATE FUNCTION get_report(p_report_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT json_build_object(
        'id', r.id,
        'reporter_id', r.reporter_id,
        'list_id', r.list_id,
        'reason', r.reason,
        'description', r.description,
        'status', r.status,
        'created_at', r.created_at,
        'updated_at', r.updated_at
    ) INTO v_result
    FROM report r
    WHERE r.id = p_report_id;
    
    RETURN v_result;
END;
$$;
