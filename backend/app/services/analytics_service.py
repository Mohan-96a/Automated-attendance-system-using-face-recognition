"""
SmartAttend AI - Analytics & Reporting Service.
Aggregates attendance records, runs ML risk predictions, detects proxy anomalies,
and coordinates Excel/PDF report generation.
"""

import time
import logging
from typing import Dict, List, Any, Optional

from backend.app.database.mongodb import db_manager
from ml_analytics.prediction.attendance_predictor import AttendancePredictor
from ml_analytics.anomaly_detection.fraud_detector import AttendanceAnomalyDetector
from ml_analytics.reports.report_generator import ExcelReportGenerator, PDFReportGenerator

logger = logging.getLogger("SmartAttend.AnalyticsService")

_predictor = AttendancePredictor(target_threshold_pct=75.0, total_semester_classes=45)
_anomaly_detector = AttendanceAnomalyDetector()


class AnalyticsService:
    @staticmethod
    async def get_dashboard_overview() -> Dict[str, Any]:
        """Calculates system-wide summary metrics for Admin and Faculty dashboards."""
        stu_col = db_manager.get_collection("students")
        fac_col = db_manager.get_collection("faculty")
        cr_col = db_manager.get_collection("classrooms")
        sess_col = db_manager.get_collection("attendance_sessions")
        rec_col = db_manager.get_collection("attendance_records")

        students = await stu_col.find({})
        faculty = await fac_col.find({})
        classrooms = await cr_col.find({})
        sessions = await sess_col.find({})
        records = await rec_col.find({})

        total_students = len(students)
        total_faculty = len(faculty)
        total_classrooms = len(classrooms)
        total_sessions = len(sessions)

        # Average attendance percentage
        present_count = sum(1 for r in records if r.get("status", "").upper() == "PRESENT")
        total_records = len(records)
        avg_attendance_pct = round((present_count / max(1, total_records)) * 100.0, 1)

        # At-risk students (< 75%)
        at_risk_count = 0
        for s in students:
            pct = s.get("overall_attendance_pct", 100.0)
            if pct < 75.0:
                at_risk_count += 1

        # Sessions by date trend (last 7 days)
        date_trends = {}
        for s in sessions:
            d = s.get("date") or "N/A"
            if d not in date_trends:
                date_trends[d] = {"date": d, "total": 0, "present": 0}
            date_trends[d]["total"] += s.get("total_enrolled", 0)
            date_trends[d]["present"] += s.get("present_count", 0)

        trend_list = []
        for d, vals in sorted(date_trends.items()):
            rate = round((vals["present"] / max(1, vals["total"])) * 100.0, 1)
            trend_list.append({"date": d, "rate": rate, "present": vals["present"], "total": vals["total"]})

        return {
            "total_students": total_students,
            "total_faculty": total_faculty,
            "total_classrooms": total_classrooms,
            "total_sessions": total_sessions,
            "total_attendance_records": total_records,
            "average_attendance_pct": avg_attendance_pct,
            "at_risk_students_count": at_risk_count,
            "recent_attendance_trends": trend_list,
        }

    @staticmethod
    async def get_at_risk_students() -> List[Dict[str, Any]]:
        """Identifies students at risk using the ML predictive absenteeism model."""
        stu_col = db_manager.get_collection("students")
        rec_col = db_manager.get_collection("attendance_records")
        sess_col = db_manager.get_collection("attendance_sessions")

        students = await stu_col.find({})
        all_records = await rec_col.find({})
        all_sessions = await sess_col.find({})
        total_sessions_count = len(all_sessions)

        # Map records by student_id
        records_by_student: Dict[str, List[Dict[str, Any]]] = {}
        for r in all_records:
            sid = r.get("student_id")
            if sid:
                records_by_student.setdefault(sid, []).append(r)

        predictions = []
        for s in students:
            sid = s.get("id")
            s_recs = records_by_student.get(sid, [])
            pred = _predictor.predict_student_risk(s, s_recs, total_sessions_held=total_sessions_count)
            # Include in list if high or moderate risk, or overall pct < 75
            if pred.risk_level in ("HIGH_RISK", "MODERATE_RISK") or pred.current_attendance_pct < 75.0:
                predictions.append(pred.to_dict())

        # Sort by highest risk score descending
        predictions.sort(key=lambda x: x["risk_score"], reverse=True)
        return predictions

    @staticmethod
    async def get_anomalies() -> List[Dict[str, Any]]:
        """Runs the anomaly detection engine to detect proxy and impossible transit patterns."""
        rec_col = db_manager.get_collection("attendance_records")
        cr_col = db_manager.get_collection("classrooms")

        records = await rec_col.find({})
        classrooms = await cr_col.find({})

        alerts = _anomaly_detector.scan_all_anomalies(records, classrooms)
        return [a.to_dict() for a in alerts]

    @staticmethod
    async def get_student_ml_trajectory(student_id: str) -> Optional[Dict[str, Any]]:
        """Returns deep ML absenteeism forecast for a single student."""
        stu_col = db_manager.get_collection("students")
        rec_col = db_manager.get_collection("attendance_records")
        sess_col = db_manager.get_collection("attendance_sessions")

        student = await stu_col.find_one({"id": student_id})
        if not student:
            return None

        records = await rec_col.find({"student_id": student_id})
        sessions = await sess_col.find({})

        pred = _predictor.predict_student_risk(student, records, total_sessions_held=len(sessions))
        return {
            "prediction": pred.to_dict(),
            "record_history": records,
        }

    @staticmethod
    async def export_session_excel(session_id: str) -> bytes:
        """Generates downloadable Excel (.xlsx) file for an attendance session."""
        sess_col = db_manager.get_collection("attendance_sessions")
        rec_col = db_manager.get_collection("attendance_records")

        session = await sess_col.find_one({"id": session_id})
        if not session:
            # Create a mock session object if not found
            session = {"id": session_id, "subject_name": "General Session", "date": time.strftime("%Y-%m-%d")}

        records = await rec_col.find({"session_id": session_id})
        return ExcelReportGenerator.generate_session_report(session, records)

    @staticmethod
    async def export_session_pdf(session_id: str) -> bytes:
        """Generates downloadable PDF (.pdf) file for an attendance session."""
        sess_col = db_manager.get_collection("attendance_sessions")
        rec_col = db_manager.get_collection("attendance_records")

        session = await sess_col.find_one({"id": session_id})
        if not session:
            session = {"id": session_id, "subject_name": "General Session", "date": time.strftime("%Y-%m-%d")}

        records = await rec_col.find({"session_id": session_id})
        return PDFReportGenerator.generate_session_report(session, records)
