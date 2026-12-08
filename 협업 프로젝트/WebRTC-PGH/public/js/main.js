// 메인

AppState.socket = io();

// HTML에서 사용자가 입력하거나 누르는 요소를 가져옵니다.
const nicknameInput = document.getElementById("nicknameInput");
const roomInput = document.getElementById("roomInput");
const joinBtn = document.getElementById("joinBtn");

// WebRTC 시그널링 이벤트와 채팅 이벤트를 미리 등록합니다.
initWebRTCEvents();
initChatEvents();

// 입장 버튼을 누르면 카메라를 켜고, 방에 참가하고, 채팅을 활성화합니다.
joinBtn.addEventListener("click", async () => {
  const nickname = nicknameInput.value.trim();
  const roomId = roomInput.value.trim();

  // 닉네임 없이 입장하지 못하게 막습니다.
  if (!nickname) {
    alert("닉네임을 입력하세요.");
    return;
  }

  // 방 이름 없이 입장하지 못하게 막습니다.
  if (!roomId) {
    alert("방 이름을 입력하세요.");
    return;
  }

  // 다른 파일에서도 사용할 수 있도록 입력값을 전역 상태에 저장합니다.
  AppState.nickname = nickname;
  AppState.roomId = roomId;

  // 내 카메라/마이크를 켜고, 내 화면에만 MediaPipe를 적용합니다.
  await startLocalVideo();

  // 서버에 방 입장을 알리면 서버가 기존 사용자 목록을 보내줍니다.
  AppState.socket.emit("join-room", {
    roomId: AppState.roomId,
    nickname: AppState.nickname,
  });

  // 중복 입장을 막기 위해 입장 관련 입력을 비활성화합니다.
  joinBtn.disabled = true;
  nicknameInput.disabled = true;
  roomInput.disabled = true;

  // 방에 들어간 뒤부터 채팅 입력을 허용합니다.
  enableChat();

  addSystemMessage(`${AppState.nickname}님으로 입장했습니다.`);
});
