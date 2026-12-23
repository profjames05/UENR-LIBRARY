-- First create/select your database, then import this file into it.
-- Everyone who can log in
CREATE TABLE users(id INT AUTO_INCREMENT PRIMARY KEY, full_name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE, password VARCHAR(255) NOT NULL, role ENUM('student','librarian','admin') NOT NULL DEFAULT 'student');
-- Extra details for students
CREATE TABLE students(user_id INT PRIMARY KEY, student_id VARCHAR(30) NOT NULL UNIQUE, programme VARCHAR(100) NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE categories(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(80) NOT NULL UNIQUE);
CREATE TABLE books(id INT AUTO_INCREMENT PRIMARY KEY, book_code VARCHAR(30) NOT NULL UNIQUE, title VARCHAR(200) NOT NULL, author VARCHAR(150) NOT NULL, category_id INT NULL, available INT UNSIGNED NOT NULL DEFAULT 1, FOREIGN KEY(category_id) REFERENCES categories(id));
-- One row for each borrowing request
CREATE TABLE borrowing_records(id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, book_id INT NOT NULL, status ENUM('pending','borrowed','returned') NOT NULL DEFAULT 'pending', due_date DATE NULL, returned_date DATE NULL, FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(book_id) REFERENCES books(id));
CREATE TABLE reservations(id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, book_id INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(book_id) REFERENCES books(id));
CREATE TABLE notifications(id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, message VARCHAR(255) NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id));

CREATE TABLE login_attempts(id INT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(150) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(email, created_at));
