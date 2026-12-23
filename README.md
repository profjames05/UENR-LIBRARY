# UENR Secure Library Management System (student project)

## How the parts connect
HTML page -> app.js calls fetch() -> PHP files in this folder -> MySQL (PDO) -> JSON back -> JavaScript draws it.

## Run with XAMPP
1. Copy this folder into `htdocs/uenr-library`. Start Apache and MySQL.
2. In phpMyAdmin, create a database called `uenr_library`, select it, then import `schema.sql`.
3. In the project folder: `php create_staff.php you@example.com YourPassword1 librarian`
4. Open http://localhost/uenr-library/

## Quick local server (Windows)
Double-click `start-server.bat` from the project root. It uses XAMPP's PHP if available, starts the project at `http://127.0.0.1:8000`, waits until it is ready, and opens the catalogue automatically. If `index.html` is opened directly, the page automatically redirects to the PHP server when it is running.

## Put it online
GitHub Pages can show the static pages, but it cannot run PHP or MySQL, so sign-in, registration, and catalogue data will not work there. For the full library, use a PHP 8 + MySQL host.
1. In the host panel create a MySQL database, then import `schema.sql` in phpMyAdmin.
2. Upload this folder's contents to `htdocs` or `public_html`.
3. Copy `config.example.php` to `config.php`; enter the database details and a long random `setup_key`.
4. Turn on HTTPS, open `https://your-site/setup.php`, create the first admin, then delete `setup.php`.

## Test
Register a student, add a book as librarian (use another browser), request it as the student, approve it, then return it.

## Files
- db.php: connection and helpers. auth.php: accounts. books.php: catalogue. loans.php: borrowing.
- app.js: all page behaviour. style.css: design.

## Not built yet
Book details and profile pages, editing books, categories, reservations, notifications, overdue list, forgot password, barcode/QR generation and camera scanning, book images, official logo.
