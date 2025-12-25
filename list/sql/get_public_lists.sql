-- GET PUBLIC LISTS - Public ve curated listeleri getirme
-- =====================================================
DROP FUNCTION IF EXISTS get_public_lists(TEXT);
DROP FUNCTION IF EXISTS get_public_lists(TEXT, TEXT);
CREATE FUNCTION get_public_lists(
    p_category TEXT DEFAULT NULL,
    p_type TEXT DEFAULT NULL
)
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
        WHERE l.type IN ('public', 'curated')
          AND (p_category IS NULL OR l.category = p_category)
          AND (p_type IS NULL OR l.type = p_type)
        ORDER BY l.created_at DESC
    ) t;
    
    RETURN v_result;
END;
$$;
