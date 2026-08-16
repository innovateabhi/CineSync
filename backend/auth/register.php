<?php

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: ../../register.php');
    exit;
}

$name = trim($_POST['name'] ?? '');
$email = trim($_POST['email'] ?? '');
$password = $_POST['password'] ?? '';

if ($name === '' || $email === '' || $password === '') {
    header('Location: ../../register.php?error=Please fill in all fields');
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    header('Location: ../../register.php?error=Invalid email address');
    exit;
}

if (strlen($password) < 8) {
    header('Location: ../../register.php?error=Password must be at least 8 characters');
    exit;
}

try {

    $check = $pdo->prepare(
        "SELECT id FROM users WHERE email = ?"
    );

    $check->execute([$email]);

    if ($check->fetch()) {
        header(
            'Location: ../../register.php?error=Email already registered'
        );
        exit;
    }

    $hashedPassword = password_hash(
        $password,
        PASSWORD_DEFAULT
    );

    $stmt = $pdo->prepare(
        "INSERT INTO users (name, email, password)
         VALUES (?, ?, ?)"
    );

    $stmt->execute([
        $name,
        $email,
        $hashedPassword
    ]);

    /*
     * Registration successful.
     * Send the user directly to login.
     */
    header(
        'Location: ../../login.php?success=Account created successfully! Please login.'
    );

    exit;

} catch (PDOException $e) {

    header(
        'Location: ../../register.php?error=Something went wrong. Please try again.'
    );

    exit;
}