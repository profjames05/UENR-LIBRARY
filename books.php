<?php
// Search (anyone), add and delete (librarian or admin)
require 'db.php';
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $search = '%' . ($_GET['search'] ?? '') . '%';
    reply(query('SELECT id, book_code, title, author, available FROM books WHERE title LIKE ? OR author LIKE ? OR book_code LIKE ? ORDER BY title',
        [$search, $search, $search])->fetchAll());
}
requireRole('librarian', 'admin');
$data = input();
try {
    if (($_GET['action'] ?? '') === 'delete') query('DELETE FROM books WHERE id = ?', [$data['id'] ?? 0]);
    else {
        if (empty($data['book_code']) || empty($data['title']) || empty($data['author'])) reply(['error' => 'Fill every field'], 400);
        query('INSERT INTO books(book_code,title,author,available) VALUES(?,?,?,?)',
            [$data['book_code'], $data['title'], $data['author'], max(0, (int)($data['available'] ?? 1))]);
    }
} catch (PDOException $error) {
    reply(['error' => 'Not saved. The code may be in use, or the book has borrowing records.'], 409);
}
reply(['ok' => true]);
