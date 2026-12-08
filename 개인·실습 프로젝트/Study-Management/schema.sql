CREATE DATABASE IF NOT EXISTS study_manager

USE study_manager;

CREATE TABLE IF NOT EXISTS subjects (
  subject_id INT AUTO_INCREMENT PRIMARY KEY,
  subject_name VARCHAR(100) NOT NULL,
  description TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
  task_id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  content TEXT,
  priority ENUM('낮음', '보통', '높음') NOT NULL DEFAULT '보통',
  status ENUM('대기', '완료') NOT NULL DEFAULT '대기',
  due_date DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tasks_subject
    FOREIGN KEY (subject_id)
    REFERENCES subjects(subject_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS study_plans (
  plan_id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  plan_title VARCHAR(200) NOT NULL,
  plan_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  memo TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_study_plans_subject
    FOREIGN KEY (subject_id)
    REFERENCES subjects(subject_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT chk_study_plans_time
    CHECK (start_time < end_time)
);

CREATE TABLE IF NOT EXISTS study_logs (
  log_id INT AUTO_INCREMENT PRIMARY KEY,
  subject_id INT NOT NULL,
  study_date DATE NOT NULL,
  study_time INT NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_study_logs_subject
    FOREIGN KEY (subject_id)
    REFERENCES subjects(subject_id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT chk_study_logs_study_time
    CHECK (study_time > 0)
);

CREATE TABLE IF NOT EXISTS task_memos (
  memo_id INT AUTO_INCREMENT PRIMARY KEY,
  task_id INT NOT NULL,
  memo TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_task_memos_task
    FOREIGN KEY (task_id)
    REFERENCES tasks(task_id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
);
