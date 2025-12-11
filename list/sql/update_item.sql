-- UPDATE ITEM - Item güncelleme
-- =====================================================
DROP FUNCTION IF EXISTS update_item(UUID, TEXT, TEXT, TEXT);
CREATE FUNCTION update_item(
    p_item_id UUID,
    p_name TEXT DEFAULT NULL,
    p_image_url TEXT DEFAULT NULL,
    p_metadata TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_item activity_item;
BEGIN
    UPDATE activity_item
    SET 
        name = COALESCE(p_name, name),
        image_url = COALESCE(p_image_url, image_url),
        metadata = COALESCE(p_metadata, metadata),
        updated_at = NOW()
    WHERE id = p_item_id
    RETURNING * INTO v_item;
    
    RETURN row_to_json(v_item);
END;
$$;
