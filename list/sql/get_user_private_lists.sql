-- GET USER PRIVATE LISTS - Kullanıcının private listeleri
-- =====================================================
DROP FUNCTION IF EXISTS get_user_private_lists(UUID);
CREATE FUNCTION get_user_private_lists(p_user_id UUID)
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
            l.id,
            l.owner_id,
            l.title,
            l.description,
            l.category,
            l.type,
            l.is_popular,
            l.created_at,
            l.updated_at,
            (SELECT COUNT(*) FROM activity_item WHERE list_id = l.id) as item_count
        FROM activity_list l
        WHERE l.owner_id = p_user_id
          AND l.type = 'private'
        ORDER BY l.created_at DESC
    ) t;
    
    RETURN v_result;
END;
$$;
