"""
SmartAttend AI - Analytics & Reporting API Routes.
Exposes ML attendance predictions, proxy anomaly alerts, and Excel/PDF report downloads.
"""

from fastapi import APIRouter, Depends, HTTPException, status, Response
from fastapi.responses import StreamingResponse
import io

from backend.app.services.analytics_service import AnalyticsService
from backend.app.middleware.auth_middleware import get_current_user, require_roles

router = APIRouter(prefix="/analytics", tags=["Analytics & ML"])


@router.get("/overview")
async def get_analytics_overview(current_user: dict = Depends(get_current_user)):
    """Returns high-level attendance KPIs and trend metrics."""
    return await AnalyticsService.get_dashboard_overview()


@router.get("/at-risk")
async def get_at_risk_students(current_user: dict = Depends(get_current_user)):
    """
    Returns students identified as at-risk of debarment (< 75% attendance)
    using the ML predictive model.
    """
    return await AnalyticsService.get_at_risk_students()


@router.get("/anomalies")
async def get_detected_anomalies(
    current_user: dict = Depends(require_roles(["admin", "faculty"]))
):
    """Returns detected proxy attendance bursts and impossible physical travel anomalies."""
    return await AnalyticsService.get_anomalies()


@router.get("/student/{student_id}")
async def get_student_ml_trajectory(
    student_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Returns predictive trajectory and historical trend analysis for a student."""
    res = await AnalyticsService.get_student_ml_trajectory(student_id)
    if not res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    return res


@router.get("/reports/session/{session_id}/excel")
async def export_session_excel(
    session_id: str,
    current_user: dict = Depends(require_roles(["admin", "faculty"])),
):
    """Generates and downloads a styled Excel (.xlsx) attendance register."""
    excel_bytes = await AnalyticsService.export_session_excel(session_id)
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="attendance_{session_id}.xlsx"'},
    )


@router.get("/reports/session/{session_id}/pdf")
async def export_session_pdf(
    session_id: str,
    current_user: dict = Depends(require_roles(["admin", "faculty"])),
):
    """Generates and downloads an official PDF (.pdf) attendance report."""
    pdf_bytes = await AnalyticsService.export_session_pdf(session_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="attendance_{session_id}.pdf"'},
    )
