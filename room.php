<?php

require_once __DIR__ . '/backend/config/database.php';
require_once __DIR__ . '/backend/config/session.php';


/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

if (!isset($_SESSION['user_id'])) {

    header('Location: login.php');
    exit;

}


/*
|--------------------------------------------------------------------------
| Get Room Code
|--------------------------------------------------------------------------
*/

$roomCode = strtoupper(
    trim($_GET['code'] ?? '')
);


if ($roomCode === '') {

    header('Location: dashboard.php');
    exit;

}


/*
|--------------------------------------------------------------------------
| Get Room Information
|--------------------------------------------------------------------------
*/

$stmt = $pdo->prepare(
    "SELECT
        r.id,
        r.room_code,
        r.host_id,

        m.id AS movie_id,
        m.title,
        m.description,
        m.video_url

     FROM rooms r

     LEFT JOIN movies m
        ON r.movie_id = m.id

     WHERE r.room_code = ?"
);


$stmt->execute([
    $roomCode
]);


$room = $stmt->fetch();


if (!$room) {

    die('Room not found.');

}


/*
|--------------------------------------------------------------------------
| Host Information
|--------------------------------------------------------------------------
*/

$hostUserId =
    (int) $room['host_id'];


$currentUserId =
    (int) $_SESSION['user_id'];


/*
|--------------------------------------------------------------------------
| Determine Whether Current User Is Host
|--------------------------------------------------------------------------
*/

$isHost =
    ($currentUserId === $hostUserId);


/*
|--------------------------------------------------------------------------
| Get Room Members
|--------------------------------------------------------------------------
*/

$membersStmt = $pdo->prepare(
    "SELECT
        u.id,
        u.name

     FROM room_members rm

     INNER JOIN users u
        ON rm.user_id = u.id

     WHERE rm.room_id = ?

     ORDER BY rm.joined_at ASC"
);


$membersStmt->execute([
    $room['id']
]);


$members = $membersStmt->fetchAll();

?>

<!DOCTYPE html>

<html lang="en">

<head>

    <meta charset="UTF-8">

    <meta
        name="viewport"
        content="width=device-width, initial-scale=1.0"
    >

    <title>
        <?= htmlspecialchars($room['title']) ?>
        - CineSync
    </title>


    <!--
    |--------------------------------------------------------------------------
    | Room CSS
    |--------------------------------------------------------------------------
    -->

    <link
        rel="stylesheet"
        href="frontend/css/room.css"
    >


    <!--
    |--------------------------------------------------------------------------
    | Socket.IO Client
    |--------------------------------------------------------------------------
    |
    | IMPORTANT:
    | Socket.IO must be loaded BEFORE room.js.
    |
    -->

    <script
        src="http://localhost:3000/socket.io/socket.io.js"
    ></script>

</head>


<body
    class="<?= $isHost ? 'host-mode' : 'member-mode' ?>"
>


<!--
|--------------------------------------------------------------------------
| Navigation Bar
|--------------------------------------------------------------------------
-->

<header class="room-navbar">

    <div class="logo">

        Cine<span>Sync</span>

    </div>


    <div class="room-code">

        Room:

        <strong>
            <?= htmlspecialchars($room['room_code']) ?>
        </strong>

    </div>


    <a href="dashboard.php">
        Leave Room
    </a>

</header>



<!--
|--------------------------------------------------------------------------
| Main Watch Room
|--------------------------------------------------------------------------
-->

<main class="watch-room">


    <!--
    |--------------------------------------------------------------------------
    | Video Section
    |--------------------------------------------------------------------------
    -->

    <section class="video-section">


        <div class="video-container">


            <!--
|--------------------------------------------------------------------------
| Movie Player
|--------------------------------------------------------------------------
|
| HOST
| ----
| Uses the browser's normal native video controls.
| Host can:
|   - Play
|   - Pause
|   - Seek
|   - Reverse
|   - Skip
|   - Change volume
|   - Fullscreen
|
| MEMBER
| ------
| Native controls are NOT displayed.
| Members get our custom controls below.
|
| Members can:
|   - Play
|   - Pause
|   - Fullscreen
|
| Members cannot:
|   - Seek
|   - Reverse
|   - Skip
|   - Drag a progress bar
|
|--------------------------------------------------------------------------
-->

<video
    id="moviePlayer"
    <?= $isHost ? 'controls' : '' ?>
    playsinline
    preload="metadata"
    <?= $isHost ? 'controlsList="nodownload"' : '' ?>
>

    <source
        src="<?= htmlspecialchars($room['video_url']) ?>"
        type="video/mp4"
    >

    Your browser does not support
    video playback.

</video>


<?php if (!$isHost): ?>

    <!--
    |--------------------------------------------------------------------------
    | MEMBER CUSTOM VIDEO CONTROLS
    |--------------------------------------------------------------------------
    |
    | IMPORTANT:
    | There is intentionally NO progress bar here.
    |
    | Only:
    |   1. Play / Pause
    |   2. Fullscreen
    |
    |--------------------------------------------------------------------------
    -->

    <div
    id="memberVideoControls"
    class="member-video-controls"
>

    <button
        id="memberPlayPauseButton"
        class="member-play-pause-button"
        type="button"
        aria-label="Play video"
    >
        ▶
    </button>


    <button
        id="memberFullscreenButton"
        class="member-fullscreen-button"
        type="button"
        aria-label="Fullscreen"
    >
        ⛶
    </button>

</div>

<?php endif; ?>


        </div>


        


        <!--
        |--------------------------------------------------------------------------
        | Movie Information
        |--------------------------------------------------------------------------
        -->

        <div class="movie-info">


            <h1>

                <?= htmlspecialchars($room['title']) ?>

            </h1>


            <p>

                <?= htmlspecialchars(
                    $room['description'] ?? ''
                ) ?>

            </p>


        </div>


        <!--
        |--------------------------------------------------------------------------
        | Theatre Role
        |--------------------------------------------------------------------------
        -->

        <div class="theatre-role">


            <?php if ($isHost): ?>

                <span class="host-badge">

                    🎬 You are the Host

                </span>


            <?php else: ?>

                <span class="member-badge">

                    🎟️ Watching with the Host

                </span>

            <?php endif; ?>


        </div>


    </section>



    <!--
    |--------------------------------------------------------------------------
    | Room Sidebar
    |--------------------------------------------------------------------------
    -->

    <aside class="room-sidebar">


        <!--
        |--------------------------------------------------------------------------
        | Participants
        |--------------------------------------------------------------------------
        -->

        <div class="sidebar-section">


            <h2>

                👥 Watching

            </h2>


            <div id="participants">


                <?php if (!empty($members)): ?>


                    <?php foreach ($members as $member): ?>


                        <div
                            class="participant"
                            data-user-id="<?= (int) $member['id'] ?>"
                        >


                            <?php if (
                                (int) $member['id'] ===
                                $hostUserId
                            ): ?>

                                🎬

                            <?php else: ?>

                                🎟️

                            <?php endif; ?>


                            <?= htmlspecialchars(
                                $member['name']
                            ) ?>


                            <?php if (
                                (int) $member['id'] ===
                                $currentUserId
                            ): ?>

                                <span>
                                    (You)
                                </span>

                            <?php endif; ?>


                        </div>


                    <?php endforeach; ?>


                <?php else: ?>


                    <div class="participant">

                        You

                    </div>


                <?php endif; ?>


            </div>


        </div>



        <!--
        |--------------------------------------------------------------------------
        | Text Chat
        |--------------------------------------------------------------------------
        -->

        <div class="sidebar-section chat-section">


            <h2>

                💬 Chat

            </h2>


            <div
                id="chatMessages"
                class="chat-messages"
            >
            </div>


            <form
                id="chatForm"
                class="chat-form"
            >


                <input
                    type="text"
                    id="chatInput"
                    placeholder="Type a message..."
                    maxlength="500"
                    autocomplete="off"
                >


                <button
                    type="submit"
                >

                    Send

                </button>


            </form>


        </div>



        <!--
        |--------------------------------------------------------------------------
        | Voice Chat
        |--------------------------------------------------------------------------
        -->

        <div class="sidebar-section voice-section">


            <h2>

                🎙️ Voice Chat

            </h2>


            <button
                id="voiceButton"
                class="voice-button"
                type="button"
            >

                🎙️ Join Voice Chat

            </button>


            <div
                id="voiceStatus"
                class="voice-status"
            >

                Voice chat is off

            </div>


        </div>


    </aside>


</main>




<!--
|--------------------------------------------------------------------------
| CineSync Room Configuration
|--------------------------------------------------------------------------
|
| These values are used by room.js.
|
-->

<script>


    /*
     * Room code
     */

    const ROOM_CODE =
        <?= json_encode(
            $room['room_code']
        ) ?>;


    /*
     * Current user ID
     */

    const USER_ID =
        <?= json_encode(
            $currentUserId
        ) ?>;


    /*
     * Current user's name
     */

    const USER_NAME =
        <?= json_encode(
            $_SESSION['user_name'] ?? 'User'
        ) ?>;


    /*
     * Host user ID
     */

    const HOST_USER_ID =
        <?= json_encode(
            $hostUserId
        ) ?>;


    /*
     * Whether current user is host
     */

    const IS_HOST =
        <?= json_encode(
            $isHost
        ) ?>;


    /*
     * Movie ID
     */

    const MOVIE_ID =
        <?= json_encode(
            $room['movie_id']
        ) ?>;


    /*
     * Movie title
     */

    const MOVIE_TITLE =
        <?= json_encode(
            $room['title']
        ) ?>;


    /*
     * Debug information
     */

    console.log(
        "CineSync Room:",
        ROOM_CODE
    );


    console.log(
        "User ID:",
        USER_ID
    );


    console.log(
        "Host ID:",
        HOST_USER_ID
    );


    console.log(
        "Is Host:",
        IS_HOST
    );


    console.log(
        "Movie ID:",
        MOVIE_ID
    );


    console.log(
        "Movie:",
        MOVIE_TITLE
    );


</script>



<!--
|--------------------------------------------------------------------------
| CineSync Room JavaScript
|--------------------------------------------------------------------------
|
| IMPORTANT:
| Socket.IO is loaded above.
| PHP configuration is loaded above.
| room.js comes last.
|
-->

<script
    src="frontend/js/room.js"
></script>


</body>

</html>