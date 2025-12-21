-- DELETE REPORT - Rapor silme
-- =====================================================
DROP FUNCTION IF EXISTS delete_report(UUID);
CREATE FUNCTION delete_report(p_report_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM report WHERE id = p_report_id;
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    RETURN json_build_object('success', v_deleted_count > 0, 'deleted_count', v_deleted_count);
END;
$$;
