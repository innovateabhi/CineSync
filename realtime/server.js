const { Server } = require("socket.io");


/*
 * =========================================================
 * SOCKET.IO SERVER
 * =========================================================
 */

const io = new Server(3000, {

    cors: {

        origin: "*",

        methods: [
            "GET",
            "POST"
        ]

    }

});


console.log(
    "CineSync realtime server running on port 3000"
);


/*
 * =========================================================
 * ROOM MOVIE STATE
 * =========================================================
 *
 * Every room gets its own movie state.
 *
 * Example:
 *
 * roomMovieStates = {
 *
 *     ABC123: {
 *
 *         currentTime: 120.5,
 *
 *         isPlaying: true,
 *
 *         updatedAt: 123456789
 *
 *     }
 *
 * }
 *
 * currentTime:
 *     Last authoritative movie position.
 *
 * isPlaying:
 *     Whether the movie is currently playing.
 *
 * updatedAt:
 *     Used to calculate the current position
 *     while the movie is playing.
 *
 * =========================================================
 */

const roomMovieStates = new Map();


/*
 * =========================================================
 * GET / CREATE ROOM MOVIE STATE
 * =========================================================
 */

function getRoomMovieState(roomCode) {

    if (!roomMovieStates.has(roomCode)) {

        roomMovieStates.set(
            roomCode,
            {

                currentTime: 0,

                isPlaying: false,

                updatedAt: Date.now()

            }
        );

    }


    return roomMovieStates.get(roomCode);

}


/*
 * =========================================================
 * GET CURRENT MOVIE POSITION
 * =========================================================
 *
 * If the movie is playing, calculate how far it has
 * progressed since updatedAt.
 *
 * If paused, simply return currentTime.
 *
 * =========================================================
 */

function getCurrentMovieTime(state) {

    if (!state.isPlaying) {

        return state.currentTime;

    }


    const elapsedSeconds =
        (
            Date.now() -
            state.updatedAt
        ) / 1000;


    return Math.max(
        0,
        state.currentTime +
        elapsedSeconds
    );

}


/*
 * =========================================================
 * UPDATE MOVIE STATE
 * =========================================================
 */

function setMovieState(
    state,
    currentTime,
    isPlaying
) {

    state.currentTime =
        Math.max(
            0,
            Number(currentTime) || 0
        );


    state.isPlaying =
        Boolean(isPlaying);


    state.updatedAt =
        Date.now();

}


/*
 * =========================================================
 * GET PUBLIC MOVIE STATE
 * =========================================================
 *
 * This is the state sent to clients.
 *
 * =========================================================
 */

function getPublicMovieState(state) {

    return {

        currentTime:
            getCurrentMovieTime(state),

        isPlaying:
            state.isPlaying

    };

}


/*
 * =========================================================
 * SOCKET CONNECTION
 * =========================================================
 */

io.on(
    "connection",
    (socket) => {


        console.log(
            "User connected:",
            socket.id
        );


        /*
         * =====================================================
         * JOIN ROOM
         * =====================================================
         */

        socket.on(
            "join-room",
            (data) => {

                const {
                    roomCode,
                    userId,
                    userName,
                    hostUserId
                } = data || {};


                if (
                    !roomCode ||
                    !userId
                ) {

                    return;

                }


                const normalizedRoomCode =
                    String(
                        roomCode
                    ).toUpperCase();


                /*
                 * Join Socket.IO room.
                 */

                socket.join(
                    normalizedRoomCode
                );


                /*
                 * Store user information.
                 */

                socket.data.roomCode =
                    normalizedRoomCode;


                socket.data.userId =
                    Number(userId);


                socket.data.userName =
                    userName ||
                    "User";


                socket.data.hostUserId =
                    Number(hostUserId);


                socket.data.isHost =
                    Number(userId) ===
                    Number(hostUserId);


                console.log(
                    `${socket.data.userName} joined room ${normalizedRoomCode}`
                );


                console.log(
                    `User ID: ${socket.data.userId}`
                );


                console.log(
                    `Host ID: ${socket.data.hostUserId}`
                );


                console.log(
                    `Is Host: ${socket.data.isHost}`
                );


                /*
                 * =================================================
                 * GET ROOM MOVIE STATE
                 * =================================================
                 */

                const movieState =
                    getRoomMovieState(
                        normalizedRoomCode
                    );


                /*
                 * =================================================
                 * TELL EXISTING USERS ABOUT NEW USER
                 * =================================================
                 */

                socket.to(
                    normalizedRoomCode
                ).emit(
                    "user-joined",
                    {

                        socketId:
                            socket.id,

                        userId:
                            socket.data.userId,

                        userName:
                            socket.data.userName

                    }
                );


                /*
                 * =================================================
                 * SEND CURRENT MOVIE STATE TO NEW USER
                 * =================================================
                 *
                 * This is what allows late members to join
                 * while the movie is already playing.
                 *
                 * Example:
                 *
                 * Host is at 15:42 and playing.
                 *
                 * New member joins.
                 *
                 * New member receives:
                 *
                 * {
                 *     currentTime: 942,
                 *     isPlaying: true
                 * }
                 *
                 * =================================================
                 */

                socket.emit(
                    "movie-state",
                    getPublicMovieState(
                        movieState
                    )
                );

            }
        );



        /*
         * =========================================================
         * TEXT CHAT
         * =========================================================
         */

        socket.on(
            "chat-message",
            (data) => {

                const roomCode =
                    socket.data.roomCode;


                if (
                    !roomCode ||
                    !data ||
                    !data.message
                ) {

                    return;

                }


                const message =
                    String(
                        data.message
                    ).trim();


                if (!message) {

                    return;

                }


                /*
                 * Server-side message limit.
                 */

                const safeMessage =
                    message.substring(
                        0,
                        500
                    );


                io.to(roomCode).emit(
                    "chat-message",
                    {

                        userId:
                            socket.data.userId,

                        userName:
                            socket.data.userName,

                        message:
                            safeMessage,

                        timestamp:
                            Date.now()

                    }
                );

            }
        );



        /*
         * =========================================================
         * VOICE READY
         * =========================================================
         */

        socket.on(
            "voice-ready",
            () => {

                const roomCode =
                    socket.data.roomCode;


                if (!roomCode) {

                    return;

                }


                socket.to(roomCode).emit(
                    "voice-user-ready",
                    {

                        socketId:
                            socket.id,

                        userId:
                            socket.data.userId,

                        userName:
                            socket.data.userName

                    }
                );

            }
        );



        /*
         * =========================================================
         * VOICE OFFER
         * =========================================================
         */

        socket.on(
            "voice-offer",
            (data) => {

                if (
                    !data ||
                    !data.target ||
                    !data.offer
                ) {

                    return;

                }


                io.to(
                    data.target
                ).emit(
                    "voice-offer",
                    {

                        from:
                            socket.id,

                        offer:
                            data.offer

                    }
                );

            }
        );



        /*
         * =========================================================
         * VOICE ANSWER
         * =========================================================
         */

        socket.on(
            "voice-answer",
            (data) => {

                if (
                    !data ||
                    !data.target ||
                    !data.answer
                ) {

                    return;

                }


                io.to(
                    data.target
                ).emit(
                    "voice-answer",
                    {

                        from:
                            socket.id,

                        answer:
                            data.answer

                    }
                );

            }
        );



        /*
         * =========================================================
         * ICE CANDIDATE
         * =========================================================
         */

        socket.on(
            "voice-ice-candidate",
            (data) => {

                if (
                    !data ||
                    !data.target ||
                    !data.candidate
                ) {

                    return;

                }


                io.to(
                    data.target
                ).emit(
                    "voice-ice-candidate",
                    {

                        from:
                            socket.id,

                        candidate:
                            data.candidate

                    }
                );

            }
        );



        /*
         * =========================================================
         * MUTE / UNMUTE
         * =========================================================
         */

        socket.on(
            "voice-mute-status",
            (data) => {

                const roomCode =
                    socket.data.roomCode;


                if (!roomCode) {

                    return;

                }


                socket.to(roomCode).emit(
                    "voice-mute-status",
                    {

                        socketId:
                            socket.id,

                        userId:
                            socket.data.userId,

                        userName:
                            socket.data.userName,

                        muted:
                            Boolean(
                                data?.muted
                            )

                    }
                );

            }
        );



        /*
         * =========================================================
         * HOST PLAY
         * =========================================================
         *
         * ONLY THE HOST CAN USE THIS EVENT.
         *
         * The host provides the timestamp because the host
         * is allowed to seek.
         *
         * This starts playback for EVERYONE.
         *
         * =========================================================
         */

        socket.on(
            "movie-play",
            (data) => {

                const roomCode =
                    socket.data.roomCode;


                if (!roomCode) {

                    return;

                }


                /*
                 * Only host can send host play.
                 */

                if (
                    !socket.data.isHost
                ) {

                    console.log(
                        "Blocked unauthorized movie-play:",
                        socket.data.userName
                    );

                    return;

                }


                const currentTime =
                    Number(
                        data?.currentTime
                    );


                if (
                    !Number.isFinite(
                        currentTime
                    ) ||
                    currentTime < 0
                ) {

                    return;

                }


                const movieState =
                    getRoomMovieState(
                        roomCode
                    );


                /*
                 * Update authoritative state.
                 */

                setMovieState(
                    movieState,
                    currentTime,
                    true
                );


                /*
                 * Send to EVERYONE.
                 *
                 * This includes the host.
                 */

                io.to(roomCode).emit(
                    "movie-play",
                    {

                        currentTime:
                            currentTime

                    }
                );


                console.log(
                    `HOST PLAY in ${roomCode}: ${currentTime}`
                );

            }
        );



        /*
         * =========================================================
         * HOST PAUSE
         * =========================================================
         *
         * Host can pause at the host's current position.
         *
         * =========================================================
         */

        socket.on(
            "movie-pause",
            (data) => {

                const roomCode =
                    socket.data.roomCode;


                if (!roomCode) {

                    return;

                }


                if (
                    !socket.data.isHost
                ) {

                    console.log(
                        "Blocked unauthorized movie-pause:",
                        socket.data.userName
                    );

                    return;

                }


                const currentTime =
                    Number(
                        data?.currentTime
                    );


                if (
                    !Number.isFinite(
                        currentTime
                    ) ||
                    currentTime < 0
                ) {

                    return;

                }


                const movieState =
                    getRoomMovieState(
                        roomCode
                    );


                /*
                 * Movie is now paused at this position.
                 */

                setMovieState(
                    movieState,
                    currentTime,
                    false
                );


                io.to(roomCode).emit(
                    "movie-pause",
                    {

                        currentTime:
                            currentTime

                    }
                );


                console.log(
                    `HOST PAUSE in ${roomCode}: ${currentTime}`
                );

            }
        );



        /*
         * =========================================================
         * HOST SEEK
         * =========================================================
         *
         * ONLY HOST CAN SEEK.
         *
         * Host can:
         *
         *     - skip forward
         *     - reverse
         *     - drag timeline
         *
         * The new position is sent to everyone.
         *
         * =========================================================
         */

        socket.on(
            "movie-seek",
            (data) => {

                const roomCode =
                    socket.data.roomCode;


                if (!roomCode) {

                    return;

                }


                if (
                    !socket.data.isHost
                ) {

                    console.log(
                        "Blocked member SEEK:",
                        socket.data.userName
                    );

                    return;

                }


                const currentTime =
                    Number(
                        data?.currentTime
                    );


                if (
                    !Number.isFinite(
                        currentTime
                    ) ||
                    currentTime < 0
                ) {

                    return;

                }


                const movieState =
                    getRoomMovieState(
                        roomCode
                    );


                /*
                 * IMPORTANT:
                 *
                 * Preserve whether the movie was playing.
                 *
                 * If host seeks while playing:
                 *
                 *     new position + playing
                 *
                 * If host seeks while paused:
                 *
                 *     new position + paused
                 *
                 */

                const wasPlaying =
                    movieState.isPlaying;


                setMovieState(
                    movieState,
                    currentTime,
                    wasPlaying
                );


                io.to(roomCode).emit(
                    "movie-seek",
                    {

                        currentTime:
                            currentTime

                    }
                );


                console.log(
                    `HOST SEEK in ${roomCode}: ${currentTime}`
                );

            }
        );



        /*
         * =========================================================
         * MEMBER PLAY
         * =========================================================
         *
         * Members ARE allowed to press PLAY.
         *
         * However:
         *
         * ❌ Member cannot choose a timestamp.
         * ❌ Member cannot send an arbitrary currentTime.
         * ❌ Member cannot use this event to seek.
         *
         * The server calculates the authoritative room
         * position and resumes playback there.
         *
         * This means:
         *
         * Member presses PLAY
         *
         *       ↓
         *
         * Server gets current room position
         *
         *       ↓
         *
         * Everyone resumes from that position.
         *
         * =========================================================
         */

        socket.on(
            "movie-member-play",
            () => {

                const roomCode =
                    socket.data.roomCode;


                if (!roomCode) {

                    return;

                }


                /*
                 * Host should use movie-play.
                 */

                if (
                    socket.data.isHost
                ) {

                    return;

                }


                const movieState =
                    getRoomMovieState(
                        roomCode
                    );


                /*
                 * Calculate the current authoritative
                 * movie position.
                 */

                const currentTime =
                    getCurrentMovieTime(
                        movieState
                    );


                /*
                 * Start the movie.
                 */

                setMovieState(
                    movieState,
                    currentTime,
                    true
                );


                /*
                 * Broadcast to EVERYONE.
                 *
                 * This includes:
                 *
                 *     - member who clicked play
                 *     - host
                 *     - all other members
                 */

                io.to(roomCode).emit(
                    "movie-member-play",
                    {

                        currentTime:
                            currentTime,

                        userId:
                            socket.data.userId,

                        userName:
                            socket.data.userName

                    }
                );


                console.log(
                    `MEMBER PLAY in ${roomCode}: ${socket.data.userName} at ${currentTime}`
                );

            }
        );



        /*
         * =========================================================
         * MEMBER PAUSE
         * =========================================================
         *
         * Members ARE allowed to pause.
         *
         * The member does NOT provide a timestamp.
         *
         * The server calculates the current authoritative
         * position.
         *
         * Then the entire room pauses there.
         *
         * =========================================================
         */

        socket.on(
            "movie-member-pause",
            () => {

                const roomCode =
                    socket.data.roomCode;


                if (!roomCode) {

                    return;

                }


                /*
                 * Host should use movie-pause.
                 */

                if (
                    socket.data.isHost
                ) {

                    return;

                }


                const movieState =
                    getRoomMovieState(
                        roomCode
                    );


                /*
                 * Calculate the exact authoritative
                 * position at the moment of pause.
                 */

                const currentTime =
                    getCurrentMovieTime(
                        movieState
                    );


                /*
                 * Pause the entire room.
                 */

                setMovieState(
                    movieState,
                    currentTime,
                    false
                );


                /*
                 * Broadcast to EVERYONE.
                 *
                 * This includes the member who paused,
                 * the host, and all other members.
                 */

                io.to(roomCode).emit(
                    "movie-member-pause",
                    {

                        currentTime:
                            currentTime,

                        userId:
                            socket.data.userId,

                        userName:
                            socket.data.userName

                    }
                );


                console.log(
                    `MEMBER PAUSE in ${roomCode}: ${socket.data.userName} at ${currentTime}`
                );

            }
        );



        /*
         * =========================================================
         * DISCONNECT
         * =========================================================
         */

        socket.on(
            "disconnect",
            () => {

                const roomCode =
                    socket.data.roomCode;


                const userName =
                    socket.data.userName;


                if (roomCode) {

                    socket.to(roomCode).emit(
                        "user-left",
                        {

                            socketId:
                                socket.id,

                            userId:
                                socket.data.userId,

                            userName:
                                userName

                        }
                    );


                    /*
                     * Check whether the room is now empty.
                     *
                     * If nobody remains, remove its movie state
                     * from memory.
                     */

                    const room =
                        io.sockets.adapter.rooms.get(
                            roomCode
                        );


                    if (
                        !room ||
                        room.size === 0
                    ) {

                        roomMovieStates.delete(
                            roomCode
                        );


                        console.log(
                            `Removed movie state for empty room: ${roomCode}`
                        );

                    }

                }


                console.log(
                    "User disconnected:",
                    socket.id
                );

            }
        );

    }
);
