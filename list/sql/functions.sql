
-- =====================================================
-- LIST SERVICE - SUPABASE SQL FUNCTIONS
-- =====================================================
-- Bu fonksiyonları Supabase Dashboard > SQL Editor'da çalıştırın
-- =====================================================

-- 1. CREATE LIST - Yeni liste oluşturma
-- =====================================================
DROP FUNCTION IF EXISTS create_list(UUID, TEXT, TEXT, TEXT, BOOLEAN);
CREATE FUNCTION create_list(
    p_owner_id UUID,
    p_title TEXT,
    p_description TEXT DEFAULT NULL,
    p_category TEXT DEFAULT NULL,
    p_is_public BOOLEAN DEFAULT FALSE
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_list activity_list;
BEGIN
    INSERT INTO activity_list (owner_id, title, description, category, is_public)
    VALUES (p_owner_id, p_title, p_description, p_category, p_is_public)
    RETURNING * INTO v_list;
    
    RETURN row_to_json(v_list);
END;
$$;

-- 2. GET LIST - Tek liste getirme (items dahil)
-- =====================================================
DROP FUNCTION IF EXISTS get_list(UUID);
CREATE FUNCTION get_list(p_list_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT json_build_object(
        'id', l.id,
        'owner_id', l.owner_id,
        'title', l.title,
        'description', l.description,
        'category', l.category,
        'is_public', l.is_public,
        'created_at', l.created_at,
        'updated_at', l.updated_at,
        'items', COALESCE(
            (SELECT json_agg(
                json_build_object(
                    'id', i.id,
                    'name', i.name,
                    'image_url', i.image_url,
                    'metadata', i.metadata,
                    'created_at', i.created_at
                )
            )
            FROM activity_item i
            WHERE i.list_id = l.id
            ), '[]'::json
        )
    ) INTO v_result
    FROM activity_list l
    WHERE l.id = p_list_id;
    
    RETURN v_result;
END;
$$;

-- 3. GET USER LISTS - Kullanıcının tüm listeleri
-- =====================================================
DROP FUNCTION IF EXISTS get_user_lists(UUID);
CREATE FUNCTION get_user_lists(p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT COALESCE(
        json_agg(
            json_build_object(
                'id', l.id,
                'owner_id', l.owner_id,
                'title', l.title,
                'description', l.description,
                'category', l.category,
                'is_public', l.is_public,
                'created_at', l.created_at,
                'updated_at', l.updated_at,
                'item_count', (SELECT COUNT(*) FROM activity_item WHERE list_id = l.id)
            )
        ),
        '[]'::json
    ) INTO v_result
    FROM activity_list l
    WHERE l.owner_id = p_user_id
    ORDER BY l.created_at DESC;
    
    RETURN v_result;
END;
$$;

-- 4. GET PUBLIC LISTS - Public listeleri getirme (pagination)
-- =====================================================
DROP FUNCTION IF EXISTS get_public_lists(INTEGER, INTEGER, TEXT);
CREATE FUNCTION get_public_lists(
    p_limit INTEGER DEFAULT 20,
    p_offset INTEGER DEFAULT 0,
    p_category TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT COALESCE(
        json_agg(
            json_build_object(
                'id', l.id,
                'owner_id', l.owner_id,
                'title', l.title,
                'description', l.description,
                'category', l.category,
                'is_public', l.is_public,
                'created_at', l.created_at,
                'updated_at', l.updated_at,
                'item_count', (SELECT COUNT(*) FROM activity_item WHERE list_id = l.id)
            )
        ),
        '[]'::json
    ) INTO v_result
    FROM activity_list l
    WHERE l.is_public = TRUE
      AND (p_category IS NULL OR l.category = p_category)
    ORDER BY l.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
    
    RETURN v_result;
END;
$$;

-- 5. UPDATE LIST - Liste güncelleme
-- =====================================================
DROP FUNCTION IF EXISTS update_list(UUID, TEXT, TEXT, TEXT, BOOLEAN);
CREATE FUNCTION update_list(
    p_list_id UUID,
    p_title TEXT DEFAULT NULL,
    p_description TEXT DEFAULT NULL,
    p_category TEXT DEFAULT NULL,
    p_is_public BOOLEAN DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_list activity_list;
BEGIN
    UPDATE activity_list
    SET 
        title = COALESCE(p_title, title),
        description = COALESCE(p_description, description),
        category = COALESCE(p_category, category),
        is_public = COALESCE(p_is_public, is_public),
        updated_at = NOW()
    WHERE id = p_list_id
    RETURNING * INTO v_list;
    
    RETURN row_to_json(v_list);
END;
$$;

-- 6. DELETE LIST - Liste silme
-- =====================================================
DROP FUNCTION IF EXISTS delete_list(UUID);
CREATE FUNCTION delete_list(p_list_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM activity_list WHERE id = p_list_id;
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    RETURN json_build_object('success', v_deleted_count > 0, 'deleted_count', v_deleted_count);
END;
$$;

-- 7. ADD ITEM TO LIST - Listeye item ekleme
-- =====================================================
DROP FUNCTION IF EXISTS add_item_to_list(UUID, TEXT, TEXT, TEXT);
CREATE FUNCTION add_item_to_list(
    p_list_id UUID,
    p_name TEXT,
    p_image_url TEXT DEFAULT NULL,
    p_metadata TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_item activity_item;
BEGIN
    INSERT INTO activity_item (list_id, name, image_url, metadata)
    VALUES (p_list_id, p_name, p_image_url, p_metadata)
    RETURNING * INTO v_item;
    
    RETURN row_to_json(v_item);
END;
$$;

-- 8. GET LIST ITEMS - Listenin itemlerini getirme
-- =====================================================
DROP FUNCTION IF EXISTS get_list_items(UUID);
CREATE FUNCTION get_list_items(p_list_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT COALESCE(
        json_agg(
            json_build_object(
                'id', i.id,
                'list_id', i.list_id,
                'name', i.name,
                'image_url', i.image_url,
                'metadata', i.metadata,
                'created_at', i.created_at,
                'updated_at', i.updated_at
            )
        ),
        '[]'::json
    ) INTO v_result
    FROM activity_item i
    WHERE i.list_id = p_list_id
    ORDER BY i.created_at ASC;
    
    RETURN v_result;
END;
$$;

-- 9. UPDATE ITEM - Item güncelleme
-- =====================================================
DROP FUNCTION IF EXISTS update_item(UUID, TEXT, TEXT, TEXT);
CREATE FUNCTION update_item(
    p_item_id UUID,
    p_name TEXT DEFAULT NULL,
    p_image_url TEXT DEFAULT NULL,
    p_metadata TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_item activity_item;
BEGIN
    UPDATE activity_item
    SET 
        name = COALESCE(p_name, name),
        image_url = COALESCE(p_image_url, image_url),
        metadata = COALESCE(p_metadata, metadata),
        updated_at = NOW()
    WHERE id = p_item_id
    RETURNING * INTO v_item;
    
    RETURN row_to_json(v_item);
END;
$$;

-- 10. DELETE ITEM - Item silme
-- =====================================================
DROP FUNCTION IF EXISTS delete_item(UUID);
CREATE FUNCTION delete_item(p_item_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM activity_item WHERE id = p_item_id;
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    RETURN json_build_object('success', v_deleted_count > 0, 'deleted_count', v_deleted_count);
END;
$$;

-- 11. TOGGLE FAVORITE - Favori ekle/kaldır
-- =====================================================
DROP FUNCTION IF EXISTS toggle_favorite(UUID, UUID);
CREATE FUNCTION toggle_favorite(
    p_user_id UUID,
    p_list_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_exists BOOLEAN;
BEGIN
    -- Check if favorite exists
    SELECT EXISTS(
        SELECT 1 FROM favorite_list 
        WHERE user_id = p_user_id AND list_id = p_list_id
    ) INTO v_exists;
    
    IF v_exists THEN
        -- Remove favorite
        DELETE FROM favorite_list 
        WHERE user_id = p_user_id AND list_id = p_list_id;
        RETURN json_build_object('is_favorited', FALSE, 'action', 'removed');
    ELSE
        -- Add favorite
        INSERT INTO favorite_list (user_id, list_id)
        VALUES (p_user_id, p_list_id);
        RETURN json_build_object('is_favorited', TRUE, 'action', 'added');
    END IF;
END;
$$;

-- 12. GET FAVORITE LISTS - Kullanıcının favori listeleri
-- =====================================================
DROP FUNCTION IF EXISTS get_favorite_lists(UUID);
CREATE FUNCTION get_favorite_lists(p_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_result JSON;
BEGIN
    SELECT COALESCE(
        json_agg(
            json_build_object(
                'id', l.id,
                'owner_id', l.owner_id,
                'title', l.title,
                'description', l.description,
                'category', l.category,
                'is_public', l.is_public,
                'created_at', l.created_at,
                'updated_at', l.updated_at,
                'favorited_at', f.created_at,
                'item_count', (SELECT COUNT(*) FROM activity_item WHERE list_id = l.id)
            )
        ),
        '[]'::json
    ) INTO v_result
    FROM favorite_list f
    JOIN activity_list l ON l.id = f.list_id
    WHERE f.user_id = p_user_id
    ORDER BY f.created_at DESC;
    
    RETURN v_result;
END;
$$;
