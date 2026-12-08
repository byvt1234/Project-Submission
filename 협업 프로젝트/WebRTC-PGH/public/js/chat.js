function initChatEvents() {
  // 채팅 입력창과 전송 버튼에 이벤트를 연결합니다.
  console.log("chat.js 초기화됨");

  const chatInput = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");

  console.log("chatInput:", chatInput);
  console.log("sendBtn:", sendBtn);

  // 전송 버튼 클릭 시 현재 입력값을 서버로 보냅니다.
  sendBtn.addEventListener("click", () => {
    console.log("전송 버튼 클릭됨");
    sendChatMessage();
  });

  // Enter 키로도 메시지를 보낼 수 있게 합니다.
  chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      console.log("엔터 입력됨");
      sendChatMessage();
    }
  });

  // 서버가 방 전체에 뿌린 채팅 메시지를 받아 화면에 추가합니다.
  AppState.socket.on("chat-message", ({ nickname, message, time }) => {
    console.log("채팅 메시지 받음:", nickname, message, time);

    // 닉네임이 내 닉네임과 같으면 내 메시지 스타일로 표시합니다.
    const isMine = nickname === AppState.nickname;

    addChatMessage(nickname, message, time, isMine);
  });

  // 입장/퇴장 같은 시스템 메시지를 받아 화면에 추가합니다.
  AppState.socket.on("system-message", ({ message }) => {
    console.log("시스템 메시지 받음:", message);

    addSystemMessage(message);
  });
}

function sendChatMessage() {
  // 입력창 값을 읽어서 비어 있지 않을 때만 서버로 전송합니다.
  const chatInput = document.getElementById("chatInput");
  const message = chatInput.value.trim();

  console.log("보내려는 메시지:", message);
  console.log("현재 방:", AppState.roomId);
  console.log("현재 닉네임:", AppState.nickname);

  // 공백만 입력된 메시지는 보내지 않습니다.
  if (!message) {
    return;
  }

  // 방에 들어가기 전에는 채팅을 보낼 수 없습니다.
  if (!AppState.roomId || !AppState.nickname) {
    alert("방 입장 후 채팅할 수 있습니다.");
    return;
  }

  // 서버에 메시지를 보내면 서버가 같은 방 사용자 모두에게 다시 전달합니다.
  AppState.socket.emit("chat-message", {
    roomId: AppState.roomId,
    nickname: AppState.nickname,
    message,
  });

  console.log("chat-message emit 완료");

  // 전송 후 입력창을 비웁니다.
  chatInput.value = "";
}

function enableChat() {
  // 방에 입장한 뒤 채팅 입력창과 버튼을 활성화합니다.
  const chatInput = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");

  chatInput.disabled = false;
  sendBtn.disabled = false;
}
