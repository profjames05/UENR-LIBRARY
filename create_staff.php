<?php
// Run in the terminal only: php backend/create_staff.php email password admin
if (PHP_SAPI !== 'cli' || $argc < 4 || strlen($argv[2]) < 8 || !in_array($argv[3], ['admin', 'librarian']))
    exit("Usage: php backend/create_staff.php email password(8+) admin|librarian\n");
require 'db.php';
query('INSERT INTO users(full_name,email,password,role) VALUES(?,?,?,?)', [ucfirst($argv[3]), $argv[1], password_hash($argv[2], PASSWORD_DEFAULT), $argv[3]]);
echo "Account created\n";
