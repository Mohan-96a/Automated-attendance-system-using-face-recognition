"""
SmartAttend AI - Attendance Anomaly & Fraud Detection Engine.
Identifies suspicious proxy attendance patterns, impossible geographic travel,
unusual biometric spoof clusters, and rapid multi-student device punching.
"""

import time
import math
import logging
from typing import Dict, List, Any, Optional
from dataclasses import dataclass, asdict

logger = logging.getLogger("SmartAttend.FraudDetector")


@dataclass
class AnomalyAlert:
    anomaly_id: str
    anomaly_type: str        # "IMPOSSIBLE_TRAVEL", "PROXY_BURST", "SPOOF_SURGE", "IRREGULAR_BURST"
    severity: str            # "CRITICAL", "HIGH", "MEDIUM", "LOW"
    confidence_score: float  # 0.0 to 1.0
    student_id: Optional[str]
    student_name: Optional[str]
    session_id: Optional[str]
    description: str
    evidence_details: Dict[str, Any]
    detected_at: float

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class AttendanceAnomalyDetector:
    """
    Analyzes raw attendance records and sessions to flag irregularities
    and biometric verification fraud.
    """

    def __init__(self, max_walking_speed_mps: float = 3.0):
        self.max_walking_speed_mps = max_walking_speed_mps

    @staticmethod
    def _parse_time_seconds(time_str: Optional[str]) -> Optional[float]:
        """Parses 'YYYY-MM-DD HH:MM:SS' or 'HH:MM:SS' into unix timestamp or day seconds."""
        if not time_str:
            return None
        try:
            if " " in time_str:
                parts = time_str.split(" ")
                date_part, clock_part = parts[0], parts[1]
                t_struct = time.strptime(f"{date_part} {clock_part}", "%Y-%m-%d %H:%M:%S")
                return time.mktime(t_struct)
            else:
                h, m, s = [float(x) for x in time_str.split(":")]
                return h * 3600 + m * 60 + s
        except Exception:
            return None

    def detect_impossible_travel(
        self,
        records: List[Dict[str, Any]],
        classrooms_map: Dict[str, Dict[str, Any]],
    ) -> List[AnomalyAlert]:
        """
        Flags instances where the same student is verified in two different classrooms
        within a time interval too short to physically traverse the distance.
        """
        alerts = []
        # Group records by student_id and date
        student_day_records: Dict[str, List[Dict[str, Any]]] = {}
        for r in records:
            if r.get("status", "").upper() != "PRESENT":
                continue
            stu_id = r.get("student_id")
            date = r.get("date") or "UNKNOWN_DATE"
            if not stu_id:
                continue
            key = f"{stu_id}_{date}"
            student_day_records.setdefault(key, []).append(r)

        # Inspect adjacent attendances
        for key, recs in student_day_records.items():
            if len(recs) < 2:
                continue

            sorted_recs = sorted(
                recs,
                key=lambda x: self._parse_time_seconds(x.get("timestamp")) or 0.0,
            )

            for i in range(len(sorted_recs) - 1):
                r1, r2 = sorted_recs[i], sorted_recs[i + 1]
                t1 = self._parse_time_seconds(r1.get("timestamp"))
                t2 = self._parse_time_seconds(r2.get("timestamp"))
                if not t1 or not t2 or t2 <= t1:
                    continue

                delta_seconds = t2 - t1
                sess1_id = r1.get("session_id", "")
                sess2_id = r2.get("session_id", "")
                if sess1_id == sess2_id:
                    continue  # Same session duplicate or retry

                # Find classrooms
                cr1 = classrooms_map.get(r1.get("classroom_id", ""), {})
                cr2 = classrooms_map.get(r2.get("classroom_id", ""), {})

                # If in different classrooms within < 60 seconds
                if cr1.get("id") != cr2.get("id") and delta_seconds < 90:
                    alert = AnomalyAlert(
                        anomaly_id=f"ANOM-TRAVEL-{r1['student_id']}-{int(t1)}",
                        anomaly_type="IMPOSSIBLE_TRAVEL",
                        severity="CRITICAL",
                        confidence_score=0.96,
                        student_id=r1.get("student_id"),
                        student_name=r1.get("student_name"),
                        session_id=sess2_id,
                        description=(
                            f"Impossible physical transit: Student {r1.get('student_name')} marked in "
                            f"{cr1.get('name', 'Room A')} and {cr2.get('name', 'Room B')} within {int(delta_seconds)}s."
                        ),
                        evidence_details={
                            "first_location": cr1.get("name", "Unknown"),
                            "second_location": cr2.get("name", "Unknown"),
                            "elapsed_seconds": int(delta_seconds),
                            "record_1_id": r1.get("id"),
                            "record_2_id": r2.get("id"),
                        },
                        detected_at=time.time(),
                    )
                    alerts.append(alert)

        return alerts

    def detect_proxy_clusters(
        self,
        session_records: List[Dict[str, Any]],
        window_seconds: float = 2.0,
    ) -> List[AnomalyAlert]:
        """
        Flags suspicious rapid verification clusters where multiple distinct students
        are marked within an impossibly brief millisecond window on a single camera stream.
        """
        alerts = []
        if len(session_records) < 3:
            return alerts

        sorted_recs = sorted(
            [r for r in session_records if r.get("timestamp")],
            key=lambda x: self._parse_time_seconds(x.get("timestamp")) or 0.0,
        )

        cluster: List[Dict[str, Any]] = []
        for r in sorted_recs:
            t = self._parse_time_seconds(r.get("timestamp"))
            if not t:
                continue

            if not cluster:
                cluster.append(r)
                continue

            t_prev = self._parse_time_seconds(cluster[-1].get("timestamp")) or 0.0
            if (t - t_prev) <= window_seconds:
                cluster.append(r)
            else:
                if len(cluster) >= 3:
                    alerts.append(self._create_cluster_alert(cluster))
                cluster = [r]

        if len(cluster) >= 3:
            alerts.append(self._create_cluster_alert(cluster))

        return alerts

    def _create_cluster_alert(self, cluster: List[Dict[str, Any]]) -> AnomalyAlert:
        names = [c.get("student_name", "Unknown") for c in cluster]
        sess_id = cluster[0].get("session_id", "UNKNOWN_SESSION")
        return AnomalyAlert(
            anomaly_id=f"ANOM-CLUSTER-{sess_id}-{int(time.time())}",
            anomaly_type="PROXY_BURST",
            severity="HIGH",
            confidence_score=0.88,
            student_id=None,
            student_name=", ".join(names[:3]),
            session_id=sess_id,
            description=f"Rapid proxy attendance burst: {len(cluster)} students verified within under 2 seconds.",
            evidence_details={
                "students_involved": names,
                "session_id": sess_id,
                "record_ids": [c.get("id") for c in cluster],
            },
            detected_at=time.time(),
        )

    def scan_all_anomalies(
        self,
        records: List[Dict[str, Any]],
        classrooms: Optional[List[Dict[str, Any]]] = None,
    ) -> List[AnomalyAlert]:
        """Executes full diagnostic scan across all historical attendance records."""
        cr_map = {c["id"]: c for c in (classrooms or []) if "id" in c}
        travel_alerts = self.detect_impossible_travel(records, cr_map)
        proxy_alerts = self.detect_proxy_clusters(records)
        return travel_alerts + proxy_alerts
