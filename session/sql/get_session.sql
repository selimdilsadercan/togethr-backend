DROP FUNCTION IF EXISTS get_session;

CREATE FUNCTION get_session(
    p_session_id UUID
)
RETURNS JSON AS $$
DECLARE
    session_data JSON;
    participants_data JSON;
    result JSON;
BEGIN
    -- Get session details
    SELECT json_build_object(
        'id', s.id,
        'list_id', s.list_id,
        'admin_user_id', s.admin_user_id,
        'name', s.name,
        'join_code', s.join_code,
        'mode', s.mode,
        'state', s.state,
        'created_at', s.created_at,
        'updated_at', s.updated_at
    ) INTO session_data
    FROM activity_session s
    WHERE s.id = p_session_id;
    
    -- If session not found, return null
    IF session_data IS NULL THEN
        RETURN NULL;
    END IF;
    
    -- Get participants with user details
    SELECT json_agg(
        json_build_object(
            'id', sp.id,
            'user_id', sp.user_id,
            'username', u.username,
            'email', u.email,
            'role', sp.role,
            'joined_at', sp.joined_at
        )
    ) INTO participants_data
    FROM session_participant sp
    JOIN app_user u ON sp.user_id = u.id
    WHERE sp.session_id = p_session_id;
    
    -- Combine session and participants data
    result := json_build_object(
        'session', session_data,
        'participants', COALESCE(participants_data, '[]'::json)
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;