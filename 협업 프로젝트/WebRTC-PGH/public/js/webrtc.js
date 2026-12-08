// WebRTC

async function startLocalVideo() {
  try {
    // 브라우저에 카메라와 마이크 권한을 요청하고 내 미디어 스트림을 가져옵니다.
    AppState.localStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });

    // 내 영상을 담을 video와 실제 화면에 표시할 canvas를 만듭니다.
    const localVideo = createVideoElement("local-video");
    const localCanvas = createCanvasElement("local-canvas");

    // 내 화면 카드를 먼저 추가합니다.
    addVideoCard(
      `${AppState.nickname} (나)`,
      localVideo,
      localCanvas,
      "local"
    );

    // 가져온 카메라/마이크 스트림을 video 태그에 연결합니다.
    localVideo.srcObject = AppState.localStream;

    // video가 재생되어야 canvas나 MediaPipe가 프레임을 읽을 수 있습니다.
    await localVideo.play();
    // 상대방 화면에도 MediaPipe를 적용하는 부분
    // MediaPipe는 내 화면에만 적용합니다. 상대방 화면은 drawVideoOnly로 영상만 그립니다.
    startPoseDetection(localVideo, localCanvas, true);
  } catch (error) {
    console.error("카메라/마이크 접근 실패:", error);
    alert("카메라 또는 마이크 권한을 허용해주세요.");
  }
}

function createPeerConnection(targetId, targetNickname) {
  // 이미 연결 객체가 있으면 새로 만들지 않고 기존 연결을 재사용합니다.
  if (AppState.peers[targetId]) {
    return AppState.peers[targetId];
  }

  console.log("PeerConnection 생성:", targetNickname, targetId);

  AppState.peerNicknames[targetId] = targetNickname;

  // 상대방 한 명과 연결하기 위한 WebRTC PeerConnection을 생성합니다.
  const peerConnection = new RTCPeerConnection(CONFIG.iceServers);
  AppState.peers[targetId] = peerConnection;

  // 내 카메라/마이크 트랙을 연결에 추가해야 상대방에게 내 영상과 음성이 전달됩니다.
  AppState.localStream.getTracks().forEach((track) => {
    peerConnection.addTrack(track, AppState.localStream);
  });

  // ICE candidate는 실제 네트워크 연결 경로 후보입니다. 서버를 통해 상대방에게 전달합니다.
  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      AppState.socket.emit("ice-candidate", {
        targetId,
        candidate: event.candidate,
      });
    }
  };

  // 연결 상태를 콘솔에 남겨 디버깅할 수 있게 합니다.
  peerConnection.onconnectionstatechange = () => {
    console.log(
      "연결 상태:",
      targetNickname,
      peerConnection.connectionState
    );
  };

  // ICE 연결 상태도 따로 확인하면 네트워크 문제를 찾기 쉽습니다.
  peerConnection.oniceconnectionstatechange = () => {
    console.log(
      "ICE 연결 상태:",
      targetNickname,
      peerConnection.iceConnectionState
    );
  };

  // 상대방의 미디어 트랙이 도착하면 원격 영상 카드를 만들고 화면에 표시합니다.
  peerConnection.ontrack = (event) => {
    console.log("상대방 영상 도착:", targetNickname, targetId);

    const remoteStream = event.streams[0];

    // 같은 상대방 영상 카드가 이미 있으면 중복 생성하지 않습니다.
    if (document.getElementById(`video-${targetId}`)) {
      return;
    }

    // 상대방 영상도 video에 스트림을 넣고 canvas에 그리는 구조를 사용합니다.
    const remoteVideo = createVideoElement(`video-${targetId}`);
    const remoteCanvas = createCanvasElement(`canvas-${targetId}`);

    addVideoCard(
      AppState.peerNicknames[targetId] || targetNickname || "상대방",
      remoteVideo,
      remoteCanvas,
      targetId
    );

    // 상대방에게서 받은 스트림을 원격 video 태그에 연결합니다.
    remoteVideo.srcObject = remoteStream;

    // 원격 영상 메타데이터가 준비된 뒤 재생하고 canvas에 영상만 그립니다.
    remoteVideo.onloadedmetadata = async () => {
      await remoteVideo.play();
      drawVideoOnly(remoteVideo, remoteCanvas);
    };
  };

  return peerConnection;
}

function initWebRTCEvents() {
  // 내가 방에 들어갔을 때 이미 있던 사용자 목록을 받습니다.
  AppState.socket.on("existing-users", async (users) => {
    console.log("기존 사용자 목록:", users);

    // 기존 사용자 각각에게 offer를 보내 연결을 시작합니다.
    for (const user of users) {
      const peerConnection = createPeerConnection(user.id, user.nickname);

      // offer는 "나와 이런 방식으로 연결하자"는 WebRTC 연결 제안입니다.
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      AppState.socket.emit("offer", {
        targetId: user.id,
        offer,
      });
    }
  });

  // 새 사용자가 들어오면 닉네임을 저장해두고, 실제 연결은 offer를 받을 때 만듭니다.
  AppState.socket.on("user-joined", ({ id, nickname }) => {
    console.log("새 사용자 입장:", nickname, id);
    AppState.peerNicknames[id] = nickname;
  });

  // 상대방의 offer를 받으면 remoteDescription으로 저장하고 answer를 만들어 돌려줍니다.
  AppState.socket.on("offer", async ({ senderId, senderNickname, offer }) => {
    console.log("offer 받음:", senderNickname, senderId);

    const peerConnection = createPeerConnection(senderId, senderNickname);

    await peerConnection.setRemoteDescription(offer);

    // offer보다 먼저 도착해 대기 중이던 ICE candidate가 있으면 여기서 추가합니다.
    await addPendingCandidates(senderId);

    // answer는 상대방의 offer에 대한 수락 응답입니다.
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    AppState.socket.emit("answer", {
      targetId: senderId,
      answer,
    });
  });

  // 내가 보낸 offer에 대한 상대방의 answer를 받으면 연결 설정을 마무리합니다.
  AppState.socket.on("answer", async ({ senderId, answer }) => {
    console.log("answer 받음:", senderId);

    const peerConnection = AppState.peers[senderId];

    if (!peerConnection) {
      console.warn("answer를 받을 peerConnection 없음:", senderId);
      return;
    }

    await peerConnection.setRemoteDescription(answer);

    // answer보다 먼저 도착해 대기 중이던 ICE candidate가 있으면 추가합니다.
    await addPendingCandidates(senderId);
  });

  // 상대방에게서 네트워크 연결 후보가 도착하면 PeerConnection에 추가합니다.
  AppState.socket.on("ice-candidate", async ({ senderId, candidate }) => {
    console.log("ICE candidate 받음:", senderId);

    const peerConnection = AppState.peers[senderId];

    if (!peerConnection) {
      console.warn("ICE candidate를 받을 peerConnection 없음:", senderId);
      return;
    }

    // remoteDescription 설정 전에는 candidate를 바로 추가할 수 없어 잠시 저장합니다.
    if (!peerConnection.remoteDescription) {
      if (!AppState.pendingCandidates[senderId]) {
        AppState.pendingCandidates[senderId] = [];
      }

      AppState.pendingCandidates[senderId].push(candidate);
      return;
    }

    try {
      // remoteDescription이 준비된 뒤에는 candidate를 즉시 추가합니다.
      await peerConnection.addIceCandidate(candidate);
    } catch (error) {
      console.error("ICE candidate 추가 실패:", error);
    }
  });

  // 상대방이 나가면 연결을 닫고 화면에서 해당 영상 카드를 제거합니다.
  AppState.socket.on("user-left", (userId) => {
    console.log("사용자 퇴장:", userId);

    if (AppState.peers[userId]) {
      AppState.peers[userId].close();
      delete AppState.peers[userId];
    }

    delete AppState.peerNicknames[userId];
    delete AppState.pendingCandidates[userId];

    removeVideoCard(userId);
  });
}

async function addPendingCandidates(senderId) {
  // remoteDescription이 준비되기 전에 도착했던 ICE candidate들을 나중에 한 번에 추가합니다.
  const peerConnection = AppState.peers[senderId];

  if (!peerConnection) {
    return;
  }

  const candidates = AppState.pendingCandidates[senderId];

  if (!candidates || candidates.length === 0) {
    return;
  }

  // 저장된 candidate를 순서대로 PeerConnection에 넣습니다.
  for (const candidate of candidates) {
    try {
      await peerConnection.addIceCandidate(candidate);
    } catch (error) {
      console.error("임시 ICE candidate 추가 실패:", error);
    }
  }

  // 모두 처리한 뒤에는 중복 추가를 막기 위해 대기 목록을 비웁니다.
  delete AppState.pendingCandidates[senderId];
}
