-- UPDATE LIST - Liste güncelleme
-- =====================================================
DROP FUNCTION IF EXISTS update_list(UUID, TEXT, TEXT, TEXT, BOOLEAN);
DROP FUNCTION IF EXISTS update_list(UUID, TEXT, TEXT, TEXT, TEXT);
CREATE FUNCTION update_list(
    p_list_id UUID,
    p_title TEXT DEFAULT NULL,
    p_description TEXT DEFAULT NULL,
    p_category TEXT DEFAULT NULL,
    p_type TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_list activity_list;
BEGIN
    -- Validate type if provided
    IF p_type IS NOT NULL AND p_type NOT IN ('private', 'public', 'curated') THEN
        RAISE EXCEPTION 'Invalid type. Must be private, public, or curated';
    END IF;

    UPDATE activity_list
    SET 
        title = COALESCE(p_title, title),
        description = COALESCE(p_description, description),
        category = COALESCE(p_category, category),
        type = COALESCE(p_type, type),
        updated_at = NOW()
    WHERE id = p_list_id
    RETURNING * INTO v_list;
    
    RETURN row_to_json(v_list);
END;
$$;
