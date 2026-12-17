# Client-style Loom walkthrough (under 5 minutes)

Use the live deployment and a clean browser. This is an outline, not a script to recite. Be ready to explain the code and decisions in your own words.

| Time | Show | Explain |
| --- | --- | --- |
| 0:00–0:20 | Open Studio Launch | Switchyard organizes a project into lists and cards; individual reviewers start in an isolated workspace. |
| 0:20–1:30 | Create “Finalize launch brief,” set priority, and drag it from To do to In progress | Refresh and point out that the card stayed. Open the editor and show the keyboard/touch alternative for moving to a list. |
| 1:30–2:20 | Open a Viewer practice board or use a Viewer invite in a second browser | A viewer sees the work but can’t edit it. Explain that the API also rejects viewer writes, not just the interface hiding buttons. |
| 2:20–3:30 | Show the API/storage flow in code or a simple drawing | Describe the shared handler, SQLite/D1, the single atomic document update, and the revision check. |
| 3:30–4:05 | Return to the live app | One concrete improvement: support authenticated accounts with cross-device access and membership revocation. |

## Before submitting
- Check the public repository, live app, and Loom link in an incognito window.
- Read the README and test the steps exactly as a reviewer would.
- The Loom must be five minutes or less; explain what you built and what you would improve, as on a client call.
- Submit the three URLs through Atomic Computing’s original form with the same email address. The December 14 email asks for submission within seven days; the exact cutoff time is not stated.
