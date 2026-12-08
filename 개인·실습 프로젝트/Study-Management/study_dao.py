import MySQLdb
import MySQLdb.cursors

from db import get_connection


class StudyDAO:
    # 과목 정보를 subjects 테이블에 새로 저장한다. 성공하면 commit, 실패하면 rollback 한다.
    def add_subject(self, subject_name, description):
        connection = get_connection()
        cursor = connection.cursor()

        sql = """
            INSERT INTO subjects (subject_name, description)
            VALUES (%s, %s)
        """
        data = (subject_name, description)

        try:
            cursor.execute(sql, data)
            connection.commit()
        except MySQLdb.Error:
            connection.rollback()
            raise
        finally:
            cursor.close()
            connection.close()

    # subjects 테이블에 저장된 모든 과목을 번호 순서대로 조회해서 반환한다.
    def get_subjects(self):
        connection = get_connection()
        cursor = connection.cursor(MySQLdb.cursors.DictCursor)

        sql = """
            SELECT subject_id, subject_name, description, created_at
            FROM subjects
            ORDER BY subject_id
        """

        try:
            cursor.execute(sql)
            return cursor.fetchall()
        finally:
            cursor.close()
            connection.close()

    # 입력받은 과목 번호에 해당하는 과목을 삭제한다. 성공하면 commit, 실패하면 rollback 한다.
    def delete_subject(self, subject_id):
        connection = get_connection()
        cursor = connection.cursor()

        sql = "DELETE FROM subjects WHERE subject_id = %s"
        data = (subject_id,)

        try:
            cursor.execute(sql, data)
            connection.commit()
            return cursor.rowcount
        except MySQLdb.Error:
            connection.rollback()
            raise
        finally:
            cursor.close()
            connection.close()