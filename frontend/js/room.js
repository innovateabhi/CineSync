"use strict";

/*
 * =========================================================
 * CINESYNC REALTIME
 * =========================================================
 *
 * FINAL VIDEO BEHAVIOUR
 *
 * HOST
 * ----
 * - Native video controls
 * - Play
 * - Pause
 * - Seek forward
 * - Seek backward
 * - Fullscreen
 * - Host seek synchronizes all members
 * - First host play starts all members at same timestamp
 *
 * MEMBERS
 * -------
 * - Custom Play / Pause button
 * - Custom Fullscreen button
 * - Cannot seek
 * - Cannot drag progress bar
 * - Cannot use keyboard arrows to seek
 * - Cannot use native video controls
 * - Member Play/Pause synchronizes the entire room
 *
 * LATE MEMBERS
 * ------------
 * - Server sends the current movie state when they join
 * - They start from the current host/room timestamp
 *
 * =========================================================
 */


/*
 * =========================================================
 * SOCKET.IO CONNECTION
 * =========================================================
 */

const socket = io("http://localhost:3000");


/*
 * =========================================================
 * MOVIE PLAYER
 * =========================================================
 */

const moviePlayer =
    document.getElementById("moviePlayer");


/*
 * =========================================================
 * MEMBER CONTROLS
 * =========================================================
 */

const memberVideoControls =
    document.getElementById("memberVideoControls");

const memberPlayPauseButton =
    document.getElementById("memberPlayPauseButton");

let memberFullscreenButton = null;


/*
 * =========================================================
 * INTERNAL VIDEO STATE
 * =========================================================
 */

let applyingRemotePlayback = false;

let lastServerTime = 0;

let roomPlaying = false;

let videoHasStarted = false;


/*
 * =========================================================
 * MEMBER SEEK PROTECTION
 * =========================================================
 */

let memberApprovedTime = 0;

let memberLastTime = 0;


/*
 * =========================================================
 * CONNECTION
 * =========================================================
 */

socket.on(
    "connect",
    () => {

        console.log(
            "Connected to CineSync realtime server:",
            socket.id
        );

        socket.emit(
            "join-room",
            {

                roomCode:
                    ROOM_CODE,

                userId:
                    USER_ID,

                userName:
                    USER_NAME,

                hostUserId:
                    HOST_USER_ID

            }
        );

    }
);


socket.on(
    "disconnect",
    () => {

        console.log(
            "Disconnected from CineSync realtime server."
        );

    }
);


socket.on(
    "connect_error",
    (error) => {

        console.error(
            "Socket.IO connection error:",
            error
        );

    }
);


/*
 * =========================================================
 * TEXT CHAT
 * =========================================================
 */

const chatMessages =
    document.getElementById(
        "chatMessages"
    );

const chatForm =
    document.getElementById(
        "chatForm"
    );

const chatInput =
    document.getElementById(
        "chatInput"
    );


if (
    chatForm &&
    chatInput
) {

    chatForm.addEventListener(
        "submit",
        (event) => {

            event.preventDefault();
            event.stopPropagation();

            const message =
                chatInput.value.trim();

            if (!message) {

                return;

            }

            socket.emit(
                "chat-message",
                {
                    message:
                        message
                }
            );

            chatInput.value = "";

            chatInput.focus();

        }
    );

}


socket.on(
    "chat-message",
    (data) => {

        if (!data) {

            return;

        }

        addChatMessage(
            data.userName || "User",
            data.message || "",
            Number(data.userId) ===
                Number(USER_ID)
        );

    }
);


function addChatMessage(
    userName,
    message,
    isOwnMessage
) {

    if (!chatMessages) {

        return;

    }

    const messageElement =
        document.createElement("div");

    messageElement.className =
        "chat-message " +
        (
            isOwnMessage
                ? "own-message"
                : ""
        );

    const nameElement =
        document.createElement("div");

    nameElement.className =
        "chat-user";

    nameElement.textContent =
        userName;

    const textElement =
        document.createElement("div");

    textElement.className =
        "chat-text";

    textElement.textContent =
        message;

    messageElement.appendChild(
        nameElement
    );

    messageElement.appendChild(
        textElement
    );

    chatMessages.appendChild(
        messageElement
    );

    chatMessages.scrollTop =
        chatMessages.scrollHeight;

}


/*
 * =========================================================
 * VOICE CHAT
 * =========================================================
 */

let localStream = null;

let microphoneMuted = false;

const peerConnections = {};

const pendingIceCandidates = {};

const rtcConfiguration = {

    iceServers: [

        {
            urls:
                "stun:stun.l.google.com:19302"
        }

    ]

};


const voiceButton =
    document.getElementById(
        "voiceButton"
    );

const voiceStatus =
    document.getElementById(
        "voiceStatus"
    );

let muteButton = null;

let leaveVoiceButton = null;


/*
 * =========================================================
 * CREATE VOICE CONTROLS
 * =========================================================
 */

function createVoiceControls() {

    if (!voiceButton) {

        return;

    }

    if (
        document.getElementById(
            "muteButton"
        )
    ) {

        muteButton =
            document.getElementById(
                "muteButton"
            );

        leaveVoiceButton =
            document.getElementById(
                "leaveVoiceButton"
            );

        return;

    }

    muteButton =
        document.createElement("button");

    muteButton.type =
        "button";

    muteButton.id =
        "muteButton";

    muteButton.className =
        "voice-control-button";

    muteButton.textContent =
        "🔇 Mute";


    leaveVoiceButton =
        document.createElement("button");

    leaveVoiceButton.type =
        "button";

    leaveVoiceButton.id =
        "leaveVoiceButton";

    leaveVoiceButton.className =
        "voice-control-button leave-voice-button";

    leaveVoiceButton.textContent =
        "📞 Leave Voice";


    muteButton.style.display =
        "none";

    leaveVoiceButton.style.display =
        "none";


    voiceButton.insertAdjacentElement(
        "afterend",
        muteButton
    );

    muteButton.insertAdjacentElement(
        "afterend",
        leaveVoiceButton
    );


    muteButton.addEventListener(
        "click",
        toggleMute
    );

    leaveVoiceButton.addEventListener(
        "click",
        leaveVoiceChat
    );

}


createVoiceControls();


/*
 * =========================================================
 * JOIN VOICE
 * =========================================================
 */

if (voiceButton) {

    voiceButton.addEventListener(
        "click",
        joinVoiceChat
    );

}


async function joinVoiceChat() {

    if (localStream) {

        return;

    }

    if (
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
    ) {

        if (voiceStatus) {

            voiceStatus.textContent =
                "Microphone access is not supported by this browser.";

            voiceStatus.classList.add(
                "error"
            );

        }

        return;

    }

    try {

        localStream =
            await navigator.mediaDevices.getUserMedia({

                audio: true,

                video: false

            });

        microphoneMuted =
            false;

        voiceButton.textContent =
            "🎙️ Voice Chat Active";

        voiceButton.classList.add(
            "active"
        );

        voiceButton.disabled =
            true;

        if (voiceStatus) {

            voiceStatus.textContent =
                "Microphone enabled";

            voiceStatus.classList.remove(
                "error"
            );

            voiceStatus.classList.add(
                "connected"
            );

        }

        if (muteButton) {

            muteButton.style.display =
                "block";

        }

        if (leaveVoiceButton) {

            leaveVoiceButton.style.display =
                "block";

        }

        socket.emit(
            "voice-ready"
        );

    } catch (error) {

        console.error(
            "Microphone error:",
            error
        );

        localStream =
            null;

        if (voiceStatus) {

            voiceStatus.classList.remove(
                "connected"
            );

            voiceStatus.classList.add(
                "error"
            );

            if (
                error.name ===
                "NotAllowedError"
            ) {

                voiceStatus.textContent =
                    "Microphone permission was denied.";

            }

            else if (
                error.name ===
                "NotFoundError"
            ) {

                voiceStatus.textContent =
                    "No microphone was found.";

            }

            else if (
                error.name ===
                "NotReadableError"
            ) {

                voiceStatus.textContent =
                    "Microphone is being used by another application.";

            }

            else {

                voiceStatus.textContent =
                    "Microphone error: " +
                    error.name;

            }

        }

    }

}


/*
 * =========================================================
 * WEBRTC PEER CONNECTION
 * =========================================================
 */

function createPeerConnection(
    remoteSocketId
) {

    if (
        peerConnections[
            remoteSocketId
        ]
    ) {

        return peerConnections[
            remoteSocketId
        ];

    }

    const peerConnection =
        new RTCPeerConnection(
            rtcConfiguration
        );

    peerConnections[
        remoteSocketId
    ] =
        peerConnection;


    if (localStream) {

        localStream
            .getTracks()
            .forEach(
                (track) => {

                    peerConnection.addTrack(
                        track,
                        localStream
                    );

                }
            );

    }


    peerConnection.onicecandidate =
        (event) => {

            if (
                event.candidate
            ) {

                socket.emit(
                    "voice-ice-candidate",
                    {

                        target:
                            remoteSocketId,

                        candidate:
                            event.candidate

                    }
                );

            }

        };


    peerConnection.ontrack =
        (event) => {

            let audio =
                document.getElementById(
                    "audio-" +
                    remoteSocketId
                );

            if (!audio) {

                audio =
                    document.createElement(
                        "audio"
                    );

                audio.id =
                    "audio-" +
                    remoteSocketId;

                audio.autoplay =
                    true;

                audio.controls =
                    false;

                audio.setAttribute(
                    "playsinline",
                    ""
                );

                audio.style.display =
                    "none";

                document.body.appendChild(
                    audio
                );

            }

            audio.srcObject =
                event.streams[0];

            audio.play()
                .catch(
                    (error) => {

                        console.warn(
                            "Remote audio playback requires user interaction:",
                            error
                        );

                    }
                );

        };


    peerConnection.onconnectionstatechange =
        () => {

            const state =
                peerConnection.connectionState;

            console.log(
                "WebRTC:",
                remoteSocketId,
                state
            );

            if (
                state === "failed" ||
                state === "closed"
            ) {

                try {

                    peerConnection.close();

                } catch (error) {

                    console.error(
                        error
                    );

                }

                delete peerConnections[
                    remoteSocketId
                ];

            }

        };


    return peerConnection;

}


/*
 * =========================================================
 * VOICE USER READY
 * =========================================================
 */

socket.on(
    "voice-user-ready",
    async (data) => {

        if (!localStream) {

            return;

        }

        if (
            !data ||
            !data.socketId
        ) {

            return;

        }

        try {

            const peerConnection =
                createPeerConnection(
                    data.socketId
                );

            if (
                peerConnection.signalingState !==
                "stable"
            ) {

                return;

            }

            const offer =
                await peerConnection.createOffer();

            await peerConnection.setLocalDescription(
                offer
            );

            socket.emit(
                "voice-offer",
                {

                    target:
                        data.socketId,

                    offer:
                        offer

                }
            );

        } catch (error) {

            console.error(
                "Offer error:",
                error
            );

        }

    }
);


/*
 * =========================================================
 * RECEIVE VOICE OFFER
 * =========================================================
 */

socket.on(
    "voice-offer",
    async (data) => {

        if (!localStream) {

            return;

        }

        if (
            !data ||
            !data.from ||
            !data.offer
        ) {

            return;

        }

        try {

            const peerConnection =
                createPeerConnection(
                    data.from
                );

            await peerConnection.setRemoteDescription(
                new RTCSessionDescription(
                    data.offer
                )
            );

            await flushPendingIceCandidates(
                data.from
            );

            const answer =
                await peerConnection.createAnswer();

            await peerConnection.setLocalDescription(
                answer
            );

            socket.emit(
                "voice-answer",
                {

                    target:
                        data.from,

                    answer:
                        answer

                }
            );

        } catch (error) {

            console.error(
                "Answer error:",
                error
            );

        }

    }
);


/*
 * =========================================================
 * RECEIVE VOICE ANSWER
 * =========================================================
 */

socket.on(
    "voice-answer",
    async (data) => {

        if (
            !data ||
            !data.from ||
            !data.answer
        ) {

            return;

        }

        const peerConnection =
            peerConnections[
                data.from
            ];

        if (!peerConnection) {

            return;

        }

        try {

            await peerConnection.setRemoteDescription(
                new RTCSessionDescription(
                    data.answer
                )
            );

            await flushPendingIceCandidates(
                data.from
            );

        } catch (error) {

            console.error(
                "Remote answer error:",
                error
            );

        }

    }
);


/*
 * =========================================================
 * ICE CANDIDATE
 * =========================================================
 */

socket.on(
    "voice-ice-candidate",
    async (data) => {

        if (
            !data ||
            !data.from ||
            !data.candidate
        ) {

            return;

        }

        const peerConnection =
            peerConnections[
                data.from
            ];

        if (!peerConnection) {

            if (
                !pendingIceCandidates[
                    data.from
                ]
            ) {

                pendingIceCandidates[
                    data.from
                ] = [];

            }

            pendingIceCandidates[
                data.from
            ].push(
                data.candidate
            );

            return;

        }

        if (
            !peerConnection.remoteDescription
        ) {

            if (
                !pendingIceCandidates[
                    data.from
                ]
            ) {

                pendingIceCandidates[
                    data.from
                ] = [];

            }

            pendingIceCandidates[
                data.from
            ].push(
                data.candidate
            );

            return;

        }

        try {

            await peerConnection.addIceCandidate(
                new RTCIceCandidate(
                    data.candidate
                )
            );

        } catch (error) {

            console.error(
                "ICE candidate error:",
                error
            );

        }

    }
);


/*
 * =========================================================
 * FLUSH ICE
 * =========================================================
 */

async function flushPendingIceCandidates(
    remoteSocketId
) {

    const peerConnection =
        peerConnections[
            remoteSocketId
        ];

    if (
        !peerConnection ||
        !peerConnection.remoteDescription
    ) {

        return;

    }

    const candidates =
        pendingIceCandidates[
            remoteSocketId
        ] || [];

    for (
        const candidate
        of candidates
    ) {

        try {

            await peerConnection.addIceCandidate(
                new RTCIceCandidate(
                    candidate
                )
            );

        } catch (error) {

            console.error(
                "Queued ICE candidate error:",
                error
            );

        }

    }

    delete pendingIceCandidates[
        remoteSocketId
    ];

}


/*
 * =========================================================
 * MUTE
 * =========================================================
 */

function toggleMute() {

    if (!localStream) {

        return;

    }

    microphoneMuted =
        !microphoneMuted;

    localStream
        .getAudioTracks()
        .forEach(
            (track) => {

                track.enabled =
                    !microphoneMuted;

            }
        );

    if (muteButton) {

        muteButton.textContent =
            microphoneMuted
                ? "🔊 Unmute"
                : "🔇 Mute";

        muteButton.classList.toggle(
            "muted",
            microphoneMuted
        );

    }

    socket.emit(
        "voice-mute-status",
        {

            muted:
                microphoneMuted

        }
    );

}


/*
 * =========================================================
 * REMOTE MUTE STATUS
 * =========================================================
 */

socket.on(
    "voice-mute-status",
    (data) => {

        if (!data) {

            return;

        }

        console.log(
            data.userName,
            data.muted
                ? "muted"
                : "unmuted"
        );

    }
);


/*
 * =========================================================
 * LEAVE VOICE
 * =========================================================
 */

function leaveVoiceChat() {

    if (localStream) {

        localStream
            .getTracks()
            .forEach(
                (track) => {

                    track.stop();

                }
            );

        localStream =
            null;

    }

    Object.values(
        peerConnections
    ).forEach(
        (connection) => {

            try {

                connection.close();

            } catch (error) {

                console.error(
                    error
                );

            }

        }
    );

    Object.keys(
        peerConnections
    ).forEach(
        (key) => {

            delete peerConnections[key];

        }
    );

    Object.keys(
        pendingIceCandidates
    ).forEach(
        (key) => {

            delete pendingIceCandidates[key];

        }
    );

    document
        .querySelectorAll(
            "audio[id^='audio-']"
        )
        .forEach(
            (audio) => {

                audio.remove();

            }
        );

    microphoneMuted =
        false;

    if (voiceButton) {

        voiceButton.disabled =
            false;

        voiceButton.textContent =
            "🎙️ Join Voice Chat";

        voiceButton.classList.remove(
            "active"
        );

    }

    if (muteButton) {

        muteButton.style.display =
            "none";

        muteButton.textContent =
            "🔇 Mute";

        muteButton.classList.remove(
            "muted"
        );

    }

    if (leaveVoiceButton) {

        leaveVoiceButton.style.display =
            "none";

    }

    if (voiceStatus) {

        voiceStatus.textContent =
            "Voice chat is off";

        voiceStatus.classList.remove(
            "connected"
        );

        voiceStatus.classList.remove(
            "error"
        );

    }

}


/*
 * =========================================================
 * USER LEFT
 * =========================================================
 */

socket.on(
    "user-left",
    (data) => {

        if (!data) {

            return;

        }

        const connection =
            peerConnections[
                data.socketId
            ];

        if (connection) {

            try {

                connection.close();

            } catch (error) {

                console.error(
                    error
                );

            }

            delete peerConnections[
                data.socketId
            ];

        }

        delete pendingIceCandidates[
            data.socketId
        ];

        const audio =
            document.getElementById(
                "audio-" +
                data.socketId
            );

        if (audio) {

            audio.remove();

        }

    }
);


/*
 * =========================================================
 * MEMBER CONTROL UI
 * =========================================================
 *
 * MEMBER:
 *
 *   ▶ Play
 *   ⏸ Pause
 *   ⛶ Fullscreen
 *
 * NO:
 *
 *   ❌ Progress bar
 *   ❌ Seek
 *   ❌ Reverse
 *   ❌ Skip
 *
 * =========================================================
 */

function createMemberFullscreenButton() {

    if (IS_HOST) {

        return;

    }


    if (!memberVideoControls) {

        return;

    }


    /*
     * If the button already exists,
     * use the existing button.
     */

    const existingButton =
        document.getElementById(
            "memberFullscreenButton"
        );


    if (existingButton) {

        memberFullscreenButton =
            existingButton;

        /*
         * Prevent attaching the same
         * event listener multiple times.
         */

        if (
            !existingButton.dataset.fullscreenBound
        ) {

            existingButton.addEventListener(
                "click",
                toggleFullscreen
            );

            existingButton.dataset.fullscreenBound =
                "true";

        }

        return;

    }


    /*
     * Create fullscreen button.
     */

    memberFullscreenButton =
        document.createElement(
            "button"
        );


    memberFullscreenButton.id =
        "memberFullscreenButton";


    memberFullscreenButton.type =
        "button";


    memberFullscreenButton.className =
        "video-control-button";


    memberFullscreenButton.setAttribute(
        "aria-label",
        "Fullscreen"
    );


    memberFullscreenButton.textContent =
        "⛶ Fullscreen";


    memberVideoControls.appendChild(
        memberFullscreenButton
    );


    memberFullscreenButton.addEventListener(
        "click",
        toggleFullscreen
    );


    memberFullscreenButton.dataset.fullscreenBound =
        "true";

}


createMemberFullscreenButton();



/*
 * =========================================================
 * FULLSCREEN
 * =========================================================
 *
 * IMPORTANT:
 *
 * We fullscreen the ENTIRE video-container,
 * NOT just moviePlayer.
 *
 * This keeps the custom member controls
 * visible while fullscreen.
 *
 * =========================================================
 */

async function toggleFullscreen() {

    if (!moviePlayer) {

        return;

    }


    /*
     * Find the video container.
     */

    const videoContainer =
        moviePlayer.closest(
            ".video-container"
        );


    if (!videoContainer) {

        console.error(
            "Video container not found."
        );

        return;

    }


    try {

        /*
         * -------------------------------------------------
         * EXIT FULLSCREEN
         * -------------------------------------------------
         */

        if (
            document.fullscreenElement
        ) {

            await document.exitFullscreen();

            return;

        }


        /*
         * -------------------------------------------------
         * ENTER FULLSCREEN
         * -------------------------------------------------
         *
         * Fullscreen the container rather than
         * the video.
         */

        if (
            videoContainer.requestFullscreen
        ) {

            await videoContainer.requestFullscreen();

        }

        /*
         * Safari / WebKit
         */

        else if (
            videoContainer.webkitRequestFullscreen
        ) {

            videoContainer.webkitRequestFullscreen();

        }

        else {

            console.warn(
                "Fullscreen is not supported by this browser."
            );

        }

    } catch (error) {

        console.error(
            "Fullscreen error:",
            error
        );

    }

}

/*
 * =========================================================
 * FULLSCREEN BUTTON STATE
 * =========================================================
 */

document.addEventListener(
    "fullscreenchange",
    () => {

        if (!memberFullscreenButton) {

            return;

        }


        if (
            document.fullscreenElement
        ) {

            memberFullscreenButton.textContent =
                "⛶ Exit Fullscreen";


            memberFullscreenButton.setAttribute(
                "aria-label",
                "Exit fullscreen"
            );

        }

        else {

            memberFullscreenButton.textContent =
                "⛶ Fullscreen";


            memberFullscreenButton.setAttribute(
                "aria-label",
                "Fullscreen"
            );

        }

    }
);


/*
 * =========================================================
 * INITIAL MEMBER VIDEO CONFIGURATION
 * =========================================================
 */

if (
    moviePlayer &&
    !IS_HOST
) {

    /*
     * Completely disable native controls.
     */

    moviePlayer.removeAttribute(
        "controls"
    );

    moviePlayer.controls =
        false;

    moviePlayer.controlsList =
        "nodownload noplaybackrate";


    /*
     * Prevent context menu.
     */

    moviePlayer.addEventListener(
        "contextmenu",
        (event) => {

            event.preventDefault();

        }
    );


    /*
     * Prevent keyboard seeking.
     */

    moviePlayer.addEventListener(
        "keydown",
        (event) => {

            const blockedKeys = [

                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                "Home",
                "End",
                "PageUp",
                "PageDown",
                "j",
                "l",
                "k",
                " "

            ];

            if (
                blockedKeys.includes(
                    event.key
                )
            ) {

                event.preventDefault();

                event.stopPropagation();

            }

        }
    );


    /*
     * Prevent double-click browser fullscreen.
     */

    moviePlayer.addEventListener(
        "dblclick",
        (event) => {

            event.preventDefault();

        }
    );

}


/*
 * =========================================================
 * MEMBER PLAY / PAUSE BUTTON
 * =========================================================
 */

if (
    memberPlayPauseButton
) {

    memberPlayPauseButton.addEventListener(
        "click",
        async (event) => {

            event.preventDefault();
            event.stopPropagation();

            if (IS_HOST) {

                return;

            }

            /*
             * MEMBER PLAY
             */

            if (
                moviePlayer.paused
            ) {

                socket.emit(
                    "movie-member-play",
                    {

                        currentTime:
                            memberApprovedTime

                    }
                );

            }

            /*
             * MEMBER PAUSE
             */

            else {

                socket.emit(
                    "movie-member-pause",
                    {

                        currentTime:
                            moviePlayer.currentTime

                    }
                );

            }

        }
    );

}


/*
 * =========================================================
 * UPDATE MEMBER BUTTON
 * =========================================================
 */

function updateMemberPlayPauseButton() {

    if (
        !memberPlayPauseButton ||
        IS_HOST
    ) {

        return;

    }

    if (
        moviePlayer.paused
    ) {

        memberPlayPauseButton.textContent =
            "▶ Play";

    }

    else {

        memberPlayPauseButton.textContent =
            "⏸ Pause";

    }

}


/*
 * =========================================================
 * MEMBER VIDEO EVENTS
 * =========================================================
 */

if (
    moviePlayer &&
    !IS_HOST
) {

    moviePlayer.addEventListener(
        "play",
        () => {

            updateMemberPlayPauseButton();

            /*
             * A member must NEVER independently
             * control playback by clicking the
             * video itself.
             *
             * If playback was not caused by a
             * remote synchronization, immediately
             * pause it.
             */

            if (
                applyingRemotePlayback
            ) {

                return;

            }

            moviePlayer.pause();

        }
    );


    moviePlayer.addEventListener(
        "pause",
        () => {

            updateMemberPlayPauseButton();

        }
    );


    /*
     * Protect currentTime.
     */

    moviePlayer.addEventListener(
        "seeking",
        () => {

            if (
                applyingRemotePlayback
            ) {

                return;

            }

            const attemptedTime =
                moviePlayer.currentTime;

            const difference =
                Math.abs(
                    attemptedTime -
                    memberApprovedTime
                );

            if (
                difference > 0.25
            ) {

                applyingRemotePlayback =
                    true;

                moviePlayer.currentTime =
                    memberApprovedTime;

                applyingRemotePlayback =
                    false;

                console.log(
                    "Blocked member seek:",
                    attemptedTime
                );

            }

        }
    );


    /*
     * Keep approved time updated
     * while normal synchronized playback
     * is running.
     */

    moviePlayer.addEventListener(
        "timeupdate",
        () => {

            if (
                applyingRemotePlayback
            ) {

                return;

            }

            if (
                !moviePlayer.paused
            ) {

                memberApprovedTime =
                    moviePlayer.currentTime;

                memberLastTime =
                    moviePlayer.currentTime;

            }

        }
    );


    /*
     * Prevent the member from clicking
     * the video itself to start playback.
     */

    moviePlayer.addEventListener(
        "click",
        (event) => {

            event.preventDefault();

        }
    );

}


/*
 * =========================================================
 * HOST PLAY
 * =========================================================
 */

if (moviePlayer) {

    moviePlayer.addEventListener(
        "play",
        () => {

            if (
                applyingRemotePlayback
            ) {

                return;

            }

            if (!IS_HOST) {

                return;

            }

            const currentTime =
                Number(
                    moviePlayer.currentTime
                );

            if (
                !Number.isFinite(
                    currentTime
                )
            ) {

                return;

            }

            roomPlaying =
                true;

            videoHasStarted =
                true;

            lastServerTime =
                currentTime;

            socket.emit(
                "movie-play",
                {

                    currentTime:
                        currentTime

                }
            );

            console.log(
                "HOST PLAY:",
                currentTime
            );

        }
    );


    /*
     * HOST PAUSE
     */

    moviePlayer.addEventListener(
        "pause",
        () => {

            if (
                applyingRemotePlayback
            ) {

                return;

            }

            if (!IS_HOST) {

                return;

            }

            const currentTime =
                Number(
                    moviePlayer.currentTime
                );

            if (
                !Number.isFinite(
                    currentTime
                )
            ) {

                return;

            }

            roomPlaying =
                false;

            lastServerTime =
                currentTime;

            socket.emit(
                "movie-pause",
                {

                    currentTime:
                        currentTime

                }
            );

            console.log(
                "HOST PAUSE:",
                currentTime
            );

        }
    );


    /*
     * HOST SEEK
     */

    moviePlayer.addEventListener(
        "seeked",
        () => {

            if (
                applyingRemotePlayback
            ) {

                return;

            }

            if (!IS_HOST) {

                return;

            }

            const currentTime =
                Number(
                    moviePlayer.currentTime
                );

            if (
                !Number.isFinite(
                    currentTime
                )
            ) {

                return;

            }

            lastServerTime =
                currentTime;

            socket.emit(
                "movie-seek",
                {

                    currentTime:
                        currentTime

                }
            );

            console.log(
                "HOST SEEK:",
                currentTime
            );

        }
    );

}


/*
 * =========================================================
 * HOST PLAY RECEIVED BY MEMBERS
 * =========================================================
 */

socket.on(
    "movie-play",
    async (data) => {

        if (!data) {

            return;

        }

        const currentTime =
            Number(
                data.currentTime
            );

        if (
            !Number.isFinite(
                currentTime
            )
        ) {

            return;

        }

        /*
         * Host already performed this action.
         */

        if (IS_HOST) {

            roomPlaying =
                true;

            videoHasStarted =
                true;

            lastServerTime =
                currentTime;

            return;

        }

        try {

            applyingRemotePlayback =
                true;

            roomPlaying =
                true;

            videoHasStarted =
                true;

            lastServerTime =
                currentTime;

            memberApprovedTime =
                currentTime;

            memberLastTime =
                currentTime;


            /*
             * IMPORTANT:
             *
             * Set the timestamp BEFORE calling play().
             *
             * This prevents the member from getting
             * stuck/repeating at the beginning.
             */

            if (
                Math.abs(
                    moviePlayer.currentTime -
                    currentTime
                ) > 0.05
            ) {

                moviePlayer.currentTime =
                    currentTime;

            }


            await moviePlayer.play();

            updateMemberPlayPauseButton();

            console.log(
                "MEMBER RECEIVED HOST PLAY:",
                currentTime
            );

        } catch (error) {

            console.error(
                "Member host-play error:",
                error
            );

        } finally {

            applyingRemotePlayback =
                false;

        }

    }
);


/*
 * =========================================================
 * HOST PAUSE RECEIVED BY MEMBERS
 * =========================================================
 */

socket.on(
    "movie-pause",
    (data) => {

        if (!data) {

            return;

        }

        const currentTime =
            Number(
                data.currentTime
            );

        if (
            !Number.isFinite(
                currentTime
            )
        ) {

            return;

        }

        if (IS_HOST) {

            roomPlaying =
                false;

            lastServerTime =
                currentTime;

            return;

        }

        applyingRemotePlayback =
            true;

        roomPlaying =
            false;

        lastServerTime =
            currentTime;

        memberApprovedTime =
            currentTime;

        memberLastTime =
            currentTime;

        moviePlayer.currentTime =
            currentTime;

        moviePlayer.pause();

        updateMemberPlayPauseButton();

        applyingRemotePlayback =
            false;

        console.log(
            "MEMBER RECEIVED HOST PAUSE:",
            currentTime
        );

    }
);


/*
 * =========================================================
 * HOST SEEK RECEIVED BY MEMBERS
 * =========================================================
 */

socket.on(
    "movie-seek",
    (data) => {

        if (!data) {

            return;

        }

        const currentTime =
            Number(
                data.currentTime
            );

        if (
            !Number.isFinite(
                currentTime
            )
        ) {

            return;

        }

        if (IS_HOST) {

            lastServerTime =
                currentTime;

            return;

        }

        applyingRemotePlayback =
            true;

        lastServerTime =
            currentTime;

        memberApprovedTime =
            currentTime;

        memberLastTime =
            currentTime;

        moviePlayer.currentTime =
            currentTime;

        applyingRemotePlayback =
            false;

        console.log(
            "MEMBER RECEIVED HOST SEEK:",
            currentTime
        );

    }
);


/*
 * =========================================================
 * MEMBER PLAY RECEIVED
 * =========================================================
 *
 * This event is sent by the server when ANY
 * member presses Play.
 *
 * Everyone, including the host, plays.
 *
 * =========================================================
 */

socket.on(
    "movie-member-play",
    async (data) => {

        if (!data) {

            return;

        }

        const currentTime =
            Number(
                data.currentTime
            );

        if (
            !Number.isFinite(
                currentTime
            )
        ) {

            return;

        }

        try {

            applyingRemotePlayback =
                true;

            roomPlaying =
                true;

            videoHasStarted =
                true;

            lastServerTime =
                currentTime;


            if (!IS_HOST) {

                memberApprovedTime =
                    currentTime;

                memberLastTime =
                    currentTime;

            }


            /*
             * Synchronize exact timestamp.
             */

            if (
                Math.abs(
                    moviePlayer.currentTime -
                    currentTime
                ) > 0.05
            ) {

                moviePlayer.currentTime =
                    currentTime;

            }


            await moviePlayer.play();

            updateMemberPlayPauseButton();

            console.log(
                "MEMBER PLAY SYNCHRONIZED:",
                currentTime
            );

        } catch (error) {

            console.error(
                "Member-play synchronization error:",
                error
            );

        } finally {

            applyingRemotePlayback =
                false;

        }

    }
);


/*
 * =========================================================
 * MEMBER PAUSE RECEIVED
 * =========================================================
 */

socket.on(
    "movie-member-pause",
    (data) => {

        if (!data) {

            return;

        }

        const currentTime =
            Number(
                data.currentTime
            );

        if (
            !Number.isFinite(
                currentTime
            )
        ) {

            return;

        }

        applyingRemotePlayback =
            true;

        roomPlaying =
            false;

        lastServerTime =
            currentTime;


        if (!IS_HOST) {

            memberApprovedTime =
                currentTime;

            memberLastTime =
                currentTime;

        }


        moviePlayer.currentTime =
            currentTime;

        moviePlayer.pause();

        updateMemberPlayPauseButton();

        applyingRemotePlayback =
            false;

        console.log(
            "MEMBER PAUSE SYNCHRONIZED:",
            currentTime
        );

    }
);


/*
 * =========================================================
 * LATE JOIN SYNCHRONIZATION
 * =========================================================
 *
 * The server should send:
 *
 * movie-state
 *
 * when a new member joins.
 *
 * =========================================================
 */

socket.on(
    "movie-state",
    async (data) => {

        if (!data) {

            return;

        }

        const currentTime =
            Number(
                data.currentTime
            );

        const isPlaying =
            Boolean(
                data.isPlaying
            );

        if (
            !Number.isFinite(
                currentTime
            )
        ) {

            return;

        }

        try {

            applyingRemotePlayback =
                true;

            lastServerTime =
                currentTime;

            roomPlaying =
                isPlaying;

            videoHasStarted =
                currentTime > 0;


            if (!IS_HOST) {

                memberApprovedTime =
                    currentTime;

                memberLastTime =
                    currentTime;

            }


            moviePlayer.currentTime =
                currentTime;


            if (isPlaying) {

                await moviePlayer.play();

            }

            else {

                moviePlayer.pause();

            }

            updateMemberPlayPauseButton();

            console.log(
                "LATE JOIN MOVIE STATE:",
                currentTime,
                isPlaying
            );

        } catch (error) {

            console.error(
                "Late join movie synchronization error:",
                error
            );

        } finally {

            applyingRemotePlayback =
                false;

        }

    }
);


/*
 * =========================================================
 * PERIODIC MEMBER SYNCHRONIZATION
 * =========================================================
 *
 * This does NOT seek the member continuously.
 *
 * It only corrects meaningful drift from the
 * server-approved timestamp when the room is playing.
 *
 * The server remains the source of truth for
 * play/pause/seek events.
 *
 * =========================================================
 */

setInterval(
    () => {

        if (
            !moviePlayer ||
            IS_HOST ||
            !roomPlaying ||
            applyingRemotePlayback
        ) {

            return;

        }

        /*
         * We deliberately do not constantly force
         * currentTime because that causes the video
         * to repeatedly jump/rebuffer.
         */

        const difference =
            Math.abs(
                moviePlayer.currentTime -
                memberApprovedTime
            );

        /*
         * Only correct large unexpected jumps.
         */

        if (
            difference > 2
        ) {

            applyingRemotePlayback =
                true;

            moviePlayer.currentTime =
                memberApprovedTime;

            applyingRemotePlayback =
                false;

        }

    },
    1000
);


/*
 * =========================================================
 * DISABLE MEMBER PROGRESS / SEEKING
 * =========================================================
 */

if (
    moviePlayer &&
    !IS_HOST
) {

    /*
     * Make absolutely sure native controls
     * stay disabled.
     */

    moviePlayer.controls =
        false;


    /*
     * Prevent keyboard focus controls.
     */

    moviePlayer.tabIndex =
        -1;


    /*
     * Prevent dragging.
     */

    moviePlayer.addEventListener(
        "dragstart",
        (event) => {

            event.preventDefault();

        }
    );


    /*
     * Protect against programmatic seeking
     * caused by user interaction.
     */

    moviePlayer.addEventListener(
        "ratechange",
        () => {

            if (
                moviePlayer.playbackRate !== 1
            ) {

                moviePlayer.playbackRate =
                    1;

            }

        }
    );

}


/*
 * =========================================================
 * UPDATE MEMBER UI WHEN FULLSCREEN CHANGES
 * =========================================================
 */

document.addEventListener(
    "fullscreenchange",
    () => {

        if (
            !memberFullscreenButton
        ) {

            return;

        }

        if (
            document.fullscreenElement
        ) {

            memberFullscreenButton.textContent =
                "⛶ Exit Fullscreen";

        }

        else {

            memberFullscreenButton.textContent =
                "⛶ Fullscreen";

        }

    }
);


/*
 * =========================================================
 * CLEANUP
 * =========================================================
 */

window.addEventListener(
    "beforeunload",
    () => {

        if (localStream) {

            localStream
                .getTracks()
                .forEach(
                    (track) => {

                        track.stop();

                    }
                );

        }

        Object.values(
            peerConnections
        ).forEach(
            (connection) => {

                try {

                    connection.close();

                } catch (error) {

                    console.error(
                        error
                    );

                }

            }
        );

    }
);


/*
 * =========================================================
 * INITIAL UI
 * =========================================================
 */

if (
    !IS_HOST
) {

    updateMemberPlayPauseButton();

    console.log(
        "CineSync MEMBER controls initialized."
    );

}

else {

    console.log(
        "CineSync HOST controls initialized."
    );

}