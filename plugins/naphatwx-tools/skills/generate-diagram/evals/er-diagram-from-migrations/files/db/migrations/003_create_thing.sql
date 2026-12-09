CREATE TABLE app.thing (
    id         bigserial PRIMARY KEY,
    project_id bigint      NOT NULL REFERENCES app.project (id) ON DELETE CASCADE,
    status     text        NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app.thing_tag (
    thing_id bigint NOT NULL REFERENCES app.thing (id) ON DELETE CASCADE,
    tag      text   NOT NULL,
    PRIMARY KEY (thing_id, tag)
);
