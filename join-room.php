<?php

require_once __DIR__ . '/backend/config/session.php';

if (!isset($_SESSION['user_id'])) {
    header('Location: login.php');
    exit;
}

$error = $_GET['error'] ?? '';

?>

<!DOCTYPE html>

<html lang="en">

<head>

    <meta charset="UTF-8">

    <meta
        name="viewport"
        content="width=device-width, initial-scale=1.0"
    >

    <title>Join Watch Party - CineSync</title>

    <link
        rel="stylesheet"
        href="frontend/css/auth.css"
    >

</head>

<body>

<div class="auth-container">

    <div class="auth-card">

        <a href="index.php" class="auth-logo">
            Cine<span>Sync</span>
        </a>

        <h1>
            Join Watch Party
        </h1>

        <p class="auth-subtitle">
            Enter the room code shared by your friend.
        </p>


        <?php if ($error): ?>

            <div class="error-message">
                <?= htmlspecialchars($error) ?>
            </div>

        <?php endif; ?>


        <form
            action="backend/rooms/join.php"
            method="POST"
        >

            <div class="form-group">

                <label for="room_code">
                    Room Code
                </label>

                <input
                    type="text"
                    id="room_code"
                    name="room_code"
                    placeholder="Example: A1B2C3D4"
                    maxlength="8"
                    required
                    style="text-transform: uppercase;"
                >

            </div>


            <button
                type="submit"
                class="auth-button"
            >
                Join Room
            </button>

        </form>


        <p class="auth-footer">

            <a href="dashboard.php">
                ← Back to Dashboard
            </a>

        </p>

    </div>

</div>

</body>

</html>