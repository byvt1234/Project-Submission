// mediapipe 관련 코드

function startPoseDetection(videoElement, canvasElement, isLocalUser) {
  // canvas에 영상과 자세 랜드마크를 그리기 위한 2D 컨텍스트입니다.
  const ctx = canvasElement.getContext("2d");

  // MediaPipe Pose 객체를 만들고 필요한 파일은 CDN에서 불러오게 설정합니다.
  const pose = new Pose({
    locateFile: (file) => {
      return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
    },
  });

  // 자세 인식 정확도와 추적 옵션을 설정합니다.
  pose.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    enableSegmentation: false,
    smoothSegmentation: false,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  // MediaPipe가 분석 결과를 돌려주면 canvas에 결과를 그립니다.
  pose.onResults((results) => {
    drawPoseResults(results, canvasElement, ctx, isLocalUser);
  });

  // 매 프레임마다 분석하면 무거우므로 마지막 분석 시간을 저장해 간격을 둡니다.
  let lastDetectTime = 0;

  async function detect() {
    // requestAnimationFrame으로 계속 호출되며 video 프레임을 MediaPipe에 보냅니다.
    const now = Date.now();

    // video가 재생 중이고 분석 간격이 지났을 때만 MediaPipe 분석을 실행합니다.
    if (
      now - lastDetectTime > 100 &&
      videoElement.readyState >= 2 &&
      !videoElement.paused &&
      !videoElement.ended
    ) {
      lastDetectTime = now;

      try {
        // 현재 video 프레임 한 장을 MediaPipe에 전달합니다.
        await pose.send({
          image: videoElement,
        });
      } catch (error) {
        console.error("MediaPipe 분석 오류:", error);
      }
    }

    // 다음 브라우저 렌더링 타이밍에 다시 분석 루프를 실행합니다.
    requestAnimationFrame(detect);
  }

  // 자세 인식 루프를 시작합니다.
  detect();
}

function getBodyOnlyConnections() {
  // MediaPipe landmark 중 얼굴을 제외하고 몸통/팔/다리 연결선만 남깁니다.
  return POSE_CONNECTIONS.filter(([start, end]) => {
    return start >= 11 && end >= 11;
  });
}

function getBodyOnlyLandmarks(landmarks) {
  // 얼굴 landmark(0~10)를 제외하고 어깨부터 아래 landmark만 반환합니다.
  return landmarks.filter((_, index) => index >= 11);
}

function drawPoseResults(results, canvas, ctx, isLocalUser) {
  // canvas 상태를 저장해두면 그리기가 끝난 뒤 원래 상태로 되돌릴 수 있습니다.
  ctx.save();

  // 이전 프레임을 지우고 새 프레임을 그립니다.
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.drawImage(
    results.image,
    0,
    0,
    canvas.width,
    canvas.height
  );

  // 사람의 자세가 인식된 경우에만 연결선과 점을 그립니다.
  if (results.poseLandmarks) {
    // 몸 부분 연결선을 초록색으로 그립니다.
    drawConnectors(
      ctx,
      results.poseLandmarks,
      getBodyOnlyConnections(),
      {
        color: "#00ff00",
        lineWidth: 3,
      }
    );

    // 몸 부분 landmark 점을 빨간색으로 그립니다.
    drawLandmarks(
      ctx,
      getBodyOnlyLandmarks(results.poseLandmarks),
      {
        color: "#ff0000",
        lineWidth: 2,
      }
    );

    // 자세 점수 계산은 내 화면에만 적용합니다.
    if (isLocalUser) {
      checkShoulderScore(results.poseLandmarks);
    }
  }

  ctx.restore();
}

function checkShoulderScore(landmarks) {
  // 어깨 점수를 너무 자주 계산하지 않도록 검사 간격을 둡니다.
  const now = Date.now();

  if (now - AppState.lastShoulderCheckTime < CONFIG.shoulder.checkInterval) {
    return;
  }

  AppState.lastShoulderCheckTime = now;

  // MediaPipe Pose에서 11번은 왼쪽 어깨, 12번은 오른쪽 어깨입니다.
  const leftShoulder = landmarks[11];
  const rightShoulder = landmarks[12];

  // 어깨 landmark가 없으면 점수를 계산할 수 없습니다.
  if (!leftShoulder || !rightShoulder) {
    return;
  }

  // visibility가 낮으면 어깨가 제대로 보이지 않는 상태라 점수 계산을 건너뜁니다.
  if (
    leftShoulder.visibility < 0.5 ||
    rightShoulder.visibility < 0.5
  ) {
    console.log("어깨 인식 불안정 - 점수 계산 제외");
    return;
  }

  // 두 어깨의 y좌표 차이가 클수록 어깨가 기울어진 것으로 봅니다.
  const shoulderDiff = Math.abs(leftShoulder.y - rightShoulder.y);

  // 차이가 작을수록 높은 점수가 나오도록 0~100 범위의 점수로 변환합니다.
  const shoulderScore = Math.max(
    0,
    Math.round(100 - shoulderDiff * 1000)
  );

  console.log("어깨 점수:", shoulderScore);

  // 기준 점수보다 낮은 상태가 반복되면 경고를 띄웁니다.
  if (shoulderScore < CONFIG.shoulder.scoreStandard) {
    AppState.shoulderBadCount++;

    console.log(
      `기준 점수 미만: ${AppState.shoulderBadCount}/${CONFIG.shoulder.badLimit}`
    );

    // 나쁜 자세가 설정한 횟수만큼 누적되면 사용자에게 알립니다.
    if (AppState.shoulderBadCount >= CONFIG.shoulder.badLimit) {
      alert("자세를 바르게해주세요");
      AppState.shoulderBadCount = 0;
    }
  } else {
    // 자세가 괜찮아지면 누적 횟수를 초기화합니다.
    AppState.shoulderBadCount = 0;
  }
}

function drawVideoOnly(videoElement, canvasElement) {
  // 상대방 화면에는 MediaPipe를 적용하지 않고 video 프레임만 canvas에 그립니다.
  const ctx = canvasElement.getContext("2d");

  function draw() {
    // video가 재생 가능한 상태일 때만 canvas에 현재 프레임을 복사합니다.
    if (
      videoElement.readyState >= 2 &&
      !videoElement.paused &&
      !videoElement.ended
    ) {
      ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);

      ctx.drawImage(
        videoElement,
        0,
        0,
        canvasElement.width,
        canvasElement.height
      );
    }

    // 다음 화면 갱신 때 다시 그려서 영상처럼 보이게 합니다.
    requestAnimationFrame(draw);
  }

  // 원격 영상 그리기 루프를 시작합니다.
  draw();
}
