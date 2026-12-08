# StayHub Backend

Node.js, Express, MongoDB 기반 REST API 영역입니다.

- `src/config`: 환경 변수와 데이터베이스 설정
- `src/common`: 공통 미들웨어, 오류, 상수, 유틸리티
- `src/modules`: 회원, 인증, 호텔, 객실, 예약, 후기 도메인
- `src/routes`: 도메인 라우터를 합치는 최상위 라우터
- `src/seed`: 개발 및 시험용 초기 데이터
- `tests`: 단위 및 통합 테스트

각 도메인은 역할에 따라 `controllers`, `models`, `routes`, `services`,
`validators`로 분리합니다. 인증은 사용자 모델을 사용하므로 별도 모델 폴더를
두지 않습니다.

# 개발 순서
1. 서버 기본 실행 환경 O
2. 공통 응답과 예외 처리 O
3. 회원가입과 로그인 O
4. JWT 인증과 권한 O
5. 호텔 CRUD O
6. 객실 CRUD O
7. 예약 가능 여부 조회 O
8. 예약 기능 O
9. 후기 기능 O

## 호텔 및 객실 API

- 공개 조회: `GET /api/hotels`, `GET /api/hotels/:hotelId`
- 호텔 관리: `POST/PATCH/DELETE /api/hotels`
- 공개 객실 조회: `GET /api/hotels/:hotelId/rooms`, `GET /api/rooms/:roomId`
- 객실 관리: `POST /api/hotels/:hotelId/rooms`, `PATCH/DELETE /api/rooms/:roomId`

등록·수정·삭제는 관리자 JWT가 필요합니다. 기존 회원을 관리자로 변경하려면
백엔드 폴더에서 다음 명령을 실행합니다.

```bash
npm run make-admin -- student@example.com
```

관리자 이메일과 비밀번호를 안전하게 재설정하려면 다음 명령을 실행하고
터미널 안내에 따라 입력합니다. 비밀번호는 화면에 표시되지 않습니다.

```bash
npm run reset-admin
```

## 예약 API

- `GET /api/rooms/:roomId/availability`: 날짜·인원별 객실 재고와 금액 조회
- `POST /api/reservations`: 로그인 사용자의 예약 생성
- `GET /api/reservations`: 내 예약 목록 조회
- `GET /api/reservations/:reservationId`: 내 예약 상세 조회
- `PATCH /api/reservations/:reservationId/cancel`: 예약 취소
- `PATCH /api/reservations/:reservationId/check-in`: 본인 예약 또는 관리자 체크인 처리
- `PATCH /api/reservations/:reservationId/check-out`: 본인 예약 또는 관리자 체크아웃 처리

현재 시험용 설정에서는 예약 날짜와 관계없이 체크인·체크아웃할 수 있습니다.
운영용 관리자·날짜 제한 코드는 라우터와 서비스에 설명과 함께 주석으로
보존되어 있습니다.

예약 금액과 재고는 서버에서 다시 계산하며 `Authorization: Bearer <token>`
헤더가 필요합니다. 예약 가능 여부 조회는 로그인 없이 사용할 수 있습니다.

## 후기 API

- `GET /api/hotels/:hotelId/reviews`: 호텔 후기 목록 조회
- `POST /api/hotels/:hotelId/reviews`: 완료된 예약의 후기·별점 작성
- `DELETE /api/reviews/:reviewId`: 본인 후기 삭제

한 예약당 후기는 한 번만 작성할 수 있으며, 작성·삭제 시 호텔 평균 별점과
후기 수를 다시 계산합니다.

## 시험용 관리자 계정

> 아래 계정은 시험 및 로컬 개발 전용입니다. 실제 서비스에서는 반드시
> 비밀번호를 변경하고 공개 저장소에 운영 계정을 기록하지 마세요.

- 아이디: `student@example.com`
- 비밀번호: `qwer1234`
