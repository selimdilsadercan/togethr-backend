-- ADD ITEM TO LIST - Listeye item ekleme
-- =====================================================
DROP FUNCTION IF EXISTS add_item_to_list(UUID, TEXT, TEXT, TEXT);
CREATE FUNCTION add_item_to_list(
    p_list_id UUID,
    p_name TEXT,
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
    INSERT INTO activity_item (list_id, name, image_url, metadata)
    VALUES (p_list_id, p_name, p_image_url, p_metadata)
    RETURNING * INTO v_item;
    
    RETURN row_to_json(v_item);
END;
$$;
