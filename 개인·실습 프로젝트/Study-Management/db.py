import MySQLdb


DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "passwd": "YOUR_SECRET",
    "db": "study_manager",
    "charset": "utf8mb4",
    "use_unicode": True,
}


# MySQL 데이터베이스에 접속한 뒤 연결 객체를 반환한다.
def get_connection():
    return MySQLdb.connect(**DB_CONFIG)
