

<?php

require_once __DIR__ . '/backend/config/database.php';

$movieStmt = $pdo->query(
    "SELECT id, title FROM movies ORDER BY title ASC"
);

$movies = $movieStmt->fetchAll();

require_once __DIR__ . '/backend/config/session.php';

if (!isset($_SESSION['user_id'])) {
    header('Location: login.php');
    exit;
}

$userName = $_SESSION['user_name'];

?>

<!DOCTYPE html>

<html lang="en">

<head>

    <meta charset="UTF-8">

    <meta
        name="viewport"
        content="width=device-width, initial-scale=1.0"
    >

    <title>Dashboard - CineSync</title>

    <link
        rel="stylesheet"
        href="frontend/css/dashboard.css"
    >

</head>

<body>

<header class="dashboard-navbar">

    <div class="logo">
        Cine<span>Sync</span>
    </div>

    <div class="user-area">

        <span>
            Hi, <?= htmlspecialchars($userName) ?>
        </span>

        <a href="logout.php">
            Logout
        </a>

    </div>

</header>


<main class="dashboard">

    <section class="welcome">

        <p class="eyebrow">
            YOUR WATCH PARTY
        </p>

        <h1>
            Ready for movie night?
        </h1>

        <p>
            Create a room and invite your friends,
            or join an existing watch party.
        </p>

    </section>


    <section class="dashboard-actions">

        <div class="action-card">

            <div class="action-icon">
                🎬
            </div>

            <h2>
                Create Watch Party
            </h2>

            <p>
                Start a room, choose a movie
                and invite your friends.
            </p>

            <form
    action="backend/rooms/create.php"
    method="POST"
>

    <select
        name="movie_id"
        required
        class="movie-select"
    >

        <option value="">
            Select a movie
        </option>

        <?php foreach ($movies as $movie): ?>

            <option value="<?= $movie['id'] ?>">
                <?= htmlspecialchars($movie['title']) ?>
            </option>

        <?php endforeach; ?>

    </select>

    <button
        type="submit"
        class="dashboard-button"
    >
        Create Room
    </button>

</form>

        </div>


        <div class="action-card">

            <div class="action-icon">
                🔗
            </div>

            <h2>
                Join Watch Party
            </h2>

            <p>
                Have a room code?
                Join your friends instantly.
            </p>

            <a
    href="join-room.php"
    class="dashboard-button secondary"
>
    Join Room
</a>

        </div>

    </section>

</main>

</body>

</html>