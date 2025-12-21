DROP FUNCTION IF EXISTS create_session;

CREATE FUNCTION create_session(
    p_user_id UUID,
    p_list_id UUID DEFAULT NULL,
    p_session_name TEXT DEFAULT 'New Session'
)
RETURNS TABLE(
    session_id UUID,
    list_id UUID,
    admin_user_id UUID,
    name TEXT,
    join_code TEXT,
    mode TEXT,
    state TEXT,
    created_at TIMESTAMPTZ
) AS $$
DECLARE
    v_list_id UUID;
    v_session_id UUID;
    v_join_code CHAR(8);
BEGIN
    -- If list_id is provided, copy the list; otherwise create a new empty list
    IF p_list_id IS NOT NULL THEN
        -- Copy existing list
        INSERT INTO activity_list (owner_id, title, description, category, is_public)
        SELECT p_user_id, title || ' (Session Copy)', description, category, false
        FROM activity_list 
        WHERE activity_list.id = p_list_id
        RETURNING activity_list.id INTO v_list_id;
        
        -- Copy all items from the original list
        INSERT INTO activity_item (list_id, name, image_url, metadata)
        SELECT v_list_id, ai.name, ai.image_url, ai.metadata
        FROM activity_item ai
        WHERE ai.list_id = p_list_id;
    ELSE
        -- Create new empty list
        INSERT INTO activity_list (owner_id, title, description, is_public)
        VALUES (p_user_id, p_session_name || ' List', 'Session list', false)
        RETURNING activity_list.id INTO v_list_id;
    END IF;
    
    -- Generate unique join code
    v_join_code := generate_join_code();
    
    -- Create session
    INSERT INTO activity_session (list_id, admin_user_id, name, join_code, mode, state)
    VALUES (v_list_id, p_user_id, p_session_name, v_join_code, 'swipe', 'pending')
    RETURNING activity_session.id INTO v_session_id;
    
    -- Add creator as session admin
    INSERT INTO session_participant (session_id, user_id, role)
    VALUES (v_session_id, p_user_id, 'admin');
    
    -- Return session details (fixed - explicitly cast to match return types)
    RETURN QUERY
    SELECT 
        activity_session.id::UUID,
        activity_session.list_id::UUID,
        activity_session.admin_user_id::UUID,
        activity_session.name::TEXT,
        activity_session.join_code::TEXT,
        activity_session.mode::TEXT,
        activity_session.state::TEXT,
        activity_session.created_at::TIMESTAMPTZ
    FROM activity_session
    WHERE activity_session.id = v_session_id;
    
    RETURN;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT EXECUTE ON FUNCTION create_session TO anon;
