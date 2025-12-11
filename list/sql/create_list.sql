-- CREATE LIST - Yeni liste oluşturma
-- =====================================================
DROP FUNCTION IF EXISTS create_list(UUID, TEXT, TEXT, TEXT, BOOLEAN);
CREATE FUNCTION create_list(
    p_owner_id UUID,
    p_title TEXT,
    p_description TEXT DEFAULT NULL,
    p_category TEXT DEFAULT NULL,
    p_is_public BOOLEAN DEFAULT FALSE
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_list activity_list;
BEGIN
    INSERT INTO activity_list (owner_id, title, description, category, is_public)
    VALUES (p_owner_id, p_title, p_description, p_category, p_is_public)
    RETURNING * INTO v_list;
    
    RETURN row_to_json(v_list);
END;
$$;
