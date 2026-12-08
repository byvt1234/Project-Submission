import os
import re
import time
from pathlib import Path
from PIL import Image

import torch
from models.Desnetver2.train import build_model, data_transforms
NUM_CLASSES = 5
idx_to_class = {
    0: "박건희",
    1: "윤재빈",
    2: "이승연",
    3: "최한빈",
    4: "허완",
}

import cv2
import numpy as np


# 1. 기본 설정
FRAME_WIDTH = 640
FRAME_HEIGHT = 480

# 데이터셋 저장 폴더
DATASET_DIR = Path(__file__).resolve().parent / "face_dataset"
# 모델이 받아야하는 임지ㅣ 크기
FACE_IMAGE_SIZE = (224, 224)
CAPTURE_TARGET = 100       # 한 사람당 저장할 얼굴 사진 수
CAPTURE_INTERVAL = 3       # 3프레임마다 한 장 저장

FILTER_MODES = ["normal", "gray", "blur", "edge", "sharpen", "pink"]


# YuNet 얼굴 검출 모델 로드
YUNET_MODEL_PATH = (
    Path(__file__).resolve().parent
    / "models"
    / "face_detection_yunet_2023mar.onnx"
)

if not YUNET_MODEL_PATH.exists():
    raise FileNotFoundError(
        f"YuNet 모델 파일을 찾을 수 없습니다: {YUNET_MODEL_PATH}"
    )

face_detector = cv2.FaceDetectorYN.create(
    str(YUNET_MODEL_PATH),
    "",
    (FRAME_WIDTH, FRAME_HEIGHT),
    0.8,
    0.3,
    5000,
)


# AR 아이템 이미지
ITEMS_DIR = Path(__file__).resolve().parent / "items"

def crop_transparent_padding(image):
    """PNG 이미지의 상하좌우 불필요한 투명 여백을 잘라내어 본체만 반환"""
    if image is None or image.shape[2] < 4:
        return image
    alpha = image[:, :, 3]
    y_indices, x_indices = np.where(alpha > 10)
    if len(y_indices) > 0 and len(x_indices) > 0:
        return image[y_indices.min():y_indices.max() + 1, x_indices.min():x_indices.max() + 1]
    return image

ar_items = {
    "mustache": crop_transparent_padding(cv2.imread(str(ITEMS_DIR / "mustache.png"), cv2.IMREAD_UNCHANGED)),
    "cat": cv2.imread(str(ITEMS_DIR / "cat-sleep.png"), cv2.IMREAD_UNCHANGED),
    "crown": cv2.imread(str(ITEMS_DIR / "crown.png"), cv2.IMREAD_UNCHANGED),
    "butterfly": cv2.imread(str(ITEMS_DIR / "butterfly.png"), cv2.IMREAD_UNCHANGED),
    "beach": cv2.imread(str(ITEMS_DIR / "beach.png"), cv2.IMREAD_UNCHANGED),
    "love": crop_transparent_padding(cv2.imread(str(ITEMS_DIR / "love.png"), cv2.IMREAD_UNCHANGED))
}



# 2. 실시간 영상 필터
def apply_filter(frame, filter_mode):
    """필터 모드에 따라 frame 이미지 배열에 대해서 변환시켜 응답해주는 함수"""
    if filter_mode == "gray":
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        return cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)

    if filter_mode == "blur":
        return cv2.GaussianBlur(frame, (15, 15), 0)

    if filter_mode == "edge":
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        edge = cv2.Canny(gray, 100, 200)
        return cv2.cvtColor(edge, cv2.COLOR_GRAY2BGR)

    if filter_mode == "sharpen":
        # identity kernet + 라플라시안 커널을 합친 커널
        # 날렵한 얼굴을 만들어주는 것이 아닌 경계를 뚜렷하게 만들어주는 함수
        # 2026-09-03 18:32:49 라플라시안쪽은 공부해야할 요소로 보임 (우선 수렴/발산에 대한 내용인건 알겠음)
        kernel = np.array([
            [0, -1, 0],
            [-1, 5, -1],
            [0, -1, 0],
        ])
        return cv2.filter2D(frame, -1, kernel)

    if filter_mode == "pink":
        # 1.2를 곱하고 15를 곱하는 것과 유사한 함수
        bright = cv2.convertScaleAbs(frame, alpha=1.2, beta=15)
        # 분홍색 색깔의 np 레이어 만들어주기
        # B = 180
        # G = 80
        # R = 255
        pink_layer = np.full_like(frame, (180, 80, 255))
        # 기존 이미지의 0.7을 적용하며 pink_layer에 대해서 0.3 저장해주기
        return cv2.addWeighted(bright, 0.7, pink_layer, 0.3, 0)

    return frame



# YuNet 얼굴 검출
def detect_faces(frame):
    frame_height, frame_width = frame.shape[:2]
    # 얼굴 탐색 객체의 입력 크기 설정을 프레임의 크기로 설정
    face_detector.setInputSize((frame_width, frame_height))

    #
    _, detections = face_detector.detect(frame)
    if detections is None:
        return []

    faces = []
    for detection in detections:
        x, y, w, h = detection[:4].astype(int)
        x1 = max(0, x)
        y1 = max(0, y)
        x2 = min(frame_width, x + w)
        y2 = min(frame_height, y + h)

        if x2 > x1 and y2 > y1:
            faces.append((x1, y1, x2 - x1, y2 - y1))

    return faces



# 3. 투명 PNG 안전 오버레이 함수
def overlay_item(background, overlay, x, y, w, h):
    if overlay is None or overlay.shape[2] < 4:
        return background

    if w <= 0 or h <= 0:
        return background

    overlay_resized = cv2.resize(overlay, (w, h))
    bg_h, bg_w, _ = background.shape

    # 화면 경계 클리핑 (화면 밖으로 나가도 에러 방지)
    x1, y1 = max(0, x), max(0, y)
    x2, y2 = min(bg_w, x + w), min(bg_h, y + h)

    overlay_x1 = max(0, -x)
    overlay_y1 = max(0, -y)
    overlay_x2 = overlay_x1 + (x2 - x1)
    overlay_y2 = overlay_y1 + (y2 - y1)

    if x1 >= x2 or y1 >= y2 or overlay_x1 >= overlay_x2 or overlay_y1 >= overlay_y2:
        return background

    # 4번째 알파 채널 마스크 (0.0 ~ 1.0)
    alpha = overlay_resized[overlay_y1:overlay_y2, overlay_x1:overlay_x2, 3] / 255.0
    alpha = alpha[:, :, np.newaxis]

    overlay_bgr = overlay_resized[overlay_y1:overlay_y2, overlay_x1:overlay_x2, :3]
    bg_roi = background[y1:y2, x1:x2]

    # 알파 블렌딩 합성
    background[y1:y2, x1:x2] = (alpha * overlay_bgr + (1.0 - alpha) * bg_roi).astype(np.uint8)
    return background


def apply_ar_items(frame, faces, ar_mode):
    """검출된 얼굴에 투명 PNG AR 아이템을 합성합니다."""
    if ar_mode == "none" or not faces:
        return frame

    for (x, y, w, h) in faces:
        if ar_mode == "mustache":
            # 콧수염
            mustache_img = ar_items["mustache"]
            m_h, m_w = mustache_img.shape[:2]
            aspect = m_h / m_w  
            item_w = int(w * 0.48)  
            item_h = int(item_w * aspect)  
            item_x = x + int((w - item_w) / 2)  
            item_y = y + int(h * 0.62)          
            overlay_item(frame, mustache_img, item_x, item_y, item_w, item_h)

        elif ar_mode == "cat":
            # 잠자는 고양이
            item_w = int(w * 0.9)
            item_h = int(h * 0.6)
            item_x = x + int(w * 0.05)
            item_y = y - int(h * 0.55)
            overlay_item(frame, ar_items["cat"], item_x, item_y, item_w, item_h)

        elif ar_mode == "crown":
            # 왕관
            item_w = w
            item_h = int(h * 0.6)
            item_x = x
            item_y = y - int(h * 0.5)
            overlay_item(frame, ar_items["crown"], item_x, item_y, item_w, item_h)

        elif ar_mode == "beach":
            # 선글라스
            item_w = int(w * 1.1)
            item_h = int(h * 0.7)
            item_x = x - int(w * 0.05)
            item_y = y - int(h * 0.4)
            overlay_item(frame, ar_items["beach"], item_x, item_y, item_w, item_h)

        elif ar_mode == "love":
            # 하트
            love_img = ar_items["love"]
            l_h, l_w = love_img.shape[:2]
            aspect = l_h / l_w

            h1_w = int(w * 0.42)
            h1_h = int(h1_w * aspect)
            h1_x = x + int(w * 0.82)
            h1_y = y - int(h * 0.45)
            overlay_item(frame, love_img, h1_x, h1_y, h1_w, h1_h)

            h2_w = int(w * 0.38)
            h2_h = int(h2_w * aspect)
            h2_x = x - int(h2_w * 0.95)
            h2_y = y + int(h * 0.20)
            overlay_item(frame, love_img, h2_x, h2_y, h2_w, h2_h)

        elif ar_mode == "bounding_box":
            # 바운딩 박스
            cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 0, 255), 2)

    return frame



# 4. 얼굴 데이터 등록용 함수
def sanitize_person_name(name):
    """안전한 폴더 이름으로 변환 (한글 및 영문 지원)"""
    name = name.strip()
    name = re.sub(r'[\\/:*?"<>|.]', "_", name)
    name = re.sub(r"\s+", "_", name)
    return name.strip("_")


def get_next_image_number(person_dir):
    """기존 이미지에 이어서 저장할 다음 파일 번호 확인"""
    numbers = []
    for image_path in person_dir.glob("face_*.jpg"):
        try:
            numbers.append(int(image_path.stem.split("_")[-1]))
        except ValueError:
            pass
    return max(numbers, default=0) + 1


def crop_face_with_margin(frame, face, margin_ratio=0.18):
    """얼굴 주변 여백을 포함해 자르고 CNN 입력 크기인 224x224로 변환"""
    x, y, w, h = face
    margin_x = int(w * margin_ratio)
    margin_y = int(h * margin_ratio)

    x1 = max(0, x - margin_x)
    y1 = max(0, y - margin_y)
    x2 = min(frame.shape[1], x + w + margin_x)
    y2 = min(frame.shape[0], y + h + margin_y)

    face_image = frame[y1:y2, x1:x2]
    if face_image.size == 0:
        return None

    return cv2.resize(face_image, FACE_IMAGE_SIZE)


def save_face_image(save_path, face_image):
    """한글 경로에서도 안전하게 JPG 파일 저장"""
    success, encoded_image = cv2.imencode(".jpg", face_image)
    if not success:
        return False
    encoded_image.tofile(str(save_path))
    return True


# 화면 안내 문구
def put_text_with_shadow(frame, text, position, scale=0.58, color=(255, 255, 255)):


    # 설정한 위치에 기본 텍스트 넣어주기 (두껍게)
    # LINE_AA 방식으로 그려주기
    # 그림자 바탕 그려주기
    cv2.putText(
        frame, text, position, cv2.FONT_HERSHEY_SIMPLEX,
        scale, (0, 0, 0), 2, cv2.LINE_AA,
    )
    # 위에 진짜 글씨 적어주기
    cv2.putText(
        frame, text, position, cv2.FONT_HERSHEY_SIMPLEX,
        scale, color, 1, cv2.LINE_AA,
    )


def print_controls():
    print("\n========== Smart Face Camera (proj2.py) ==========")
    print("[필터] 0: 원본 | 1: 흑백 | 2: 블러 | 3: 엣지 | 4: 샤프닝 | 5: 핑크")
    print("[AR]   A: 콧수염 | S: 고양이 | D: 왕관 | F: 선글라스 | G: 하트 | B: 바운딩 박스 | C: AR 끄기")
    print("[등록] R: 얼굴 등록 시작 (100장 자동 수집) | X: 등록 취소")
    print("[종료] ESC 또는 Q")
    print("====================================================\n")


# 메인 루프
def main():
    # 데이터셋 디렉ㅌ리가 없으면 생성해주기
    DATASET_DIR.mkdir(parents=True, exist_ok=True)

    # 모델 불러와주기
    print("모델을 불러옵니다...")
    MODEL = build_model(NUM_CLASSES).eval()
    
    # 카메라 가져와주기
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("웹캠을 열 수 없습니다. 카메라 권한과 연결 상태를 확인하세요.")
        return

    # 웹캠 크기에 상관없이 상수에 맞춰주기
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, FRAME_WIDTH)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, FRAME_HEIGHT)

    # 필터와 AR 기본값으로 설정해주기
    filter_mode = "normal"
    ar_mode = "none"

    # 얼굴 등록 상태 변수
    registering = False
    person_name = ""
    person_dir = None
    saved_count = 0
    next_image_number = 1
    registration_frame_count = 0
    registration_start_time = 0.0

    # AR 효과를 위한 부드러운 추적 효과를 위한 변수
    # 지수 이동 평균을 이용하여 추적하는 방식을 사용함
    smoothed_face = None
    # 5프레임 이상 사용자 얼굴이 인식되지 않으면 삭제하는 방식을 사용함
    lost_count = 0

    print_controls()

    try:
        # 영상 캡쳐 반복 시작하기
        while True:
            # 한번 가져오기
            ret, frame = cap.read()
            if not ret:
                print("영상을 가져올 수 없습니다.")
                break


            # 혹시 모르니 정확하게 다시 맞춰주기
            # cv2.resize(frame, (FRAME_WIDTH, FRAME_HEIGHT))
            frame = cv2.resize(frame, (FRAME_WIDTH, FRAME_HEIGHT))
            # 웹캠 뒤집어주기
            frame = cv2.flip(frame, 1) 

            # 얼굴 프레임 뽑아서 list[[x, y, w, h]] 를 반환
            faces = detect_faces(frame)
            recog_face = ""


            # # # # # # # # # # # # # # # # # # # # # # # # # # #
            #               AR의 얼굴 추적용 좌표 설정              #
            # # # # # # # # # # # # # # # # # # # # # # # # # # #
            smoothed_faces = []
            # 인식된 얼굴이 존재한다면 AR 효과 입혀주기
            if len(faces) > 0:
                # 가장 프레임이 큰 위치 읽어주기
                main_face = max(faces, key=lambda f: f[2] * f[3])
                fx, fy, fw, fh = main_face

                # 만약 이전에 저장해놓은 움직임 기록ㄱ이 없으면 넣어주기
                if smoothed_face is None:
                    # float로 저장해주기
                    smoothed_face = [float(fx), float(fy), float(fw), float(fh)]
                else:
                    # AR 효과를 주기 위한 위치를 지수 이동 평균으로 보여주기
                    alpha = 0.35
                    smoothed_face[0] = alpha * fx + (1 - alpha) * smoothed_face[0]
                    smoothed_face[1] = alpha * fy + (1 - alpha) * smoothed_face[1]
                    smoothed_face[2] = alpha * fw + (1 - alpha) * smoothed_face[2]
                    smoothed_face[3] = alpha * fh + (1 - alpha) * smoothed_face[3]

                lost_count = 0
                # 실제 OpenCV에 출력하기 위한 값을 int로 바꾸어서 저장해주기
                smoothed_faces = [[int(v) for v in smoothed_face]]

                # # # # # # # # # # # # # # # # # # # # # # # # # # #
                #        불러온 모델을 이용해서 사용자 얼굴 책정해주기       #
                # # # # # # # # # # # # # # # # # # # # # # # # # # #
                face_rgb = cv2.cvtColor(frame[fy:fy+fh, fx:fx+fw], cv2.COLOR_BGR2RGB)
                face_pil = Image.fromarray(face_rgb)
                x = data_transforms["validation"](face_pil)
                x = x.unsqueeze(0)

                x = x.to(next(MODEL.parameters()).device)

                with torch.inference_mode():
                    logits = MODEL(x)
                    pred_idx = logits.argmax(dim=1).item()
                    recog_face = idx_to_class[pred_idx]



            else:
                # 인식된 얼굴이 없다면 1프레임 -> 5프레임 모두 소진 시 없애주기
                lost_count += 1
                if lost_count < 5 and smoothed_face is not None:
                    smoothed_faces = [[int(v) for v in smoothed_face]]
                # 5프레임을 초과하였다면 AR 좌표 없애주기
                else:
                    smoothed_face = None

            # 필터 적용하기
            result = apply_filter(frame, filter_mode)

            # AR 위치 존재한다면 적용 시켜주기 
            # smoothed_faces의 존재 조건은 len(faces)>0 인데 그냥 넣은 것으로 보임
            target_faces_for_ar = smoothed_faces if smoothed_faces else faces
            result = apply_ar_items(result, target_faces_for_ar, ar_mode)
            
            # frame에 현재 필터 모드 및 AR 상태 적용해주기
            put_text_with_shadow(result, f"Filter: {filter_mode}", (15, 28), color=(80, 255, 120))
            put_text_with_shadow(result, f"AR: {ar_mode}", (15, 55), color=(255, 150, 230))
            put_text_with_shadow(result, f"인식되는 사용자: {recog_face}", (15, 85), color=(255, 150, 230), scale=0.8)
            put_text_with_shadow(
                result,
                "0-5 Filter | A-H AR (C: None) | R Register | ESC/Q Exit",
                # 좌하단에 설명창 올려주기
                (15, FRAME_HEIGHT - 15),
                scale=0.47,
            )

            # 얼굴 자동 수집 및 등록
            # 등록 플래그가 활성화되어있다면
            if registering:
                # 촬영까지 남은 시간 = 시작시간 - 현재 시간 -> 음수가 되면 종료시켜주기
                remaining = registration_start_time - time.time()

                if remaining > 0:
                    put_text_with_shadow(
                        result,
                        f"GET READY: {int(remaining) + 1}",
                        (210, 100), scale=0.9, color=(0, 255, 255),
                    )
                else:
                    # 촬영중이라면 촬영해주기
                    registration_frame_count += 1

                    if len(faces) > 0:
                        # face가 인식되고 있으면 해당 얼굴을 가져와주기
                        target_face = max(faces, key=lambda face: face[2] * face[3])
                        x, y, w, h = target_face
                        # cv2.rectangle(result, (x, y), (x + w, y + h), (0, 255, 0), 2)

                        if registration_frame_count % CAPTURE_INTERVAL == 0:
                            face_image = crop_face_with_margin(frame, target_face)

                            if face_image is not None:
                                file_number = next_image_number + saved_count
                                save_path = person_dir / f"face_{file_number:04d}.jpg"

                                if save_face_image(save_path, face_image):
                                    saved_count += 1

                        put_text_with_shadow(
                            result,
                            f"CAPTURING: {saved_count}/{CAPTURE_TARGET}",
                            (165, 95), scale=0.8, color=(0, 255, 0),
                        )
                        put_text_with_shadow(
                            result,
                            "Look forward and turn your face slowly",
                            (125, 125), scale=0.5, color=(0, 255, 255),
                        )
                    else:
                        put_text_with_shadow(
                            result,
                            "FACE NOT FOUND - Look at the camera",
                            (115, 100), scale=0.62, color=(0, 0, 255),
                        )

                    if saved_count >= CAPTURE_TARGET:
                        registering = False
                        print(f"\n얼굴 등록 완료: {person_name}")
                        print(f"저장 위치: {person_dir}")
                        print(f"저장된 사진: {saved_count}장\n")

            cv2.imshow("Smart Face Camera", result)

            # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
            #               키를 어떤것을 받았는지 확인해주기               #
            # # # # # # # # # # # # # # # # # # # # # # # # # # # # # #
            key = cv2.waitKey(1) & 0xFF

            if ord("0") <= key <= ord("5"):
                filter_mode = FILTER_MODES[key - ord("0")]

            elif key in (ord("a"), ord("A")):
                ar_mode = "mustache"
            elif key in (ord("s"), ord("S")):
                ar_mode = "cat"
            elif key in (ord("d"), ord("D")):
                ar_mode = "crown"
            elif key in (ord("f"), ord("F")):
                ar_mode = "beach"
            elif key in (ord("g"), ord("G")):
                ar_mode = "love"
            elif key in (ord("b"), ord("B")):
                ar_mode = "bounding_box"
            elif key in (ord("c"), ord("C")):
                ar_mode = "none"

            # 얼굴 등록 시작
            elif key in (ord("r"), ord("R")) and not registering:
                print("\n[얼굴 등록 모드]")
                print("웹캠 창은 그대로 두고 VS Code 터미널 창을 클릭하세요.")
                entered_name = input("등록할 사람의 이름을 입력하세요: ")
                safe_name = sanitize_person_name(entered_name)

                if not safe_name:
                    print("이름이 비어 있어 얼굴 등록을 시작하지 않았습니다.")
                else:
                    person_name = safe_name
                    person_dir = DATASET_DIR / person_name
                    person_dir.mkdir(parents=True, exist_ok=True)

                    saved_count = 0
                    next_image_number = get_next_image_number(person_dir)
                    registration_frame_count = 0
                    registration_start_time = time.time() + 3
                    registering = True

                    print(f"'{person_name}' 얼굴 등록을 3초 후 시작합니다.")
                    print("정면을 본 뒤 얼굴을 천천히 좌우/상하로 움직여 주세요.")

            # 진행 중인 얼굴 등록 취소
            elif key in (ord("x"), ord("X")) and registering:
                registering = False
                print(f"얼굴 등록을 취소했습니다. (저장된 사진: {saved_count}장)")
            

            # 프로그램 종료
            elif key == 27 or key in (ord("q"), ord("Q")):
                break

    finally:
        cap.release()
        cv2.destroyAllWindows()
        print("스마트 얼굴 카메라를 정상 종료했습니다.")


if __name__ == "__main__":
    main()
