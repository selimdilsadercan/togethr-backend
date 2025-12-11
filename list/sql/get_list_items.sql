-- GET LIST ITEMS - Listenin itemlerini getirme
-- =====================================================
DROP FUNCTION IF EXISTS get_list_items(UUID);
CREATE FUNCTION get_list_items(p_list_id UUID)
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
            i.id,
            i.list_id,
            i.name,
            i.image_url,
            i.metadata,
            i.created_at,
            i.updated_at
        FROM activity_item i
        WHERE i.list_id = p_list_id
        ORDER BY i.created_at ASC
    ) t;
    
    RETURN v_result;
END;
$$;
