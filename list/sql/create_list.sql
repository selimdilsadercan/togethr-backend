-- CREATE LIST - Yeni liste oluşturma
-- =====================================================
DROP FUNCTION IF EXISTS create_list(UUID, TEXT, TEXT, TEXT, BOOLEAN);
DROP FUNCTION IF EXISTS create_list(UUID, TEXT, TEXT, TEXT, TEXT);
CREATE FUNCTION create_list(
    p_owner_id UUID,
    p_title TEXT,
    p_description TEXT DEFAULT NULL,
    p_category TEXT DEFAULT NULL,
    p_type TEXT DEFAULT 'private'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_list activity_list;
BEGIN
    -- Validate type
    IF p_type NOT IN ('private', 'public', 'curated') THEN
        RAISE EXCEPTION 'Invalid type. Must be private, public, or curated';
    END IF;

    INSERT INTO activity_list (owner_id, title, description, category, type)
    VALUES (p_owner_id, p_title, p_description, p_category, p_type)
    RETURNING * INTO v_list;
    
    RETURN row_to_json(v_list);
END;
$$;
