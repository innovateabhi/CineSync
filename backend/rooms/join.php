<?php

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/session.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: ../../join-room.php');
    exit;
}

if (!isset($_SESSION['user_id'])) {
    header('Location: ../../login.php');
    exit;
}

$userId = $_SESSION['user_id'];

$roomCode = strtoupper(
    trim($_POST['room_code'] ?? '')
);

if ($roomCode === '') {

    header(
        'Location: ../../join-room.php?error=Please enter a room code'
    );

    exit;
}

try {

    /*
     * Find the room.
     */
    $stmt = $pdo->prepare(
        "SELECT id, room_code
         FROM rooms
         WHERE room_code = ?"
    );

    $stmt->execute([$roomCode]);

    $room = $stmt->fetch();

    if (!$room) {

        header(
            'Location: ../../join-room.php?error=Room not found'
        );

        exit;
    }


    /*
     * Check whether user is already inside.
     */
    $check = $pdo->prepare(
        "SELECT id
         FROM room_members
         WHERE room_id = ?
         AND user_id = ?"
    );

    $check->execute([
        $room['id'],
        $userId
    ]);


    /*
     * Add user if they aren't already a member.
     */
    if (!$check->fetch()) {

        $memberStmt = $pdo->prepare(
            "INSERT INTO room_members
             (room_id, user_id)
             VALUES (?, ?)"
        );

        $memberStmt->execute([
            $room['id'],
            $userId
        ]);
    }


    /*
     * Send user into the room.
     */
    header(
        'Location: ../../room.php?code=' .
        urlencode($room['room_code'])
    );

    exit;

} catch (PDOException $e) {

    header(
        'Location: ../../join-room.php?error=Unable to join room'
    );

    exit;
}