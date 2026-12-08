from dataclasses import dataclass


@dataclass
class Subject:
    subject_id: int
    subject_name: str
    description: str
    created_at: str


@dataclass
class Task:
    task_id: int
    subject_id: int
    title: str
    content: str
    priority: str
    status: str
    due_date: str
    created_at: str


@dataclass
class StudyPlan:
    plan_id: int
    subject_id: int
    plan_title: str
    plan_date: str
    start_time: str
    end_time: str
    memo: str
    created_at: str


@dataclass
class StudyLog:
    log_id: int
    subject_id: int
    study_date: str
    study_time: int
    content: str
    created_at: str


@dataclass
class TaskMemo:
    memo_id: int
    task_id: int
    memo: str
    created_at: str
