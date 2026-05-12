# Security Specification for LocalChat

## 1. Data Invariants
- Messages are immutable (once sent, cannot be edited or deleted by clients).
- Messages must be linked to a valid Room.
- `senderId` must be the authenticated user's UID.
- `timestamp` must be `request.time`.
- `text` must be capped at 1000 characters.
- `senderName` must be capped at 30 characters.
- Rooms are permanent (no delete allowed from client).
- Rooms are created once per unique WiFi hash.

## 2. The "Dirty Dozen" Payloads (Expected to fail)
1. **Identity Spoofing**: Create message with `senderId: "fake_user"`.
2. **Message Tampering**: Update `text` of an existing message.
3. **Room Destruction**: Delete a room document.
4. **Message Overload**: `text` string with 100,000 characters.
5. **Name Poisoning**: `senderName` with script tags or 1KB length.
6. **Time Travel**: `timestamp` set to a future date by client.
7. **Orphaned Message**: Create message in a room path that doesn't exist. (Wait, Firestore allows this but rules can check if room doc exists).
8. **Shadow Field**: Adding `isAdmin: true` to a message.
9. **Global Read**: Trying to `list` all messages across all rooms in one query.
10. **Room Hijack**: Updating `wifiHash` of a room.
11. **Anonymous Spam**: Sending messages without `auth`.
12. **ID Poisoning**: Using a 2KB string as a message ID.

## 3. Test Runner
(I'll generate the rules now based on these invariants).
