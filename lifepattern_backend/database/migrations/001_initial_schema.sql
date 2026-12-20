
USE lifepattern_db;

-- =====================================================
-- 1. USERS
-- Menyimpan data akun pengguna
-- =====================================================

CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Jakarta',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;


-- =====================================================
-- 2. CATEGORIES
-- Menyimpan kategori aktivitas milik pengguna
-- =====================================================

CREATE TABLE categories (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(7) NOT NULL DEFAULT '#7A8494',
    deleted_at DATETIME NULL,

    active_name VARCHAR(100)
        GENERATED ALWAYS AS (
            IF(deleted_at IS NULL, name, NULL)
        ) STORED,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY unique_active_category (user_id, active_name),
    UNIQUE KEY unique_category_user (id, user_id),

    CONSTRAINT fk_categories_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;


-- =====================================================
-- 3. ACTIVITIES
-- Menyimpan aktivitas manual dan timer
-- =====================================================

CREATE TABLE activities (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,

    activity_name VARCHAR(150) NOT NULL,

    start_time DATETIME NOT NULL,
    end_time DATETIME NULL,

    source ENUM('manual', 'timer') NOT NULL,
    status ENUM('running', 'completed', 'cancelled')
        NOT NULL DEFAULT 'completed',

    notes TEXT NULL,

    active_timer_user_id BIGINT UNSIGNED
        GENERATED ALWAYS AS (
            IF(
                source = 'timer' AND status = 'running',
                user_id,
                NULL
            )
        ) STORED,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY unique_active_timer (active_timer_user_id),

    INDEX idx_activities_user_start (user_id, start_time),
    INDEX idx_activities_category (category_id),
    INDEX idx_activities_status (status),

    CONSTRAINT fk_activities_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_activities_category_user
        FOREIGN KEY (category_id, user_id)
        REFERENCES categories(id, user_id),

    CONSTRAINT chk_activity_time
        CHECK (end_time IS NULL OR end_time > start_time),

    CONSTRAINT chk_activity_status
        CHECK (
            (
                source = 'manual'
                AND status = 'completed'
                AND end_time IS NOT NULL
            )
            OR
            (
                source = 'timer'
                AND status = 'running'
                AND end_time IS NULL
            )
            OR
            (
                source = 'timer'
                AND status = 'completed'
                AND end_time IS NOT NULL
            )
            OR
            (
                source = 'timer'
                AND status = 'cancelled'
                AND end_time IS NULL
            )
        )
) ENGINE=InnoDB;


-- =====================================================
-- 4. ACTIVITY GOALS
-- Menyimpan target aktivitas pengguna
-- =====================================================

CREATE TABLE activity_goals (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,

    target_minutes INT UNSIGNED NOT NULL,

    target_type ENUM('minimum', 'maximum') NOT NULL,
    period ENUM('daily', 'weekly', 'monthly') NOT NULL,

    start_date DATE NOT NULL,
    end_date DATE NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    active_user_id BIGINT UNSIGNED
        GENERATED ALWAYS AS (
            IF(is_active = TRUE, user_id, NULL)
        ) STORED,

    active_category_id BIGINT UNSIGNED
        GENERATED ALWAYS AS (
            IF(is_active = TRUE, category_id, NULL)
        ) STORED,

    active_period VARCHAR(10)
        GENERATED ALWAYS AS (
            IF(is_active = TRUE, period, NULL)
        ) STORED,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY unique_active_goal (
        active_user_id,
        active_category_id,
        active_period
    ),

    CONSTRAINT fk_goals_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_goals_category_user
        FOREIGN KEY (category_id, user_id)
        REFERENCES categories(id, user_id),

    CONSTRAINT chk_goal_target
        CHECK (target_minutes > 0),

    CONSTRAINT chk_goal_dates
        CHECK (end_date IS NULL OR end_date >= start_date)
) ENGINE=InnoDB;


-- =====================================================
-- 5. REMINDERS
-- Menyimpan pengingat harian pengguna
-- =====================================================

CREATE TABLE reminders (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,

    title VARCHAR(150) NOT NULL,
    reminder_time TIME NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_reminders_user (user_id),

    CONSTRAINT fk_reminders_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;


-- =====================================================
-- 6. REFRESH TOKENS
-- Menyimpan hash refresh token pengguna
-- =====================================================

CREATE TABLE refresh_tokens (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,

    token_hash VARCHAR(255) NOT NULL UNIQUE,

    expires_at DATETIME NOT NULL,
    revoked_at DATETIME NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_refresh_tokens_user (user_id),

    CONSTRAINT fk_refresh_tokens_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;
