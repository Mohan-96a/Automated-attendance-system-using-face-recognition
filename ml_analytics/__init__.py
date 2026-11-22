"""
SmartAttend AI - Machine Learning, Predictive Analytics & Reporting Package.
"""

from ml_analytics.prediction.attendance_predictor import AttendancePredictor, StudentRiskPrediction
from ml_analytics.anomaly_detection.fraud_detector import AttendanceAnomalyDetector, AnomalyAlert
from ml_analytics.reports.report_generator import ExcelReportGenerator, PDFReportGenerator

__all__ = [
    "AttendancePredictor",
    "StudentRiskPrediction",
    "AttendanceAnomalyDetector",
    "AnomalyAlert",
    "ExcelReportGenerator",
    "PDFReportGenerator",
]
