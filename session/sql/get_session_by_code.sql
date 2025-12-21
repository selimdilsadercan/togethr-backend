-- Function to get session by join code

DROP FUNCTION IF EXISTS get_session_by_code;

CREATE FUNCTION get_session_by_code(
    p_join_code TEXT
)
RETURNS TABLE(
    session_id UUID,
    list_id UUID,
    admin_user_id UUID,
    name TEXT,
    join_code CHAR(8),
    mode TEXT,
    state TEXT,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        s.id,
        s.list_id,
        s.admin_user_id,
        s.name,
        s.join_code,
        s.mode,
        s.state,
        s.created_at
    FROM activity_session s
    WHERE s.join_code = p_join_code;
    
    RETURN;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_session_by_code TO anon;