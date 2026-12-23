<?php
// Borrowing: student requests -> librarian approves -> librarian records return
require 'db.php';
requireRole('student', 'librarian', 'admin');
$isStaff = $_SESSION['role'] !== 'student';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $sql = 'SELECT r.id, u.full_name, b.title, r.status, r.due_date FROM borrowing_records r
            JOIN users u ON u.id = r.user_id JOIN books b ON b.id = r.book_id';
    // Students only see their own records
    $rows = $isStaff ? query("$sql ORDER BY r.id DESC") : query("$sql WHERE r.user_id = ? ORDER BY r.id DESC", [$_SESSION['user_id']]);
    reply($rows->fetchAll());
}

$action = $_GET['action'] ?? '';
$id = (int)(input()['id'] ?? 0);

if ($action === 'request') {
    requireRole('student');
    $open = query("SELECT id FROM borrowing_records WHERE user_id=? AND book_id=? AND status<>'returned'", [$_SESSION['user_id'], $id])->fetch();
    $book = query('SELECT id FROM books WHERE id=? AND available>0', [$id])->fetch();
    if ($open || !$book) reply(['error' => 'Not available, or you already requested it'], 409);
    query('INSERT INTO borrowing_records(user_id,book_id) VALUES(?,?)', [$_SESSION['user_id'], $id]);
    reply(['ok' => true]);
}

requireRole('librarian', 'admin');
$db->beginTransaction();
$record = query('SELECT * FROM borrowing_records WHERE id=? FOR UPDATE', [$id])->fetch(); // lock the row
if ($action === 'approve' && ($record['status'] ?? '') === 'pending'
    && query('UPDATE books SET available=available-1 WHERE id=? AND available>0', [$record['book_id']])->rowCount()) {
    // 14 days is a demo value, not UENR policy
    query("UPDATE borrowing_records SET status='borrowed', due_date=DATE_ADD(CURDATE(), INTERVAL 14 DAY) WHERE id=?", [$id]);
} elseif ($action === 'return' && ($record['status'] ?? '') === 'borrowed') {
    query("UPDATE borrowing_records SET status='returned', returned_date=CURDATE() WHERE id=?", [$id]);
    query('UPDATE books SET available=available+1 WHERE id=?', [$record['book_id']]);
} else {
    $db->rollBack();
    reply(['error' => 'That action is not possible for this record'], 409);
}
$db->commit();
reply(['ok' => true]);
