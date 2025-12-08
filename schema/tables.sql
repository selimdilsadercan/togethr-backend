CREATE TABLE app_user (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firebase_uid    TEXT UNIQUE,        -- Authentication mekanizması için
    username        TEXT NOT NULL UNIQUE,
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT,               -- RegisterUser use case'i için gerekli
    role            TEXT NOT NULL DEFAULT 'regular'
                     CHECK (role IN ('regular', 'publisher', 'system_admin')),
    status          TEXT NOT NULL DEFAULT 'active'
                     CHECK (status IN ('active', 'banned', 'deactivated')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_app_user_role ON app_user(role);
CREATE INDEX idx_app_user_status ON app_user(status);

-- ACTIVITY LISTS & ITEMS
CREATE TABLE activity_list (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),  -- list_id
    owner_id        UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    title           TEXT NOT NULL,
    description     TEXT,
    category        TEXT,
    is_public       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_list_owner    ON activity_list(owner_id);
CREATE INDEX idx_activity_list_public   ON activity_list(is_public);
CREATE INDEX idx_activity_list_category ON activity_list(category);

-- ====== ITEM ======
CREATE TABLE activity_item (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),  -- item_id
    list_id         UUID NOT NULL REFERENCES activity_list(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    image_url       TEXT,
    metadata        TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_item_list ON activity_item(list_id);

-- Kullanıcıların favori listeleri 
CREATE TABLE favorite_list (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    list_id         UUID NOT NULL REFERENCES activity_list(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, list_id)
);

CREATE INDEX idx_favorite_list_user ON favorite_list(user_id);

-- Profile ekranındaki Friends Count için
CREATE TABLE user_friendship (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    friend_id       UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, friend_id)
);

CREATE INDEX idx_user_friendship_user ON user_friendship(user_id);

--  SESSIONS & PARTICIPANTS
-- Session Management: create/join/leave + role-based (Session Admin, Participant)
CREATE TABLE activity_session (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(), -- session_id
    list_id       UUID NOT NULL REFERENCES activity_list(id) ON DELETE CASCADE,
    admin_user_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    join_code     VARCHAR(12) NOT NULL UNIQUE,
    mode          TEXT NOT NULL
                  CHECK (mode IN ('swipe', 'bracket')),   -- enum mode
    state         TEXT NOT NULL DEFAULT 'pending'
                  CHECK (state IN ('pending', 'active', 'completed', 'cancelled')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    
    
);

CREATE INDEX idx_activity_session_list
    ON activity_session(list_id);

CREATE INDEX idx_activity_session_state
    ON activity_session(state);



CREATE TABLE session_participant (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(), -- participant_id
    session_id UUID NOT NULL REFERENCES activity_session(id) ON DELETE CASCADE,
    user_id    UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    role       TEXT NOT NULL
               CHECK (role IN ('admin', 'participant')),   -- enum role
    joined_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Bir kullanıcı aynı session'a sadece 1 kez katılsın
CREATE UNIQUE INDEX idx_session_participant_unique
    ON session_participant(session_id, user_id);

CREATE INDEX idx_session_participant_session
    ON session_participant(session_id);



CREATE TABLE session_invitation (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES activity_session(id) ON DELETE CASCADE,
    inviter_id      UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    invitee_id      UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_at    TIMESTAMPTZ,
    UNIQUE (session_id, invitee_id)
);

-- davetli kullanıcının tüm davetlerini hızlı bulmak için
CREATE INDEX idx_session_invitation_invitee
    ON session_invitation(invitee_id);

-- belirli bir session’daki tüm davetleri hızlı bulmak için 
CREATE INDEX idx_session_invitation_session
    ON session_invitation(session_id);

-- MATCHUPS (Bracket mode için eşleşmeler)
CREATE TABLE matchup (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES activity_session(id) ON DELETE CASCADE,
    round           INTEGER NOT NULL,  -- 1. tur, 2. tur vs.
    item1_id        UUID NOT NULL REFERENCES activity_item(id) ON DELETE CASCADE,
    item2_id        UUID NOT NULL REFERENCES activity_item(id) ON DELETE CASCADE,
    winner_item_id  UUID REFERENCES activity_item(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_matchup_session_round
    ON matchup(session_id, round);

-- VOTES (Swipe & Bracket)
CREATE TABLE vote (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID NOT NULL REFERENCES activity_session(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    matchup_id      UUID REFERENCES matchup(id) ON DELETE CASCADE,
    item_id         UUID NOT NULL REFERENCES activity_item(id) ON DELETE CASCADE,
    vote_value      SMALLINT NOT NULL,         -- örn. 1 = seçildi / beğenildi, -1 = dislike
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Sorgu hızlandırma indexleri
CREATE INDEX idx_vote_session     ON vote(session_id);
CREATE INDEX idx_vote_user        ON vote(user_id);

-- SWIPE: aynı session’da aynı user, aynı item için sadece 1 oy
CREATE UNIQUE INDEX idx_vote_unique_swipe
    ON vote(session_id, user_id, item_id)
    WHERE matchup_id IS NULL;

-- BRACKET: aynı session’da aynı user, aynı matchup için sadece 1 oy
CREATE UNIQUE INDEX idx_vote_unique_bracket
    ON vote(session_id, user_id, matchup_id)
    WHERE matchup_id IS NOT NULL;

CREATE TABLE list_report (
    report_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    list_id     UUID NOT NULL REFERENCES activity_list(id) ON DELETE CASCADE,
    reporter_id UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    reason      TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_list_report_list   ON list_report(list_id);
CREATE INDEX idx_list_report_reporter ON list_report(reporter_id);

CREATE TABLE audit_log (
    log_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id   UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    action     TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_log_actor ON audit_log(actor_id);

-- NOTIFICATIONS
-- Örn. "session daveti", "session sonucu", "list rapor sonucu" bildirimi
CREATE TABLE notification (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
    notif_type      TEXT NOT NULL CHECK (notif_type IN (
                                        'session_invitation',
                                        'session_result',
                                        'report_resolved',
                                        'general'
                                    )),         
    title           TEXT NOT NULL,
    body            TEXT NOT NULL,
    payload         JSONB,                  -- ekstra veri (session_id, list_id, vs.)
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at         TIMESTAMPTZ
);

CREATE INDEX idx_notification_user_read
    ON notification(user_id, is_read);