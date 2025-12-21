DROP FUNCTION IF EXISTS get_session_votes;

-- Get all votes for a session with aggregated results
-- Returns votes grouped by item with vote counts
CREATE FUNCTION get_session_votes(
    p_session_id UUID,
    p_user_id UUID DEFAULT NULL  -- Optional: filter by specific user
)
RETURNS JSON AS $$
DECLARE
    session_exists BOOLEAN;
    votes_data JSON;
    item_results JSON;
    total_participants INTEGER;
BEGIN
    -- Check if session exists
    SELECT EXISTS(
        SELECT 1 FROM activity_session WHERE id = p_session_id
    ) INTO session_exists;
    
    IF NOT session_exists THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Session not found'
        );
    END IF;
    
    -- Get total participants count
    SELECT COUNT(*) INTO total_participants
    FROM session_participant
    WHERE session_id = p_session_id;
    
    -- Get individual votes
    IF p_user_id IS NOT NULL THEN
        -- Get votes for specific user
        SELECT json_agg(
            json_build_object(
                'id', v.id,
                'item_id', v.item_id,
                'item_name', ai.name,
                'item_image_url', ai.image_url,
                'vote_value', v.vote_value,
                'created_at', v.created_at
            )
        ) INTO votes_data
        FROM vote v
        JOIN activity_item ai ON v.item_id = ai.id
        WHERE v.session_id = p_session_id AND v.user_id = p_user_id AND v.matchup_id IS NULL;
    ELSE
        -- Get all votes with user info
        SELECT json_agg(
            json_build_object(
                'id', v.id,
                'user_id', v.user_id,
                'username', u.username,
                'item_id', v.item_id,
                'item_name', ai.name,
                'vote_value', v.vote_value,
                'created_at', v.created_at
            )
        ) INTO votes_data
        FROM vote v
        JOIN activity_item ai ON v.item_id = ai.id
        JOIN app_user u ON v.user_id = u.id
        WHERE v.session_id = p_session_id AND v.matchup_id IS NULL;
    END IF;
    
    -- Get aggregated results per item
    SELECT json_agg(
        json_build_object(
            'item_id', item_id,
            'item_name', item_name,
            'item_image_url', item_image_url,
            'positive_votes', positive_votes,
            'negative_votes', negative_votes,
            'total_votes', total_votes,
            'score', score
        )
        ORDER BY score DESC
    ) INTO item_results
    FROM (
        SELECT 
            ai.id AS item_id,
            ai.name AS item_name,
            ai.image_url AS item_image_url,
            COUNT(CASE WHEN v.vote_value > 0 THEN 1 END) AS positive_votes,
            COUNT(CASE WHEN v.vote_value < 0 THEN 1 END) AS negative_votes,
            COUNT(*) AS total_votes,
            SUM(v.vote_value) AS score
        FROM activity_item ai
        LEFT JOIN vote v ON v.item_id = ai.id AND v.session_id = p_session_id AND v.matchup_id IS NULL
        WHERE ai.list_id = (SELECT list_id FROM activity_session WHERE id = p_session_id)
        GROUP BY ai.id, ai.name, ai.image_url
    ) AS aggregated;
    
    RETURN json_build_object(
        'success', true,
        'total_participants', total_participants,
        'votes', COALESCE(votes_data, '[]'::json),
        'results', COALESCE(item_results, '[]'::json)
    );
END;
$$ LANGUAGE plpgsql;
