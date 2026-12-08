// 화면을 만드는 코드

function createVideoElement(id) {
  // 실제 영상 데이터를 담는 video 태그를 만듭니다.
  // 화면에는 canvas를 보여주기 때문에 CSS에서 video는 숨겨져 있습니다.
  const video = document.createElement("video");

  video.id = id;
  video.autoplay = true;
  video.playsInline = true;

  // 내 영상은 내 스피커로 다시 들리면 하울링이 생길 수 있어서 음소거합니다.
  if (id === "local-video") {
    video.muted = true;
  }

  return video;
}

function createCanvasElement(id) {
  // video 화면을 그려서 사용자에게 보여줄 canvas를 만듭니다.
  const canvas = document.createElement("canvas");

  canvas.id = id;
  canvas.width = CONFIG.canvas.width;
  canvas.height = CONFIG.canvas.height;

  return canvas;
}

function addVideoCard(title, video, canvas, userId) {
  // 한 명의 사용자 화면을 카드 형태로 videoGrid 영역에 추가합니다.
  const videoGrid = document.getElementById("videoGrid");

  const card = document.createElement("div");
  card.className = "video-card";
  card.id = `card-${userId}`;

  const h3 = document.createElement("h3");
  h3.textContent = title;

  const wrapper = document.createElement("div");
  wrapper.className = "video-wrapper";

  // video는 원본 스트림 보관용, canvas는 실제 화면 표시용입니다.
  wrapper.appendChild(video);
  wrapper.appendChild(canvas);

  card.appendChild(h3);
  card.appendChild(wrapper);

  videoGrid.appendChild(card);
}

function removeVideoCard(userId) {
  // 사용자가 방을 나가면 해당 사용자의 영상 카드를 제거합니다.
  const card = document.getElementById(`card-${userId}`);

  if (card) {
    card.remove();
  }
}

function addChatMessage(senderName, message, time, isMine) {
  // 채팅 메시지를 내 메시지와 상대 메시지 스타일로 나누어 화면에 추가합니다.
  const chatMessages = document.getElementById("chatMessages");

  const messageBox = document.createElement("div");

  // 내가 보낸 메시지는 오른쪽, 상대방 메시지는 왼쪽 스타일을 적용합니다.
  messageBox.className = isMine
    ? "chat-message my-message"
    : "chat-message other-message";

  const nameLine = document.createElement("div");

  const nameSpan = document.createElement("span");
  nameSpan.className = "name";
  nameSpan.textContent = senderName;

  const timeSpan = document.createElement("span");
  timeSpan.className = "time";
  timeSpan.textContent = time;

  nameLine.appendChild(nameSpan);
  nameLine.appendChild(timeSpan);

  const textDiv = document.createElement("div");
  textDiv.className = "text";
  textDiv.textContent = message;

  messageBox.appendChild(nameLine);
  messageBox.appendChild(textDiv);

  chatMessages.appendChild(messageBox);
  // 새 메시지가 들어오면 스크롤을 가장 아래로 내립니다.
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addSystemMessage(message) {
  // 입장/퇴장 같은 안내 메시지를 채팅창 가운데에 표시합니다.
  const chatMessages = document.getElementById("chatMessages");

  const div = document.createElement("div");
  div.className = "system-message";
  div.textContent = message;

  chatMessages.appendChild(div);
  // 시스템 메시지가 추가되어도 최신 메시지가 보이도록 아래로 이동합니다.
  chatMessages.scrollTop = chatMessages.scrollHeight;
}
