<?php
// Creates the FIRST admin from the browser. Delete this file afterwards.
require 'db.php';
header('Content-Type: text/html; charset=utf-8');
if (strlen($config['setup_key']) < 12 || query("SELECT COUNT(*) FROM users WHERE role='admin'")->fetchColumn() > 0)
    exit('Setup is disabled. Set a setup_key of 12+ characters in config.php (only works while no admin exists).');
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($config['setup_key'], $_POST['key'] ?? '') || !filter_var($_POST['email'] ?? '', FILTER_VALIDATE_EMAIL)
        || strlen($_POST['password'] ?? '') < 8) exit('Wrong key, email or password too short.');
    query("INSERT INTO users(full_name,email,password,role) VALUES('Administrator',?,?,'admin')",
        [strtolower($_POST['email']), password_hash(trim($_POST['password']), PASSWORD_DEFAULT)]);
    exit('Admin created. Now delete backend/setup.php.');
}
?>
<form method="post">
  <p><input name="key" type="password" placeholder="Setup key" required></p>
  <p><input name="email" type="email" placeholder="Admin email" required></p>
  <p><input name="password" type="password" placeholder="Password (8+)" minlength="8" required></p>
  <button>Create admin</button>
</form>
