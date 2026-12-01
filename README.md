# Campusly — College Event Management

A responsive campus event portal built from the supplied College Event Management dataset.

## Features

- Browse 80 event records across seven event types.
- Search by event name, type, venue, department, and organizer.
- Filter and sort events; open a detail view with date, venue, capacity, and organizer.
- Try the registration flow with field validation, duplicate-email and capacity checks.
- Responsive layout, keyboard interaction, reduced-motion support, and animated transitions.

## Run locally

The page loads its event data from `events.json`, so serve this folder over HTTP instead of opening `index.html` directly. For example:

```sh
python -m http.server 8000
```

Then open http://localhost:8000.

## Dataset and demo registration

The supplied dataset contains 1,961 registration rows for 80 events. Its dates are from 2025, so these are historical project records. The form saves demo registrations only in the current browser's local storage; connect an authorized backend to accept real registrations.
