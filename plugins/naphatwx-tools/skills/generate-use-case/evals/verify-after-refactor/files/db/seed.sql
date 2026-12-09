-- Roles and their permissions
INSERT INTO role_permissions (role, permission) VALUES ('ADMIN', 'things.read');
INSERT INTO role_permissions (role, permission) VALUES ('ADMIN', 'things.create');
INSERT INTO role_permissions (role, permission) VALUES ('EDITOR', 'things.read');
INSERT INTO role_permissions (role, permission) VALUES ('EDITOR', 'things.create');
INSERT INTO role_permissions (role, permission) VALUES ('VIEWER', 'things.read');

-- Owners
INSERT INTO owners (id, name, archived) VALUES (1204, 'pluto', false);
INSERT INTO owners (id, name, archived) VALUES (1402, 'charon', true);
