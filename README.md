# MITVPU | College Event Management

A responsive, data-driven campus event portal built from `College_Event_Management_Cleaned_Phase1.csv`.

## Run locally

Keep `index.html`, `styles.css`, `app.js`, and `events.json` together. Since the page loads its dataset with `fetch`, open the folder through a local web server rather than opening the HTML file directly.

From this folder, run:

```powershell
py -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).

## What it does

- Displays summary metrics calculated from the included event records, with an explanation of the satisfaction-rating average and a private per-event ratings viewer.
- Explains all seven event categories and lets users filter the calendar by category.
- Uses a distinct, locally stored illustration for each event type: competition, cultural, exhibition, seminar, sports, technical, and workshop.
- Searches by event name, type, venue, department, and organizer.
- Filters by event type and sorts by popularity, date, rating, or name.
- Opens an event detail panel with venue, organizer, department, capacity, and registration information.
- Provides a responsive registration form with required fields, email and student ID validation, duplicate-email and capacity checks.
- Shows locally saved demo sign-ups for each event. You can also load the supplied CSV in the browser to view non-cancelled dataset registrations by event, including student ID, year, registration date, and attendance status. The CSV is read locally in memory and is not uploaded. The supplied dataset does not contain student names or email addresses. The homepage rating is based on 1,117 valid satisfaction scores (1,048 unique student IDs), averaging 3.017 and displayed as 3.0 / 5. Individual rating rows can be viewed by loading the CSV locally; student IDs are not published in the repository.
- Saves demo registrations in browser local storage. These registrations are local to the device and do not submit to a college server.
- Includes reduced-motion support and keyboard-accessible event cards and dialogs.

## Dataset note

The supplied CSV contains 1,961 student registration rows for 80 events. Its event dates are from 2025, so listings are historical project data. The registration form demonstrates the interaction flow; connect it to an authorized backend to accept real registrations.

