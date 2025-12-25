-- GET LIST - Tek liste getirme (items dahil)
-- =====================================================
DROP FUNCTION IF EXISTS get_list(UUID);
CREATE FUNCTION get_list(p_list_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT json_build_object(
        'id', l.id,
        'owner_id', l.owner_id,
        'owner_username', u.username,
        'owner_avatar', u.avatar,
        'title', l.title,
        'description', l.description,
        'category', l.category,
        'type', l.type,
        'is_popular', l.is_popular,
        'created_at', l.created_at,
        'updated_at', l.updated_at,
        'items', COALESCE(
            (SELECT json_agg(
                json_build_object(
                    'id', i.id,
                    'name', i.name,
                    'image_url', i.image_url,
                    'metadata', i.metadata,
                    'created_at', i.created_at
                )
            )
            FROM activity_item i
            WHERE i.list_id = l.id
            ), '[]'::json
        )
    ) INTO v_result
    FROM activity_list l
    LEFT JOIN "user" u ON l.owner_id = u.id
    WHERE l.id = p_list_id;
    
    RETURN v_result;
END;
$$;
