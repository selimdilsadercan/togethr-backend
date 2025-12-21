DROP FUNCTION IF EXISTS start_session;

-- Start a session (change state from 'pending' to 'active')
-- Only the session admin can start the session
CREATE FUNCTION start_session(
    p_session_id UUID,
    p_user_id UUID
)
RETURNS JSON AS $$
DECLARE
    session_record activity_session%ROWTYPE;
    is_admin BOOLEAN;
BEGIN
    -- Check if user is the session admin
    SELECT (admin_user_id = p_user_id) INTO is_admin
    FROM activity_session
    WHERE id = p_session_id;
    
    IF is_admin IS NULL THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Session not found'
        );
    END IF;
    
    IF NOT is_admin THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Only the session admin can start the session'
        );
    END IF;
    
    -- Check if session is in 'pending' state
    SELECT * INTO session_record
    FROM activity_session
    WHERE id = p_session_id;
    
    IF session_record.state != 'pending' THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Session is not in pending state. Current state: ' || session_record.state
        );
    END IF;
    
    -- Update session state to 'active'
    UPDATE activity_session
    SET state = 'active', updated_at = NOW()
    WHERE id = p_session_id
    RETURNING * INTO session_record;
    
    RETURN json_build_object(
        'success', true,
        'session', json_build_object(
            'id', session_record.id,
            'list_id', session_record.list_id,
            'admin_user_id', session_record.admin_user_id,
            'name', session_record.name,
            'join_code', session_record.join_code,
            'mode', session_record.mode,
            'state', session_record.state,
            'created_at', session_record.created_at,
            'updated_at', session_record.updated_at
        )
    );
END;
$$ LANGUAGE plpgsql;
