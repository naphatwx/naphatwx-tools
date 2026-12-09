CREATE TABLE app.project (
    id          bigserial PRIMARY KEY,
    owner_id    bigint      NOT NULL REFERENCES app.user (id) ON DELETE CASCADE,
    name        varchar(64) NOT NULL,
    legacy_code text,
    created_at  timestamptz NOT NULL DEFAULT now()
);
