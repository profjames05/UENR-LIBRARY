<?php
// Registration, login and logout. Called as auth.php?action=...
require 'db.php';
$action = $_GET['action'] ?? '';
$data = input();

if ($action === 'register') {
    if (empty($data['full_name']) || empty($data['student_id']) || empty($data['programme'])
        || !filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL) || strlen($data['password'] ?? '') < 8)
        reply(['error' => 'Fill every field. Password needs 8 or more characters.'], 400);
    try {
        $db->beginTransaction(); // save both rows or neither
        query('INSERT INTO users(full_name,email,password) VALUES(?,?,?)',
            [$data['full_name'], $data['email'], password_hash($data['password'], PASSWORD_DEFAULT)]);
        query('INSERT INTO students VALUES(?,?,?)', [$db->lastInsertId(), $data['student_id'], $data['programme']]);
        $db->commit();
    } catch (PDOException $error) {
        $db->rollBack();
        reply(['error' => 'That email or student ID is already registered'], 409);
    }
    reply(['ok' => true]);
}

if ($action === 'login') {
    $accountType = $data['account_type'] ?? '';
    $email = strtolower($data['email'] ?? '');
    // Block guessing: 5 wrong passwords for an email means wait 15 minutes
    $fails = query('SELECT COUNT(*) FROM login_attempts WHERE email=? AND created_at > NOW() - INTERVAL 15 MINUTE', [$email])->fetchColumn();
    if ($fails >= 5) reply(['error' => 'Too many attempts. Try again in 15 minutes.'], 429);
    $user = query('SELECT * FROM users WHERE email = ?', [$email])->fetch();
    if (!$user || !password_verify($data['password'] ?? '', $user['password'])) {
        query('INSERT INTO login_attempts(email) VALUES(?)', [$email]);
        reply(['error' => 'Wrong email or password'], 401);
    }
    query('DELETE FROM login_attempts WHERE email=?', [$email]);
    if ($accountType && $accountType !== $user['role']) reply(['error' => 'This account is not available for the selected login type'], 403);
    session_regenerate_id(true);
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['role'] = $user['role'];
    $_SESSION['email'] = strtolower($user['email']);
    reply(['role' => $user['role']]);
}

if ($action === 'session') {
    requireRole('student', 'librarian', 'admin');
    reply(['role' => $_SESSION['role'], 'email' => $_SESSION['email'] ?? '']);
}

if ($action === 'create_admin') {
    requireRole('admin');
    if (empty($data['full_name']) || !filter_var($data['email'] ?? '', FILTER_VALIDATE_EMAIL))
        reply(['error' => 'Enter the new administrator name and a valid email'], 400);
    if (strlen($data['password'] ?? '') < 8) reply(['error' => 'Password needs 8 or more characters'], 400);
    try {
        query('INSERT INTO users(full_name,email,password,role) VALUES(?,?,?,?)',
            [$data['full_name'], $data['email'], password_hash($data['password'], PASSWORD_DEFAULT), 'admin']);
    } catch (PDOException $error) {
        reply(['error' => 'That email is already registered'], 409);
    }
    reply(['ok' => true]);
}

if ($action === 'logout') { $_SESSION = []; session_destroy(); reply(['ok' => true]); }
reply(['error' => 'Unknown action'], 404);
