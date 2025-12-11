-- UPDATE LIST - Liste güncelleme
-- =====================================================
DROP FUNCTION IF EXISTS update_list(UUID, TEXT, TEXT, TEXT, BOOLEAN);
CREATE FUNCTION update_list(
    p_list_id UUID,
    p_title TEXT DEFAULT NULL,
    p_description TEXT DEFAULT NULL,
    p_category TEXT DEFAULT NULL,
    p_is_public BOOLEAN DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_list activity_list;
BEGIN
    UPDATE activity_list
    SET 
        title = COALESCE(p_title, title),
        description = COALESCE(p_description, description),
        category = COALESCE(p_category, category),
        is_public = COALESCE(p_is_public, is_public),
        updated_at = NOW()
    WHERE id = p_list_id
    RETURNING * INTO v_list;
    
    RETURN row_to_json(v_list);
END;
$$;
