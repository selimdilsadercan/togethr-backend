DROP FUNCTION IF EXISTS get_user_active_sessions;

-- Get all active (pending or active) sessions for a specific user
CREATE FUNCTION get_user_active_sessions(
    p_user_id UUID
)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_agg(
        json_build_object(
            'id', s.id,
            'list_id', s.list_id,
            'admin_user_id', s.admin_user_id,
            'name', s.name,
            'join_code', s.join_code,
            'mode', s.mode,
            'state', s.state,
            'created_at', s.created_at
        )
    ) INTO result
    FROM activity_session s
    JOIN session_participant sp ON s.id = sp.session_id
    WHERE sp.user_id = p_user_id 
    AND s.state IN ('pending', 'active')
    ORDER BY s.created_at DESC;

    RETURN COALESCE(result, '[]'::json);
END;
$$ LANGUAGE plpgsql;
