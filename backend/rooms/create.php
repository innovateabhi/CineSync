<?php

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/session.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: ../../dashboard.php');
    exit;
}

if (!isset($_SESSION['user_id'])) {
    header('Location: ../../login.php');
    exit;
}

$hostId = $_SESSION['user_id'];
$movieId = intval($_POST['movie_id'] ?? 0);

if ($movieId <= 0) {
    header('Location: ../../dashboard.php?error=Please select a movie');
    exit;
}

try {

    // Verify movie exists
    $movieStmt = $pdo->prepare(
        "SELECT id FROM movies WHERE id = ?"
    );

    $movieStmt->execute([$movieId]);

    if (!$movieStmt->fetch()) {
        header(
            'Location: ../../dashboard.php?error=Movie not found'
        );
        exit;
    }

    // Generate unique room code
    do {

        $roomCode = strtoupper(
            substr(bin2hex(random_bytes(5)), 0, 8)
        );

        $check = $pdo->prepare(
            "SELECT id FROM rooms WHERE room_code = ?"
        );

        $check->execute([$roomCode]);

    } while ($check->fetch());

    // Create room
    $stmt = $pdo->prepare(
        "INSERT INTO rooms
        (room_code, host_id, movie_id, is_private)
        VALUES (?, ?, ?, ?)"
    );

    $stmt->execute([
        $roomCode,
        $hostId,
        $movieId,
        1
    ]);

    $roomId = $pdo->lastInsertId();

    // Add host as room member
    $memberStmt = $pdo->prepare(
        "INSERT INTO room_members
        (room_id, user_id)
        VALUES (?, ?)"
    );

    $memberStmt->execute([
        $roomId,
        $hostId
    ]);

    header(
        'Location: ../../room.php?code=' .
        urlencode($roomCode)
    );

    exit;

} catch (PDOException $e) {

    header(
        'Location: ../../dashboard.php?error=Unable to create room'
    );

    exit;
}