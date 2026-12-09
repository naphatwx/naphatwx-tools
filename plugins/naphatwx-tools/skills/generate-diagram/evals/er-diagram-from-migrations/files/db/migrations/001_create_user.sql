CREATE SCHEMA app;

CREATE TABLE app.user (
    id         bigserial PRIMARY KEY,
    email      text        NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
);
