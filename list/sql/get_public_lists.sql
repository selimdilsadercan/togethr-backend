-- GET PUBLIC LISTS - Public listeleri getirme (pagination)
-- =====================================================
DROP FUNCTION IF EXISTS get_public_lists(INTEGER, INTEGER, TEXT);
CREATE FUNCTION get_public_lists(
    p_limit INTEGER DEFAULT 20,
    p_offset INTEGER DEFAULT 0,
    p_category TEXT DEFAULT NULL
)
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
                'item_count', (SELECT COUNT(*) FROM activity_item WHERE list_id = l.id)
            )
        ),
        '[]'::json
    ) INTO v_result
    FROM activity_list l
    WHERE l.is_public = TRUE
      AND (p_category IS NULL OR l.category = p_category)
    ORDER BY l.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
    
    RETURN v_result;
END;
$$;
