# Coffee Rating (Brew Board)

This is my Task 3 project for the VirtualWorks Full Stack Development internship. It's a small voting page for a list of coffee drinks. Each vote is saved in SQLite, the UI updates from the server response, and the leaderboard sorts by votes.

![Coffee rating screenshot](screenshots/coffee-rating.png)

## Built with

- Python + Flask
- SQLite (`sqlite3`)
- Vanilla HTML, CSS, and JavaScript (`fetch()`)

## Project structure

```text
coffee-rating-app/
  app.py
  schema.sql
  requirements.txt
  static/
    index.html
    style.css
    app.js
    favicon.svg
    icons/
  tests/
    check_votes.py
  screenshots/
    coffee-rating.png
```

## Run it locally

### Windows (PowerShell)

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python app.py
```

### macOS / Linux

```bash
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

Open http://127.0.0.1:5000.

## API

| Method | Route | What it does |
|---|---|---|
| `GET` | `/items` | Returns the coffee list (id, name, votes), sorted by votes desc, name asc |
| `POST` | `/items/<id>/vote` | Adds one vote and returns the updated item |

Unknown item ids return `404` JSON.

## How I tested

With the server running:

```bash
python tests/check_votes.py
```

Then I restarted the server and ran:

```bash
python tests/check_votes.py --after-restart
```

The checker passed (including the 100-concurrent-votes case and restart persistence).

I also checked the UI manually: clicking Vote updates the count from the server response, the list re-sorts, and the leader card gets the "Most loved" badge.

## Notes

- Votes are updated atomically with `UPDATE items SET votes = votes + 1 WHERE id = ?`.
- The database is seeded from `schema.sql` on first run (6 coffee drinks).
- `coffee.db` (and SQLite WAL files) are local runtime files and are ignored by git.
