# CampusFix

A Smart Campus Maintenance & Issue Reporting System.

## Features
- Dashboard: total, pending, in-progress and resolved counts.
- Report form: title, category, location, priority, description and reporter.
- All Issues: browse reports, search by title/location and filter by status.
- Manage Issues: simulated admin can update status.
- Details dialog and LocalStorage persistence.

## Technology
HTML5, CSS3, vanilla JavaScript and browser LocalStorage.

## Run
Clone or download this repository, open the folder in VS Code, then open `index.html` with Live Server. You can also open `index.html` directly in Chrome or Edge. Submit a sample issue, manage its status, then refresh to verify saved data.

## AI development prompt
"Build a responsive campus maintenance issue reporting website named CampusFix using only HTML, CSS and vanilla JavaScript. Include a dashboard with report statistics, a validated issue submission form with title/category/location/priority/description/reporter, an all-issues page with keyword search and status filtering, an administrator management page to update status between Pending, In Progress and Resolved, an issue details dialog, and LocalStorage persistence. Use a polished modern dashboard UI, responsive mobile layout, safe text rendering and empty states. No backend or paid API."

## Limitations
This prototype has no authentication, server-side access control or shared database. Data is local to the current browser. A production version could add accounts, a cloud database, photo attachments, notifications and audit history.
