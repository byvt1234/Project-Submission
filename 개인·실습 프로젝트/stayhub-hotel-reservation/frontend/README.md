# StayHub Frontend

React 기반 사용자 화면 영역입니다.

- `src/app`: 앱 전역 Provider와 React Router 설정
- `src/assets`: 이미지 등 정적 자원
- `src/components`: 여러 기능에서 재사용하는 공통 및 레이아웃 컴포넌트
- `src/features`: 회원, 호텔, 객실, 예약, 후기 기능
- `src/hooks`: 여러 기능에서 공유하는 React Hook
- `src/lib`: Axios 인스턴스 등 외부 라이브러리 설정
- `src/styles`: 전역 스타일
- `src/utils`: 공통 계산 및 형식 변환 함수
- `tests`: 단위 및 통합 테스트

각 기능은 필요에 따라 `api`, `components`, `hooks`, `pages`, `schemas`로
나눕니다. 객실은 호텔 상세 화면 안에서 사용하므로 독립 페이지 폴더를 두지
않았습니다.

## 현재 구현 화면

- `/`: StayHub 홈과 백엔드 상태 확인
- `/signup`: 회원가입 및 JWT 자동 저장
- `/login`: 로그인
- `/account`: JWT가 있어야 접근 가능한 현재 사용자 화면
- `/hotels`: 호텔 검색·정렬·목록 화면
- `/hotels/:hotelId`: 날짜·인원별 객실 검색과 예약 화면
- `/admin/hotels`: 관리자용 호텔·객실 CRUD 화면
- `/admin/reservations`: 관리자용 실제 체크인·체크아웃 처리 화면
- `/reservations`: 내 예약 목록·상세·취소 화면
- `/reservations/complete`: 예약 완료 화면

호텔 상세 화면에서 체크인·체크아웃 날짜를 선택하며, 화면 하단에서 후기
목록과 별점을 확인할 수 있습니다. 체크아웃이 완료된 예약이 있는 로그인
사용자에게만 후기 작성 폼이 표시됩니다.

시험 편의를 위해 내 예약 화면에서도 확정 예약은 `체크인`, 체크인된 예약은
`체크아웃` 버튼이 표시되며 날짜와 관계없이 상태를 변경할 수 있습니다.

모든 HTTP 요청은 브라우저 기본 Fetch API를 사용하는 `src/lib/api.js`를
통과합니다. API 주소는 `.env`의 `VITE_API_BASE_URL`로 설정합니다.

## 실행

```bash
npm install
npm run dev
```

백엔드 서버를 먼저 `http://localhost:5000`에서 실행해야 회원 기능을 화면에서
시험할 수 있습니다.
