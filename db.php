<?php
// Shared by every API file: database, session and helper functions.
ini_set('display_errors', '0'); // never show PHP errors to visitors
session_set_cookie_params(['httponly' => true, 'samesite' => 'Strict', 'secure' => !empty($_SERVER['HTTPS'])]);
session_start();
header('Content-Type: application/json');

// Database details live in config.php. Without it, XAMPP defaults are used.
$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php'
    : ['host' => '127.0.0.1', 'name' => 'uenr_library', 'user' => 'root', 'password' => '', 'setup_key' => ''];
try {
    $db = new PDO("mysql:host={$config['host']};dbname={$config['name']};charset=utf8mb4", $config['user'], $config['password'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
} catch (PDOException $error) {
    reply(['error' => 'Cannot connect to the database. Is MySQL running and schema.sql imported?'], 500);
}

function reply($data, $status = 200) { http_response_code($status); echo json_encode($data); exit; }

// Run a prepared statement (protects against SQL injection)
function query($sql, $values = []) { global $db; $statement = $db->prepare($sql); $statement->execute($values); return $statement; }

// Read the JSON sent by JavaScript. Requiring JSON also blocks forms from other websites.
function input() {
    if (($_SERVER['CONTENT_TYPE'] ?? '') !== 'application/json') reply(['error' => 'Invalid request'], 400);
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? array_map(fn($v) => trim((string)$v), $data) : [];
}

// Stop anyone who is not logged in with an allowed role
function requireRole(...$roles) {
    if (!in_array($_SESSION['role'] ?? '', $roles)) reply(['error' => 'Please log in with the correct account'], 403);
}
