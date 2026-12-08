// 여러 파일에서 같이 써야하는 상태값

const AppState = {
  // Socket.IO 연결 객체입니다. main.js에서 io()로 생성합니다.
  socket: null,

  // 현재 접속한 방 이름과 사용자 닉네임입니다.
  roomId: "",
  nickname: "",

  // 내 카메라/마이크 스트림입니다. WebRTC로 상대방에게도 전송됩니다.
  localStream: null,

  // 상대방 socket id를 key로 보관하는 RTCPeerConnection 목록입니다.
  peers: {},

  // 상대방 socket id와 닉네임을 연결해서 화면 제목에 사용합니다.
  peerNicknames: {},

  // remoteDescription 설정 전에 도착한 ICE candidate를 잠시 보관합니다.
  pendingCandidates: {},

  // 자세 점수 경고를 위한 누적 카운트와 마지막 검사 시각입니다.
  shoulderBadCount: 0,
  lastShoulderCheckTime: 0,
};
