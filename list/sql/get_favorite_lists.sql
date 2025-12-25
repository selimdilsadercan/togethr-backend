-- GET FAVORITE LISTS - Kullanıcının favori listeleri
-- =====================================================
DROP FUNCTION IF EXISTS get_favorite_lists(UUID);
CREATE FUNCTION get_favorite_lists(p_user_id UUID)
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
            f.created_at as favorited_at,
            (SELECT COUNT(*) FROM activity_item WHERE list_id = l.id) as item_count
        FROM favorite_list f
        JOIN activity_list l ON l.id = f.list_id
        WHERE f.user_id = p_user_id
        ORDER BY f.created_at DESC
    ) t;
    
    RETURN v_result;
END;
$$;
