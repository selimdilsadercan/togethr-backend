-- UPDATE REPORT STATUS - Rapor durumunu güncelleme (Admin only)
-- =====================================================
DROP FUNCTION IF EXISTS update_report_status(UUID, TEXT);
CREATE FUNCTION update_report_status(
    p_report_id UUID,
    p_status TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_report report;
BEGIN
    UPDATE report
    SET 
        status = p_status,
        updated_at = NOW()
    WHERE id = p_report_id
    RETURNING * INTO v_report;
    
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Report not found');
    END IF;
    
    RETURN json_build_object(
        'success', true,
        'id', v_report.id,
        'reporter_id', v_report.reporter_id,
        'list_id', v_report.list_id,
        'reason', v_report.reason,
        'description', v_report.description,
        'status', v_report.status,
        'created_at', v_report.created_at,
        'updated_at', v_report.updated_at
    );
END;
$$;
