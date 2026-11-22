"""
Comprehensive Unit Tests for SmartAttend AI ML Analytics & Reporting Engine (Phase 4).
"""

import time
import pytest
from ml_analytics.prediction.attendance_predictor import AttendancePredictor
from ml_analytics.anomaly_detection.fraud_detector import AttendanceAnomalyDetector
from ml_analytics.reports.report_generator import ExcelReportGenerator, PDFReportGenerator


def test_attendance_predictor_low_risk():
    predictor = AttendancePredictor(target_threshold_pct=75.0, total_semester_classes=40)
    student = {"id": "STU-001", "full_name": "Aarav Sharma", "department_id": "DEP-CS"}
    
    # 10 records: 9 present, 1 absent
    records = []
    for i in range(10):
        records.append({
            "student_id": "STU-001",
            "date": f"2026-11-{10+i:02d}",
            "status": "PRESENT" if i != 3 else "ABSENT",
        })

    pred = predictor.predict_student_risk(student, records, total_sessions_held=10)
    assert pred.current_attendance_pct == 90.0
    assert pred.risk_level == "LOW_RISK"
    assert pred.classes_needed_for_75_pct == 0
    assert pred.consecutive_absences == 0
    assert "Good standing" in pred.recommended_action


def test_attendance_predictor_high_risk():
    predictor = AttendancePredictor(target_threshold_pct=75.0, total_semester_classes=40)
    student = {"id": "STU-003", "full_name": "Rohan Gupta", "department_id": "DEP-CS"}

    # 10 records: 5 present, 5 absent (last 3 absent consecutively)
    records = []
    for i in range(10):
        records.append({
            "student_id": "STU-003",
            "date": f"2026-11-{10+i:02d}",
            "status": "PRESENT" if i < 5 else "ABSENT",
        })

    pred = predictor.predict_student_risk(student, records, total_sessions_held=10)
    assert pred.current_attendance_pct == 50.0
    assert pred.risk_level == "HIGH_RISK"
    assert pred.risk_score >= 60.0
    assert pred.consecutive_absences == 5
    assert pred.recent_trend == "DECLINING"
    assert pred.classes_needed_for_75_pct > 0
    assert "debarment" in pred.recommended_action.lower()


def test_session_forecast():
    predictor = AttendancePredictor()
    past_sessions = [
        {"total_enrolled": 50, "present_count": 45},
        {"total_enrolled": 50, "present_count": 46},
        {"total_enrolled": 50, "present_count": 44},
    ]
    forecast = predictor.forecast_session_attendance(past_sessions)
    assert forecast["predicted_attendance_pct"] > 80.0
    assert forecast["historical_sessions"] == 3


def test_impossible_travel_anomaly():
    detector = AttendanceAnomalyDetector()
    classrooms_map = {
        "CR-101": {"id": "CR-101", "name": "LH 101"},
        "CR-LAB": {"id": "CR-LAB", "name": "AI Lab 3"},
    }

    # Same student verified in LH 101 at 09:00:00 and AI Lab 3 at 09:00:20 (20 seconds later)
    records = [
        {
            "id": "REC-01",
            "student_id": "STU-001",
            "student_name": "Aarav Sharma",
            "classroom_id": "CR-101",
            "session_id": "SESS-01",
            "date": "2026-11-22",
            "timestamp": "2026-11-22 09:00:00",
            "status": "PRESENT",
        },
        {
            "id": "REC-02",
            "student_id": "STU-001",
            "student_name": "Aarav Sharma",
            "classroom_id": "CR-LAB",
            "session_id": "SESS-02",
            "date": "2026-11-22",
            "timestamp": "2026-11-22 09:00:20",
            "status": "PRESENT",
        },
    ]

    alerts = detector.detect_impossible_travel(records, classrooms_map)
    assert len(alerts) == 1
    assert alerts[0].anomaly_type == "IMPOSSIBLE_TRAVEL"
    assert alerts[0].severity == "CRITICAL"
    assert alerts[0].student_id == "STU-001"
    assert "Impossible physical transit" in alerts[0].description


def test_proxy_burst_anomaly():
    detector = AttendanceAnomalyDetector()
    # 4 distinct students within 1.0 second
    records = [
        {"id": "R1", "student_name": "Student A", "session_id": "SESS-01", "timestamp": "09:01:00.100"},
        {"id": "R2", "student_name": "Student B", "session_id": "SESS-01", "timestamp": "09:01:00.400"},
        {"id": "R3", "student_name": "Student C", "session_id": "SESS-01", "timestamp": "09:01:00.800"},
        {"id": "R4", "student_name": "Student D", "session_id": "SESS-01", "timestamp": "09:01:01.100"},
    ]

    alerts = detector.detect_proxy_clusters(records, window_seconds=2.0)
    assert len(alerts) >= 1
    assert alerts[0].anomaly_type == "PROXY_BURST"
    assert alerts[0].severity == "HIGH"


def test_excel_report_generator():
    session = {
        "id": "SESS-TEST-01",
        "subject_name": "Computer Vision & Biometrics",
        "classroom_name": "Lecture Hall 101",
        "faculty_name": "Dr. Ramesh Kumar",
        "date": "2026-11-22",
        "start_time": "09:00",
        "end_time": "10:00",
        "status": "COMPLETED",
    }
    records = [
        {
            "student_id": "CS2401",
            "student_name": "Aarav Sharma",
            "status": "PRESENT",
            "is_late": False,
            "timestamp": "2026-11-22 09:04:12",
            "verification_method": "FACE_RECOGNITION",
            "confidence_score": 98.5,
        },
        {
            "student_id": "CS2402",
            "student_name": "Diya Patel",
            "status": "PRESENT",
            "is_late": True,
            "timestamp": "2026-11-22 09:12:00",
            "verification_method": "FACE_RECOGNITION",
            "confidence_score": 97.8,
        },
        {
            "student_id": "CS2403",
            "student_name": "Rohan Gupta",
            "status": "ABSENT",
            "is_late": False,
            "timestamp": None,
            "verification_method": "NONE",
            "confidence_score": 0.0,
        },
    ]

    xlsx_bytes = ExcelReportGenerator.generate_session_report(session, records)
    assert len(xlsx_bytes) > 1000
    # ZIP/XLSX magic number is PK\x03\x04
    assert xlsx_bytes[:4] == b"PK\x03\x04"


def test_pdf_report_generator():
    session = {
        "id": "SESS-TEST-01",
        "subject_name": "Computer Vision & Biometrics",
        "classroom_name": "Lecture Hall 101",
        "faculty_name": "Dr. Ramesh Kumar",
        "date": "2026-11-22",
        "start_time": "09:00",
        "end_time": "10:00",
        "status": "COMPLETED",
    }
    records = [
        {
            "student_id": "CS2401",
            "student_name": "Aarav Sharma",
            "status": "PRESENT",
            "is_late": False,
            "timestamp": "2026-11-22 09:04:12",
            "verification_method": "FACE_RECOGNITION",
            "confidence_score": 98.5,
        },
        {
            "student_id": "CS2402",
            "student_name": "Diya Patel",
            "status": "PRESENT",
            "is_late": False,
            "timestamp": "2026-11-22 09:05:00",
            "verification_method": "FACE_RECOGNITION",
            "confidence_score": 97.2,
        },
    ]

    pdf_bytes = PDFReportGenerator.generate_session_report(session, records)
    assert len(pdf_bytes) > 1000
    # PDF magic number is %PDF
    assert pdf_bytes[:4] == b"%PDF"
