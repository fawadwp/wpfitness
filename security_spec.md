# Security Specification

## Data Invariants
1. A single user can only read and write their own User document.
2. A single user can only read and write their own DailyLog documents inside their own user subcollection.
3. Users cannot modify documents of other users.

## "Dirty Dozen" Payloads
1. Create user with someone else's ID.
2. Update someone else's user profile.
3. Send a massive string for a field.
...

## Test Runner
The tests will ensure that an authenticated user can perform CRUD operations on their own data, and cannot perform CRUD operations on another user's data.
