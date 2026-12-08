// const socket = io();

// const nicknameInput = document.getElementById("nicknameInput");
// const roomInput = document.getElementById("roomInput");
// const joinBtn = document.getElementById("joinBtn");
// const videoGrid = document.getElementById("videoGrid");

// const chatMessages = document.getElementById("chatMessages");
// const chatInput = document.getElementById("chatInput");
// const sendBtn = document.getElementById("sendBtn");

// let roomId;
// let nickname;
// let localStream;

// const peers = {};
// const peerNicknames = {};
// const pendingCandidates = {};

// const iceServers = {
//   iceServers: [
//     {
//       urls: "stun:stun.l.google.com:19302",
//     },
//   ],
// };

// const SHOULDER_SCORE_STANDARD = 80;
// const SHOULDER_CHECK_INTERVAL = 5000;
// const SHOULDER_BAD_LIMIT = 6;

// let shoulderBadCount = 0;
// let lastShoulderCheckTime = 0;

// joinBtn.addEventListener("click", async () => {
//   nickname = nicknameInput.value.trim();
//   roomId = roomInput.value.trim();

//   if (!nickname) {
//     alert("닉네임을 입력하세요.");
//     return;
//   }

//   if (!roomId) {
//     alert("방 이름을 입력하세요.");
//     return;
//   }

//   await startLocalVideo();

//   socket.emit("join-room", {
//     roomId,
//     nickname,
//   });

//   joinBtn.disabled = true;
//   nicknameInput.disabled = true;
//   roomInput.disabled = true;

//   chatInput.disabled = false;
//   sendBtn.disabled = false;

//   addSystemMessage(`${nickname}님으로 입장했습니다.`);
// });

// sendBtn.addEventListener("click", sendChatMessage);

// chatInput.addEventListener("keydown", (event) => {
//   if (event.key === "Enter") {
//     sendChatMessage();
//   }
// });

// function sendChatMessage() {
//   const message = chatInput.value.trim();

//   if (!message) {
//     return;
//   }

//   socket.emit("chat-message", {
//     roomId,
//     nickname,
//     message,
//   });

//   chatInput.value = "";
// }

// socket.on("chat-message", ({ nickname: senderName, message, time }) => {
//   const isMine = senderName === nickname;

//   addChatMessage(senderName, message, time, isMine);
// });

// socket.on("system-message", ({ message }) => {
//   addSystemMessage(message);
// });

// function addChatMessage(senderName, message, time, isMine) {
//   const messageBox = document.createElement("div");

//   messageBox.className = isMine
//     ? "chat-message my-message"
//     : "chat-message other-message";

//   const nameLine = document.createElement("div");

//   const nameSpan = document.createElement("span");
//   nameSpan.className = "name";
//   nameSpan.textContent = senderName;

//   const timeSpan = document.createElement("span");
//   timeSpan.className = "time";
//   timeSpan.textContent = time;

//   nameLine.appendChild(nameSpan);
//   nameLine.appendChild(timeSpan);

//   const textDiv = document.createElement("div");
//   textDiv.className = "text";
//   textDiv.textContent = message;

//   messageBox.appendChild(nameLine);
//   messageBox.appendChild(textDiv);

//   chatMessages.appendChild(messageBox);

//   chatMessages.scrollTop = chatMessages.scrollHeight;
// }

// function addSystemMessage(message) {
//   const div = document.createElement("div");

//   div.className = "system-message";
//   div.textContent = message;

//   chatMessages.appendChild(div);
//   chatMessages.scrollTop = chatMessages.scrollHeight;
// }

// async function startLocalVideo() {
//   try {
//     localStream = await navigator.mediaDevices.getUserMedia({
//       video: true,
//       audio: true,
//     });

//     const localVideo = createVideoElement("local-video");
//     const localCanvas = createCanvasElement("local-canvas");

//     addVideoCard(`${nickname} (나)`, localVideo, localCanvas, "local");

//     localVideo.srcObject = localStream;

//     await localVideo.play();

//     startPoseDetection(localVideo, localCanvas, true);
//   } catch (error) {
//     console.error("카메라/마이크 접근 실패:", error);
//     alert("카메라 또는 마이크 권한을 허용해주세요.");
//   }
// }

// function createPeerConnection(targetId, targetNickname) {
//   if (peers[targetId]) {
//     return peers[targetId];
//   }

//   console.log("PeerConnection 생성:", targetNickname, targetId);

//   peerNicknames[targetId] = targetNickname;

//   const peerConnection = new RTCPeerConnection(iceServers);
//   peers[targetId] = peerConnection;

//   localStream.getTracks().forEach((track) => {
//     peerConnection.addTrack(track, localStream);
//   });

//   peerConnection.onicecandidate = (event) => {
//     if (event.candidate) {
//       socket.emit("ice-candidate", {
//         targetId,
//         candidate: event.candidate,
//       });
//     }
//   };

//   peerConnection.onconnectionstatechange = () => {
//     console.log(
//       "연결 상태:",
//       targetNickname,
//       peerConnection.connectionState
//     );
//   };

//   peerConnection.oniceconnectionstatechange = () => {
//     console.log(
//       "ICE 연결 상태:",
//       targetNickname,
//       peerConnection.iceConnectionState
//     );
//   };

//   peerConnection.ontrack = (event) => {
//     console.log("상대방 영상 도착:", targetNickname, targetId);

//     const remoteStream = event.streams[0];

//     if (document.getElementById(`video-${targetId}`)) {
//       return;
//     }

//     const remoteVideo = createVideoElement(`video-${targetId}`);
//     const remoteCanvas = createCanvasElement(`canvas-${targetId}`);

//     addVideoCard(
//       peerNicknames[targetId] || targetNickname || "상대방",
//       remoteVideo,
//       remoteCanvas,
//       targetId
//     );

//     remoteVideo.srcObject = remoteStream;

//     remoteVideo.onloadedmetadata = async () => {
//       console.log("상대방 video metadata 로드:", targetNickname);

//       await remoteVideo.play();

//       startPoseDetection(remoteVideo, remoteCanvas, false);
//     };
//   };

//   return peerConnection;
// }

// socket.on("existing-users", async (users) => {
//   console.log("기존 사용자 목록:", users);

//   for (const user of users) {
//     console.log("offer 보낼 대상:", user.nickname, user.id);

//     const peerConnection = createPeerConnection(user.id, user.nickname);

//     const offer = await peerConnection.createOffer();
//     await peerConnection.setLocalDescription(offer);

//     socket.emit("offer", {
//       targetId: user.id,
//       offer,
//     });
//   }
// });

// socket.on("user-joined", ({ id, nickname }) => {
//   console.log("새 사용자 입장:", nickname, id);

//   peerNicknames[id] = nickname;
// });

// socket.on("offer", async ({ senderId, senderNickname, offer }) => {
//   console.log("offer 받음:", senderNickname, senderId);

//   const peerConnection = createPeerConnection(senderId, senderNickname);

//   await peerConnection.setRemoteDescription(offer);

//   await addPendingCandidates(senderId);

//   const answer = await peerConnection.createAnswer();
//   await peerConnection.setLocalDescription(answer);

//   console.log("answer 전송:", senderNickname);

//   socket.emit("answer", {
//     targetId: senderId,
//     answer,
//   });
// });

// socket.on("answer", async ({ senderId, answer }) => {
//   console.log("answer 받음:", senderId);

//   const peerConnection = peers[senderId];

//   if (!peerConnection) {
//     console.warn("answer를 받을 peerConnection 없음:", senderId);
//     return;
//   }

//   await peerConnection.setRemoteDescription(answer);

//   await addPendingCandidates(senderId);
// });

// socket.on("ice-candidate", async ({ senderId, candidate }) => {
//   console.log("ICE candidate 받음:", senderId);

//   const peerConnection = peers[senderId];

//   if (!peerConnection) {
//     console.warn("ICE candidate를 받을 peerConnection 없음:", senderId);
//     return;
//   }

//   if (!peerConnection.remoteDescription) {
//     console.log("remoteDescription 전이라 ICE candidate 임시 저장:", senderId);

//     if (!pendingCandidates[senderId]) {
//       pendingCandidates[senderId] = [];
//     }

//     pendingCandidates[senderId].push(candidate);
//     return;
//   }

//   try {
//     await peerConnection.addIceCandidate(candidate);
//   } catch (error) {
//     console.error("ICE candidate 추가 실패:", error);
//   }
// });

// async function addPendingCandidates(senderId) {
//   const peerConnection = peers[senderId];

//   if (!peerConnection) {
//     return;
//   }

//   const candidates = pendingCandidates[senderId];

//   if (!candidates || candidates.length === 0) {
//     return;
//   }

//   console.log("임시 저장 ICE candidate 추가:", senderId, candidates.length);

//   for (const candidate of candidates) {
//     try {
//       await peerConnection.addIceCandidate(candidate);
//     } catch (error) {
//       console.error("임시 ICE candidate 추가 실패:", error);
//     }
//   }

//   delete pendingCandidates[senderId];
// }

// socket.on("user-left", (userId) => {
//   console.log("사용자 퇴장:", userId);

//   if (peers[userId]) {
//     peers[userId].close();
//     delete peers[userId];
//   }

//   delete peerNicknames[userId];
//   delete pendingCandidates[userId];

//   const card = document.getElementById(`card-${userId}`);

//   if (card) {
//     card.remove();
//   }
// });

// function createVideoElement(id) {
//   const video = document.createElement("video");

//   video.id = id;
//   video.autoplay = true;
//   video.playsInline = true;

//   if (id === "local-video") {
//     video.muted = true;
//   }

//   return video;
// }

// function createCanvasElement(id) {
//   const canvas = document.createElement("canvas");

//   canvas.id = id;
//   canvas.width = 420;
//   canvas.height = 320;

//   return canvas;
// }

// function addVideoCard(title, video, canvas, userId) {
//   const card = document.createElement("div");

//   card.className = "video-card";
//   card.id = `card-${userId}`;

//   const h3 = document.createElement("h3");
//   h3.textContent = title;

//   const wrapper = document.createElement("div");
//   wrapper.className = "video-wrapper";

//   wrapper.appendChild(video);
//   wrapper.appendChild(canvas);

//   card.appendChild(h3);
//   card.appendChild(wrapper);

//   videoGrid.appendChild(card);
// }

// function startPoseDetection(videoElement, canvasElement, isLocalUser) {
//   const ctx = canvasElement.getContext("2d");

//   const pose = new Pose({
//     locateFile: (file) => {
//       return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
//     },
//   });

//   pose.setOptions({
//     modelComplexity: 1,
//     smoothLandmarks: true,
//     enableSegmentation: false,
//     smoothSegmentation: false,
//     minDetectionConfidence: 0.5,
//     minTrackingConfidence: 0.5,
//   });

//   pose.onResults((results) => {
//     drawPoseResults(results, canvasElement, ctx, isLocalUser);
//   });

//   let lastDetectTime = 0;

//   async function detect() {
//     const now = Date.now();

//     if (
//       now - lastDetectTime > 100 &&
//       videoElement.readyState >= 2 &&
//       !videoElement.paused &&
//       !videoElement.ended
//     ) {
//       lastDetectTime = now;

//       try {
//         await pose.send({
//           image: videoElement,
//         });
//       } catch (error) {
//         console.error("MediaPipe 분석 오류:", error);
//       }
//     }

//     requestAnimationFrame(detect);
//   }

//   detect();
// }

// function getBodyOnlyConnections() {
//   return POSE_CONNECTIONS.filter(([start, end]) => {
//     return start >= 11 && end >= 11;
//   });
// }

// function getBodyOnlyLandmarks(landmarks) {
//   return landmarks.filter((_, index) => index >= 11);
// }

// function drawPoseResults(results, canvas, ctx, isLocalUser) {
//   ctx.save();

//   ctx.clearRect(0, 0, canvas.width, canvas.height);

//   ctx.drawImage(
//     results.image,
//     0,
//     0,
//     canvas.width,
//     canvas.height
//   );

//   if (results.poseLandmarks) {
//     const bodyOnlyConnections = getBodyOnlyConnections();
//     const bodyOnlyLandmarks = getBodyOnlyLandmarks(results.poseLandmarks);

//     drawConnectors(
//       ctx,
//       results.poseLandmarks,
//       bodyOnlyConnections,
//       {
//         color: "#00ff00",
//         lineWidth: 3,
//       }
//     );

//     drawLandmarks(
//       ctx,
//       bodyOnlyLandmarks,
//       {
//         color: "#ff0000",
//         lineWidth: 2,
//       }
//     );

//     if (isLocalUser) {
//       checkShoulderScore(results.poseLandmarks);
//     }
//   }

//   ctx.restore();
// }

// function checkShoulderScore(landmarks) {
//   const now = Date.now();

//   if (now - lastShoulderCheckTime < SHOULDER_CHECK_INTERVAL) {
//     return;
//   }

//   lastShoulderCheckTime = now;

//   const leftShoulder = landmarks[11];
//   const rightShoulder = landmarks[12];

//   if (!leftShoulder || !rightShoulder) {
//     return;
//   }

//   if (
//     leftShoulder.visibility < 0.5 ||
//     rightShoulder.visibility < 0.5
//   ) {
//     console.log("어깨 인식 불안정 - 점수 계산 제외");
//     return;
//   }

//   const shoulderDiff = Math.abs(leftShoulder.y - rightShoulder.y);

//   const shoulderScore = Math.max(
//     0,
//     Math.round(100 - shoulderDiff * 1000)
//   );

//   console.log("어깨 점수:", shoulderScore);

//   if (shoulderScore < SHOULDER_SCORE_STANDARD) {
//     shoulderBadCount++;

//     console.log(
//       `기준 점수 미만: ${shoulderBadCount}/${SHOULDER_BAD_LIMIT}`
//     );

//     if (shoulderBadCount >= SHOULDER_BAD_LIMIT) {
//       alert("자세를 바르게해주세요");
//       shoulderBadCount = 0;
//     }
//   } else {
//     shoulderBadCount = 0;
//     console.log("자세 양호 - 누적 횟수 초기화");
//   }
// }