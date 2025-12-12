-- Function to get user by Clerk ID
CREATE OR REPLACE FUNCTION get_user_by_clerk_id(
    p_clerk_id TEXT
)
RETURNS TABLE(
    user_id UUID,
    username TEXT,
    email TEXT,
    role TEXT,
    status TEXT,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id,
        u.username,
        u.email,
        u.role,
        u.status,
        u.created_at
    FROM app_user u
    WHERE u.firebase_uid = p_clerk_id;
    
    RETURN;
END;
$$ LANGUAGE plpgsql;