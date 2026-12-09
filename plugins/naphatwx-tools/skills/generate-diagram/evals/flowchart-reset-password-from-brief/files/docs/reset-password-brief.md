# Reset password (my-app)

1. The user opens `/forgot-password` and enters their email.
2. Does the email exist in `auth.user`?
   - No: show the same "Check your inbox" message and stop (do not reveal whether the account exists).
3. Has this email asked for a reset at most 3 times in the last hour (config `RESET_RATE_LIMIT`)?
   - No (over the limit): refuse with `TOO_MANY_REQUESTS` and stop.
4. Create a reset token: `INSERT auth.reset_token`, valid for 30 minutes.
5. Send the reset email: publish `email.reset_requested`.
6. The user opens the link `/reset-password/:token`.
7. Is the token valid (not expired and not used)?
   - No: show `TOKEN_EXPIRED` with a link back to `/forgot-password` (start again).
8. The user enters a new password. Is it at least 12 characters?
   - No: show `PASSWORD_TOO_SHORT` and ask again (back to step 8).
9. Save it: `UPDATE auth.user` set `password_hash`, and mark the token used.
10. Sign the user out everywhere. The call that revokes sessions has no name yet.
11. End: password changed, the user is sent to `/login`.
