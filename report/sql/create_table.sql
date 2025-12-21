-- REPORT TABLE - Rapor tablosu
-- =====================================================
CREATE TABLE IF NOT EXISTS report (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    list_id UUID NOT NULL REFERENCES activity_list(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_report_reporter_id ON report(reporter_id);
CREATE INDEX IF NOT EXISTS idx_report_list_id ON report(list_id);
CREATE INDEX IF NOT EXISTS idx_report_status ON report(status);
CREATE INDEX IF NOT EXISTS idx_report_created_at ON report(created_at DESC);

-- Prevent duplicate reports from same user for same list
CREATE UNIQUE INDEX IF NOT EXISTS idx_report_unique_user_list ON report(reporter_id, list_id);
