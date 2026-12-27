"""
Email Alert Service — Gmail SMTP
"""
import smtplib, logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders
from pathlib import Path
from datetime import datetime
from app.core.config import settings

logger = logging.getLogger(__name__)


def send_alert_email(
    species: str, severity: str, confidence: float,
    location: str, camera_id: str, event_id: int,
    annotated_image_path: Path = None
) -> bool:
    if not settings.EMAIL_ENABLED:
        return False
    if not settings.SMTP_EMAIL or not settings.SMTP_PASSWORD or not settings.EMAIL_TO:
        logger.warning("Email not configured — skipping email alert")
        return False
    if severity not in settings.EMAIL_SEVERITIES:
        return False

    try:
        species_display = species.replace("_", " ").title()
        time_str        = datetime.now().strftime("%I:%M %p, %d %b %Y")
        severity_color  = "#ef4444" if severity == "HIGH" else "#f59e0b" if severity == "MEDIUM" else "#22c55e"
        subject         = f"[WildGuard {severity} ALERT] {species_display} detected at {location}"

        html = f"""
        <html><body style="font-family:Arial,sans-serif;background:#0a0a0a;color:#f5f5f5;padding:20px;">
        <div style="max-width:600px;margin:0 auto;background:#161616;border-radius:10px;overflow:hidden;border:1px solid #242424;">
          <div style="background:linear-gradient(135deg,#16a34a,#15803d);padding:20px;text-align:center;">
            <h1 style="margin:0;color:#fff;font-size:24px;">🛡️ WildGuard AI</h1>
            <p style="margin:5px 0 0;color:rgba(255,255,255,0.8);font-size:14px;">Wildlife Intrusion Detection Alert</p>
          </div>
          <div style="padding:25px;">
            <div style="background:{severity_color}22;border:1px solid {severity_color};border-radius:8px;padding:15px;margin-bottom:20px;text-align:center;">
              <span style="color:{severity_color};font-size:28px;font-weight:bold;">{severity} ALERT</span>
              <p style="color:{severity_color};margin:5px 0 0;font-size:16px;">{species_display} Detected!</p>
            </div>
            <table style="width:100%;border-collapse:collapse;">
              <tr><td style="padding:10px;border-bottom:1px solid #242424;color:#a3a3a3;width:40%;">Species</td>
                  <td style="padding:10px;border-bottom:1px solid #242424;color:#f5f5f5;font-weight:bold;">{species_display}</td></tr>
              <tr><td style="padding:10px;border-bottom:1px solid #242424;color:#a3a3a3;">Confidence</td>
                  <td style="padding:10px;border-bottom:1px solid #242424;color:#22c55e;font-weight:bold;">{confidence*100:.1f}%</td></tr>
              <tr><td style="padding:10px;border-bottom:1px solid #242424;color:#a3a3a3;">Location</td>
                  <td style="padding:10px;border-bottom:1px solid #242424;color:#f5f5f5;">{location}</td></tr>
              <tr><td style="padding:10px;border-bottom:1px solid #242424;color:#a3a3a3;">Camera</td>
                  <td style="padding:10px;border-bottom:1px solid #242424;color:#f5f5f5;">{camera_id}</td></tr>
              <tr><td style="padding:10px;border-bottom:1px solid #242424;color:#a3a3a3;">Time</td>
                  <td style="padding:10px;border-bottom:1px solid #242424;color:#f5f5f5;">{time_str}</td></tr>
              <tr><td style="padding:10px;color:#a3a3a3;">Event ID</td>
                  <td style="padding:10px;color:#f5f5f5;">#{event_id}</td></tr>
            </table>
            <div style="margin-top:20px;padding:15px;background:#0a0a0a;border-radius:8px;text-align:center;">
              <p style="color:#a3a3a3;margin:0;font-size:13px;">
                {"⚠️ IMMEDIATE ACTION REQUIRED — Evacuate area and contact field rangers." if severity=="HIGH" else "⚠️ Monitor the situation and prepare response team." if severity=="MEDIUM" else "ℹ️ Log the incident and continue monitoring."}
              </p>
            </div>
          </div>
          <div style="background:#111;padding:15px;text-align:center;border-top:1px solid #242424;">
            <p style="color:#595959;margin:0;font-size:12px;">WildGuard AI — Wildlife Intrusion Detection System</p>
          </div>
        </div>
        </body></html>
        """

        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"]    = settings.SMTP_EMAIL
        msg["To"]      = settings.EMAIL_TO
        msg.attach(MIMEText(html, "html"))

        # Attach annotated image if available
        if annotated_image_path and Path(annotated_image_path).exists():
            with open(annotated_image_path, "rb") as f:
                part = MIMEBase("application", "octet-stream")
                part.set_payload(f.read())
            encoders.encode_base64(part)
            part.add_header("Content-Disposition", f'attachment; filename="wildguard_event_{event_id}.jpg"')
            msg.attach(part)

        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(settings.SMTP_EMAIL, settings.SMTP_PASSWORD)
            server.sendmail(settings.SMTP_EMAIL, settings.EMAIL_TO, msg.as_string())

        logger.info(f"Email alert sent for {species_display} to {settings.EMAIL_TO}")
        return True

    except Exception as e:
        logger.error(f"Email send failed: {e}")
        return False
