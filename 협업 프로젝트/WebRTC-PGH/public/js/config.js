// 설정값
// STUN서버, 어깨 점수 기준 같은 설정값

const CONFIG = {
  // WebRTC가 서로의 네트워크 위치를 찾을 때 사용하는 STUN 서버입니다.
  iceServers: {
    iceServers: [
      {
        urls: "stun:stun.l.google.com:19302",
      },
    ],
  },

  // 어깨 기울기를 기준으로 자세가 나쁜지 판단할 때 사용하는 기준값입니다.
  shoulder: {
    // 이 점수보다 낮으면 자세가 좋지 않다고 판단합니다.
    scoreStandard: 80,
    // 너무 자주 검사하지 않도록 몇 ms마다 한 번씩 검사할지 정합니다.
    checkInterval: 5000,
    // 기준 점수 미만이 몇 번 누적되면 알림을 띄울지 정합니다.
    badLimit: 6,
  },

  // video를 직접 보여주지 않고 canvas에 그려서 보여주기 때문에 canvas 크기를 고정합니다.
  canvas: {
    width: 420,
    height: 320,
  },
};
