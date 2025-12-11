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
        json_agg(
            json_build_object(
                'id', i.id,
                'list_id', i.list_id,
                'name', i.name,
                'image_url', i.image_url,
                'metadata', i.metadata,
                'created_at', i.created_at,
                'updated_at', i.updated_at
            )
        ),
        '[]'::json
    ) INTO v_result
    FROM activity_item i
    WHERE i.list_id = p_list_id
    ORDER BY i.created_at ASC;
    
    RETURN v_result;
END;
$$;
