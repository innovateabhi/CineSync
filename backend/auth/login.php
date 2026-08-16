<?php

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/session.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: ../../login.php');
    exit;
}

$email = trim($_POST['email'] ?? '');
$password = $_POST['password'] ?? '';

if ($email === '' || $password === '') {

    header(
        'Location: ../../login.php?error=Please enter your email and password'
    );

    exit;
}

try {

    $stmt = $pdo->prepare(
        "SELECT id, name, email, password
         FROM users
         WHERE email = ?"
    );

    $stmt->execute([$email]);

    $user = $stmt->fetch();

    /*
     * Check whether the user exists and
     * whether the password matches the hash.
     */
    if (
        !$user ||
        !password_verify($password, $user['password'])
    ) {

        header(
            'Location: ../../login.php?error=Invalid email or password'
        );

        exit;
    }

    /*
     * Prevent session fixation.
     */
    session_regenerate_id(true);

    /*
     * Store logged-in user information.
     */
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_name'] = $user['name'];
    $_SESSION['user_email'] = $user['email'];

    /*
     * Login successful.
     * Send directly to dashboard.
     */
    header('Location: ../../dashboard.php');

    exit;

} catch (PDOException $e) {

    header(
        'Location: ../../login.php?error=Something went wrong. Please try again.'
    );

    exit;
}