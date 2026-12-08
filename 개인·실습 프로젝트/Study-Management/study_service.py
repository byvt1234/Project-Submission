import MySQLdb

from study_dao import StudyDAO


class StudyService:
    # Service에서 사용할 DAO 객체를 준비한다.
    def __init__(self):
        self.dao = StudyDAO()

    # 사용자에게 과목 정보를 입력받고, 입력값을 검사한 뒤 DAO에 등록을 요청한다.
    def add_subject(self):
        subject_name = input("과목명: ").strip()
        if not subject_name:
            print("과목명은 비워둘 수 없습니다.")
            return

        description = input("과목 설명: ").strip()

        try:
            self.dao.add_subject(subject_name, description)
            print("과목이 등록되었습니다.")
        except MySQLdb.Error as error:
            print("과목 등록에 실패했습니다.")
            print(f"오류 내용: {error}")

    # DAO에서 과목 목록을 가져와 사용자가 보기 좋게 출력한다.
    def show_subjects(self):
        try:
            subjects = self.dao.get_subjects()
        except MySQLdb.Error as error:
            print("과목 조회에 실패했습니다.")
            print(f"오류 내용: {error}")
            return

        if not subjects:
            print("등록된 과목이 없습니다.")
            return

        print("\n===== 과목 목록 =====")
        for subject in subjects:
            print(f"번호: {subject['subject_id']}")
            print(f"과목명: {subject['subject_name']}")
            print(f"설명: {subject['description'] or '-'}")
            print(f"등록일: {subject['created_at']}")
            print("--------------------")

    # 사용자에게 삭제할 과목 번호를 입력받고, 숫자인지 검사한 뒤 DAO에 삭제를 요청한다.
    def delete_subject(self):
        subject_id = input("삭제할 과목 번호: ").strip()
        if not subject_id.isdigit():
            print("과목 번호는 숫자로 입력해야 합니다.")
            return

        try:
            deleted_count = self.dao.delete_subject(int(subject_id))
        except MySQLdb.IntegrityError as error:
            print("연결된 과제, 학습 계획, 학습 기록이 있으면 삭제할 수 없습니다.")
            print(f"오류 내용: {error}")
            return
        except MySQLdb.Error as error:
            print("과목 삭제에 실패했습니다.")
            print(f"오류 내용: {error}")
            return

        if deleted_count > 0:
            print("과목이 삭제되었습니다.")
        else:
            print("삭제할 과목을 찾지 못했습니다.")
