-- TOGGLE FAVORITE - Favori ekle/kaldır
-- =====================================================
DROP FUNCTION IF EXISTS toggle_favorite(UUID, UUID);
CREATE FUNCTION toggle_favorite(
    p_user_id UUID,
    p_list_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_exists BOOLEAN;
BEGIN
    -- Check if favorite exists
    SELECT EXISTS(
        SELECT 1 FROM favorite_list 
        WHERE user_id = p_user_id AND list_id = p_list_id
    ) INTO v_exists;
    
    IF v_exists THEN
        -- Remove favorite
        DELETE FROM favorite_list 
        WHERE user_id = p_user_id AND list_id = p_list_id;
        RETURN json_build_object('is_favorited', FALSE, 'action', 'removed');
    ELSE
        -- Add favorite
        INSERT INTO favorite_list (user_id, list_id)
        VALUES (p_user_id, p_list_id);
        RETURN json_build_object('is_favorited', TRUE, 'action', 'added');
    END IF;
END;
$$;
