# Feature: Create things

Users create things under an owner, from the owner's page in the web app or through the REST API (`POST /api/owners/{ownerId}/things`).

## User Story 1 - Create a thing

A user who may create things adds a new thing to an owner.

### Acceptance Scenarios

1. **Given** a user who may create things, **When** they create a thing with a valid name, **Then** it is created as PENDING and the user sees "Third thing was created."
2. **Given** a user who may create things, **When** they create a thing with an empty name, **Then** it is refused with "Name is required." and nothing is created.
3. **Given** an archived owner, **When** a user tries to create a thing, **Then** it is refused with "Owner is archived." and nothing is created.

## Requirements

- **FR-001**: Only ADMIN and EDITOR may create things. VIEWER may only read them.
- **FR-002**: A new thing starts as PENDING.
