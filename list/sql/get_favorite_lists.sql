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
        json_agg(
            json_build_object(
                'id', l.id,
                'owner_id', l.owner_id,
                'title', l.title,
                'description', l.description,
                'category', l.category,
                'is_public', l.is_public,
                'created_at', l.created_at,
                'updated_at', l.updated_at,
                'favorited_at', f.created_at,
                'item_count', (SELECT COUNT(*) FROM activity_item WHERE list_id = l.id)
            )
        ),
        '[]'::json
    ) INTO v_result
    FROM favorite_list f
    JOIN activity_list l ON l.id = f.list_id
    WHERE f.user_id = p_user_id
    ORDER BY f.created_at DESC;
    
    RETURN v_result;
END;
$$;
