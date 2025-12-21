-- CREATE REPORT - Yeni rapor oluşturma
-- =====================================================
DROP FUNCTION IF EXISTS create_report(UUID, UUID, TEXT, TEXT);
CREATE FUNCTION create_report(
    p_reporter_id UUID,
    p_list_id UUID,
    p_reason TEXT,
    p_description TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_report report;
BEGIN
    INSERT INTO report (reporter_id, list_id, reason, description)
    VALUES (p_reporter_id, p_list_id, p_reason, p_description)
    RETURNING * INTO v_report;
    
    RETURN row_to_json(v_report);
END;
$$;
