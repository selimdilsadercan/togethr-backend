DROP FUNCTION IF EXISTS submit_vote;

-- Submit a vote in a session (swipe mode - no matchup_id)
-- User must be a participant in the session
CREATE FUNCTION submit_vote(
    p_session_id UUID,
    p_user_id UUID,
    p_item_id UUID,
    p_vote_value SMALLINT
)
RETURNS JSON AS $$
DECLARE
    session_record activity_session%ROWTYPE;
    participant_id UUID;
    vote_record vote%ROWTYPE;
    item_exists BOOLEAN;
BEGIN
    -- Check if session exists and get its state
    SELECT * INTO session_record
    FROM activity_session
    WHERE id = p_session_id;
    
    IF session_record.id IS NULL THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Session not found'
        );
    END IF;
    
    -- Check if session is active
    IF session_record.state != 'active' THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Session is not active. Current state: ' || session_record.state
        );
    END IF;
    
    -- Check if user is a participant in the session
    SELECT sp.id INTO participant_id
    FROM session_participant sp
    WHERE sp.session_id = p_session_id AND sp.user_id = p_user_id;
    
    IF participant_id IS NULL THEN
        RETURN json_build_object(
            'success', false,
            'error', 'User is not a participant in this session'
        );
    END IF;
    
    -- Check if item exists and belongs to the session's list
    SELECT EXISTS(
        SELECT 1 FROM activity_item ai
        WHERE ai.id = p_item_id AND ai.list_id = session_record.list_id
    ) INTO item_exists;
    
    IF NOT item_exists THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Item not found in the session list'
        );
    END IF;
    
    -- Insert or update vote (upsert)
    INSERT INTO vote (session_id, user_id, item_id, vote_value, matchup_id)
    VALUES (p_session_id, p_user_id, p_item_id, p_vote_value, NULL)
    ON CONFLICT (session_id, user_id, item_id) WHERE matchup_id IS NULL
    DO UPDATE SET vote_value = p_vote_value, created_at = NOW()
    RETURNING * INTO vote_record;
    
    RETURN json_build_object(
        'success', true,
        'vote', json_build_object(
            'id', vote_record.id,
            'session_id', vote_record.session_id,
            'user_id', vote_record.user_id,
            'item_id', vote_record.item_id,
            'vote_value', vote_record.vote_value,
            'created_at', vote_record.created_at
        )
    );
END;
$$ LANGUAGE plpgsql;
