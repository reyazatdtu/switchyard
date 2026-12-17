# Tests

## API and database

Run **npm test**. Temporary databases are created per suite and removed automatically. The tests cover persistent moves across server restart, same-list ordering, CRUD, permissions for all three roles, invitation handling, stale updates, validation, cross-origin protection, and role-sandbox isolation.

## Chromium interaction test

1. Install the Python Playwright package and its Chromium engine:
   
       python -m pip install playwright
       python -m playwright install chromium

2. Start the app with **npm start** in a separate terminal.
3. Run **python test/browser.py**. For a different base URL, set TEST_URL. Set CHROMIUM to a browser binary only if overriding Playwright’s bundled Chromium. SCREENSHOTS overrides the screenshot directory.

The browser test creates a card, drags it across lists, refreshes, moves via the editor, searches and filters, checks the table and activity views, then accepts a Viewer invite on a phone-sized browser. Runs use fresh browser sessions and synthetic workspaces.
