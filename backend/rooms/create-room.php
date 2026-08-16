<?php

/*
|--------------------------------------------------------------------------
| CineSync - Create Room
|--------------------------------------------------------------------------
*/

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/session.php';


/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
|
| Only logged-in users can create rooms.
|
*/

if (!isset($_SESSION['user_id'])) {

    header('Location: ../../login.php');
    exit;

}


/*
|--------------------------------------------------------------------------
| Current User
|--------------------------------------------------------------------------
*/

$userId = (int) $_SESSION['user_id'];


/*
|--------------------------------------------------------------------------
| Get Movie ID
|--------------------------------------------------------------------------
|
| We expect the movie ID to be sent as:
|
| POST movie_id
|
*/

$movieId = isset($_POST['movie_id'])
    ? (int) $_POST['movie_id']
    : 0;


/*
|--------------------------------------------------------------------------
| Validate Movie
|--------------------------------------------------------------------------
*/

if ($movieId <= 0) {

    header('Location: ../../dashboard.php?error=invalid_movie');
    exit;

}


/*
|--------------------------------------------------------------------------
| Check Movie Exists
|--------------------------------------------------------------------------
*/

$movieStmt = $pdo->prepare(
    "SELECT
        id,
        title
     FROM movies
     WHERE id = ?"
);

$movieStmt->execute([
    $movieId
]);

$movie = $movieStmt->fetch();


if (!$movie) {

    header('Location: ../../dashboard.php?error=movie_not_found');
    exit;

}


/*
|--------------------------------------------------------------------------
| Generate Unique Room Code
|--------------------------------------------------------------------------
*/

function generateRoomCode($length = 6)
{
    $characters =
        'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    $charactersLength =
        strlen($characters);

    $roomCode = '';

    for ($i = 0; $i < $length; $i++) {

        $roomCode .=
            $characters[
                random_int(
                    0,
                    $charactersLength - 1
                )
            ];

    }

    return $roomCode;
}


/*
|--------------------------------------------------------------------------
| Generate Room Code
|--------------------------------------------------------------------------
*/

do {

    $roomCode =
        generateRoomCode(6);


    $checkStmt = $pdo->prepare(
        "SELECT id
         FROM rooms
         WHERE room_code = ?"
    );


    $checkStmt->execute([
        $roomCode
    ]);


    $existingRoom =
        $checkStmt->fetch();

} while ($existingRoom);


/*
|--------------------------------------------------------------------------
| Create Room
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| The host is NOT taken from the browser.
|
| The host is the currently authenticated user.
|
*/

$hostId = $userId;


/*
|--------------------------------------------------------------------------
| Start Database Transaction
|--------------------------------------------------------------------------
*/

try {

    $pdo->beginTransaction();


    /*
    |--------------------------------------------------------------------------
    | Insert Room
    |--------------------------------------------------------------------------
    */

    $roomStmt = $pdo->prepare(
        "INSERT INTO rooms
        (
            room_code,
            host_id,
            movie_id
        )
        VALUES
        (
            ?,
            ?,
            ?
        )"
    );


    $roomStmt->execute([
        $roomCode,
        $hostId,
        $movieId
    ]);


    /*
    |--------------------------------------------------------------------------
    | Get Newly Created Room ID
    |--------------------------------------------------------------------------
    */

    $roomId =
        $pdo->lastInsertId();


    /*
    |--------------------------------------------------------------------------
    | Add Host to Room Members
    |--------------------------------------------------------------------------
    |
    | The host is also a member of the room.
    |
    */

    $memberStmt = $pdo->prepare(
        "INSERT INTO room_members
        (
            room_id,
            user_id
        )
        VALUES
        (
            ?,
            ?
        )"
    );


    $memberStmt->execute([
        $roomId,
        $hostId
    ]);


    /*
    |--------------------------------------------------------------------------
    | Commit Transaction
    |--------------------------------------------------------------------------
    */

    $pdo->commit();


    /*
    |--------------------------------------------------------------------------
    | Redirect Host to Room
    |--------------------------------------------------------------------------
    */

    header(
        'Location: ../../room.php?code=' .
        urlencode($roomCode)
    );

    exit;


} catch (PDOException $e) {


    /*
    |--------------------------------------------------------------------------
    | Rollback
    |--------------------------------------------------------------------------
    */

    if ($pdo->inTransaction()) {

        $pdo->rollBack();

    }


    /*
    |--------------------------------------------------------------------------
    | Development Error
    |--------------------------------------------------------------------------
    |
    | We can make this nicer later.
    |
    */

    die(
        'Unable to create room: ' .
        htmlspecialchars(
            $e->getMessage()
        )
    );

}