from study_service import StudyService


class Menu:
    # 메뉴에서 사용할 Service 객체를 준비한다.
    def __init__(self):
        self.service = StudyService()

    # 메인 메뉴를 반복해서 출력하고, 사용자가 선택한 메뉴로 이동한다.
    def run(self):
        while True:
            print("\n===== Study Task Manager =====")
            print("1. 과목 관리")
            print("2. 과제 관리")
            print("3. 학습 계획 관리")
            print("4. 학습 기록 관리")
            print("5. 과제 메모 관리")
            print("6. 요약 정보")
            print("0. 종료")

            menu = input("메뉴 선택: ").strip()

            if menu == "1":
                self.subject_menu()
            elif menu in {"2", "3", "4", "5", "6"}:
                print("다음 단계에서 구현할 메뉴입니다.")
            elif menu == "0":
                print("프로그램을 종료합니다.")
                break
            else:
                print("올바른 메뉴 번호를 입력하세요.")

    # 과목 관리 하위 메뉴를 출력하고, 과목 등록/조회/삭제 기능을 실행한다.
    def subject_menu(self):
        while True:
            print("\n===== 과목 관리 =====")
            print("1. 과목 등록")
            print("2. 과목 전체 출력")
            print("3. 과목 삭제")
            print("0. 이전 메뉴")

            sub_menu = input("메뉴 선택: ").strip()

            if sub_menu == "1":
                self.service.add_subject()
            elif sub_menu == "2":
                self.service.show_subjects()
            elif sub_menu == "3":
                self.service.delete_subject()
            elif sub_menu == "0":
                break
            else:
                print("올바른 메뉴 번호를 입력하세요.")
