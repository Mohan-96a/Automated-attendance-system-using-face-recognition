"""
SmartAttend AI - Machine Learning Attendance & Absenteeism Prediction Engine.
Uses student historical attendance vectors, recent temporal trends, and weekday patterns
to forecast upcoming attendance risk, predict end-of-semester attendance percentage,
and identify students at risk of falling below the 75% mandatory threshold.
"""

import math
import logging
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass, asdict

logger = logging.getLogger("SmartAttend.MLPredictor")


@dataclass
class StudentRiskPrediction:
    student_id: str
    student_name: str
    department_id: str
    current_attendance_pct: float
    total_classes_held: int
    total_attended: int
    projected_final_pct: float
    risk_score: float  # 0 to 100 (higher = higher risk)
    risk_level: str    # "HIGH_RISK", "MODERATE_RISK", "LOW_RISK"
    consecutive_absences: int
    recent_trend: str  # "DECLINING", "STABLE", "IMPROVING"
    classes_needed_for_75_pct: int
    key_factors: List[str]
    recommended_action: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class AttendancePredictor:
    """
    Predictive analytics engine for student attendance and absenteeism risks.
    Combines weighted recency heuristics and classification thresholds.
    """

    def __init__(self, target_threshold_pct: float = 75.0, total_semester_classes: int = 45):
        self.target_threshold = target_threshold_pct
        self.total_semester_classes = total_semester_classes

    def calculate_recent_trend(self, records: List[Dict[str, Any]]) -> Tuple[str, int]:
        """
        Analyzes the last 5 records of a student to evaluate direction of attendance trend
        and count consecutive absences.
        """
        if not records:
            return "STABLE", 0

        # Sort chronologically by date/timestamp
        sorted_records = sorted(records, key=lambda r: r.get("date", ""))
        recent = sorted_records[-5:] if len(sorted_records) >= 5 else sorted_records

        # Count consecutive absences from most recent backwards
        consecutive_absences = 0
        for r in reversed(sorted_records):
            if r.get("status", "").upper() == "ABSENT":
                consecutive_absences += 1
            else:
                break

        # If consecutive absences are accumulating, that is a clear declining trend
        if consecutive_absences >= 3:
            return "DECLINING", consecutive_absences

        # Calculate slope/trend over the recent window
        if len(recent) < 2:
            return "STABLE", consecutive_absences

        first_half = recent[: len(recent) // 2]
        second_half = recent[len(recent) // 2 :]

        first_pct = (
            sum(1 for r in first_half if r.get("status", "").upper() == "PRESENT")
            / max(1, len(first_half))
        )
        second_pct = (
            sum(1 for r in second_half if r.get("status", "").upper() == "PRESENT")
            / max(1, len(second_half))
        )

        diff = second_pct - first_pct
        if diff <= -0.15:
            trend = "DECLINING"
        elif diff >= 0.15:
            trend = "IMPROVING"
        else:
            trend = "STABLE"

        return trend, consecutive_absences

    def predict_student_risk(
        self,
        student: Dict[str, Any],
        student_records: List[Dict[str, Any]],
        total_sessions_held: Optional[int] = None,
    ) -> StudentRiskPrediction:
        """
        Calculates comprehensive risk assessment and projected attendance for a student.
        """
        total_records = len(student_records)
        held = total_sessions_held if (total_sessions_held and total_sessions_held > 0) else max(1, total_records)
        attended = sum(1 for r in student_records if r.get("status", "").upper() == "PRESENT")
        
        current_pct = round((attended / held) * 100.0, 1) if held > 0 else 100.0
        trend, consecutive_absences = self.calculate_recent_trend(student_records)

        # Estimate remaining classes in semester
        remaining_classes = max(0, self.total_semester_classes - held)

        # Weighting recent momentum into projected future attendance probability
        if trend == "DECLINING":
            future_attendance_prob = max(0.20, (current_pct / 100.0) - 0.15)
        elif trend == "IMPROVING":
            future_attendance_prob = min(0.95, (current_pct / 100.0) + 0.10)
        else:
            future_attendance_prob = current_pct / 100.0

        projected_total_attended = attended + (remaining_classes * future_attendance_prob)
        total_potential_classes = held + remaining_classes
        projected_final_pct = (
            round((projected_total_attended / max(1, total_potential_classes)) * 100.0, 1)
        )

        # Classes needed to reach target threshold (75%)
        # Formula: (attended + needed) / (held + needed) >= target_threshold / 100
        # attended + needed >= target * held + target * needed
        # needed * (1 - target) >= target * held - attended
        target_ratio = self.target_threshold / 100.0
        numerator = (target_ratio * held) - attended
        denominator = 1.0 - target_ratio
        if numerator <= 0:
            classes_needed = 0
        else:
            classes_needed = math.ceil(numerator / denominator)

        # Compute Composite Risk Score (0 to 100)
        # Factors: current shortfall from 75%, consecutive absences, negative trend
        base_shortfall = max(0.0, self.target_threshold - current_pct) * 2.0  # up to ~50-60 pts
        absence_penalty = min(25.0, consecutive_absences * 8.0)              # up to 25 pts
        trend_penalty = 15.0 if trend == "DECLINING" else (0.0 if trend == "STABLE" else -5.0)

        risk_score = min(100.0, max(0.0, round(base_shortfall + absence_penalty + trend_penalty, 1)))

        # Categorize Risk Level
        if risk_score >= 60.0 or current_pct < 65.0:
            risk_level = "HIGH_RISK"
        elif risk_score >= 30.0 or current_pct < 75.0:
            risk_level = "MODERATE_RISK"
        else:
            risk_level = "LOW_RISK"

        # Key factors & recommendations
        key_factors = []
        if current_pct < self.target_threshold:
            key_factors.append(f"Current attendance ({current_pct}%) is below mandatory {self.target_threshold}%")
        if consecutive_absences >= 2:
            key_factors.append(f"Currently on a streak of {consecutive_absences} consecutive absences")
        if trend == "DECLINING":
            key_factors.append("Attendance rate has dropped sharply over the last 5 sessions")
        if not key_factors:
            key_factors.append(f"Consistent attendance record ({current_pct}% overall)")

        if risk_level == "HIGH_RISK":
            recommended_action = (
                f"Urgent: Issue formal debarment warning. Student must attend next {classes_needed} consecutive classes to recover."
            )
        elif risk_level == "MODERATE_RISK":
            recommended_action = (
                f"Advisory: Send attendance reminder notification. Minimum {classes_needed} classes needed to reach 75%."
            )
        else:
            recommended_action = "Good standing: Continue maintaining current attendance pace."

        return StudentRiskPrediction(
            student_id=student.get("id", ""),
            student_name=student.get("full_name", ""),
            department_id=student.get("department_id", "DEP-CS"),
            current_attendance_pct=current_pct,
            total_classes_held=held,
            total_attended=attended,
            projected_final_pct=projected_final_pct,
            risk_score=risk_score,
            risk_level=risk_level,
            consecutive_absences=consecutive_absences,
            recent_trend=trend,
            classes_needed_for_75_pct=classes_needed,
            key_factors=key_factors,
            recommended_action=recommended_action,
        )

    def forecast_session_attendance(self, past_sessions: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Forecasts expected attendance count and percentage for next classroom session
        based on day-of-week historical averages and recent trends.
        """
        if not past_sessions:
            return {"predicted_attendance_pct": 85.0, "confidence": "LOW", "historical_sessions": 0}

        rates = []
        for s in past_sessions:
            enrolled = s.get("total_enrolled", 0)
            present = s.get("present_count", 0)
            if enrolled > 0:
                rates.append((present / enrolled) * 100.0)

        if not rates:
            return {"predicted_attendance_pct": 85.0, "confidence": "LOW", "historical_sessions": 0}

        # Exponential moving average favoring recent sessions
        weights = [1.5 ** i for i in range(len(rates))]
        weighted_avg = sum(r * w for r, w in zip(rates, weights)) / sum(weights)

        return {
            "predicted_attendance_pct": round(weighted_avg, 1),
            "historical_mean_pct": round(sum(rates) / len(rates), 1),
            "historical_sessions": len(past_sessions),
            "confidence": "HIGH" if len(past_sessions) >= 5 else "MEDIUM",
        }
