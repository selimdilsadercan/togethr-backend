DROP FUNCTION IF EXISTS leave_session;

-- Leave a session
-- Admin cannot leave (they should cancel the session instead)
CREATE FUNCTION leave_session(
    p_session_id UUID,
    p_user_id UUID
)
RETURNS JSON AS $$
DECLARE
    session_record activity_session%ROWTYPE;
    participant_record session_participant%ROWTYPE;
BEGIN
    -- Check if session exists
    SELECT * INTO session_record
    FROM activity_session
    WHERE id = p_session_id;
    
    IF session_record.id IS NULL THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Session not found'
        );
    END IF;
    
    -- Check if session is still joinable (not completed or cancelled)
    IF session_record.state IN ('completed', 'cancelled') THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Cannot leave a ' || session_record.state || ' session'
        );
    END IF;
    
    -- Check if user is a participant
    SELECT * INTO participant_record
    FROM session_participant
    WHERE session_id = p_session_id AND user_id = p_user_id;
    
    IF participant_record.id IS NULL THEN
        RETURN json_build_object(
            'success', false,
            'error', 'User is not a participant in this session'
        );
    END IF;
    
    -- Check if user is the admin
    IF session_record.admin_user_id = p_user_id THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Session admin cannot leave. Please cancel the session instead.'
        );
    END IF;
    
    -- Delete participant record
    DELETE FROM session_participant
    WHERE session_id = p_session_id AND user_id = p_user_id;
    
    -- Also delete any votes by this user in this session
    DELETE FROM vote
    WHERE session_id = p_session_id AND user_id = p_user_id;
    
    RETURN json_build_object(
        'success', true,
        'message', 'Successfully left the session'
    );
END;
$$ LANGUAGE plpgsql;
