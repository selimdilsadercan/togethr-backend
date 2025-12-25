-- Function to join session by code (finds session and adds user as participant)

DROP FUNCTION IF EXISTS join_session_by_code;

CREATE FUNCTION join_session_by_code(
    p_user_id UUID,
    p_join_code TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_session_id UUID;
    v_session JSONB;
    v_existing_participant UUID;
BEGIN
    -- Find session by join code
    SELECT id INTO v_session_id
    FROM activity_session
    WHERE join_code = p_join_code
    AND state != 'completed';
    
    -- Check if session exists
    IF v_session_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Session not found or already completed'
        );
    END IF;
    
    -- Check if user is already a participant
    SELECT id INTO v_existing_participant
    FROM session_participant
    WHERE session_id = v_session_id
    AND user_id = p_user_id;
    
    -- Add user as participant if not already joined
    IF v_existing_participant IS NULL THEN
        INSERT INTO session_participant (session_id, user_id, role)
        VALUES (v_session_id, p_user_id, 'participant');
    END IF;
    
    -- Get session details
    SELECT jsonb_build_object(
        'id', s.id,
        'list_id', s.list_id,
        'admin_user_id', s.admin_user_id,
        'name', s.name,
        'join_code', s.join_code,
        'mode', s.mode,
        'state', s.state,
        'created_at', s.created_at
    ) INTO v_session
    FROM activity_session s
    WHERE s.id = v_session_id;
    
    RETURN jsonb_build_object(
        'success', true,
        'session_id', v_session_id,
        'session', v_session,
        'already_member', v_existing_participant IS NOT NULL
    );
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT EXECUTE ON FUNCTION join_session_by_code TO anon;
GRANT EXECUTE ON FUNCTION join_session_by_code TO authenticated;
