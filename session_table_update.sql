-- Updated activity_session table with 8-digit join code
-- This replaces the existing activity_session table definition

DROP TABLE IF EXISTS activity_session CASCADE;

CREATE TABLE activity_session (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    list_id       UUID NOT NULL REFERENCES activity_list(id) ON DELETE CASCADE,
    admin_user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    join_code     CHAR(8) NOT NULL UNIQUE, -- 8-digit join code
    mode          TEXT NOT NULL
                  CHECK (mode IN ('swipe', 'bracket')),
    state         TEXT NOT NULL DEFAULT 'pending'
                  CHECK (state IN ('pending', 'active', 'completed', 'cancelled')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_session_list ON activity_session(list_id);
CREATE INDEX idx_activity_session_state ON activity_session(state);
CREATE INDEX idx_activity_session_join_code ON activity_session(join_code);

-- Function to generate 8-digit join code
CREATE OR REPLACE FUNCTION generate_join_code()
RETURNS CHAR(8) AS $$
DECLARE
    code CHAR(8);
    exists_check INTEGER;
BEGIN
    LOOP
        -- Generate 8-digit code (numbers only)
        code := LPAD(FLOOR(RANDOM() * 100000000)::TEXT, 8, '0');
        
        -- Check if code already exists
        SELECT COUNT(*) INTO exists_check 
        FROM activity_session 
        WHERE join_code = code;
        
        -- If code doesn't exist, return it
        IF exists_check = 0 THEN
            RETURN code;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;