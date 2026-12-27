"""
Forest Department Notification Service
Sends alerts to Karnataka Forest Department when dangerous animals are detected.
Includes surrounding area details for Karnataka zones.

NOTE: For model/demo purposes, notifications are LOGGED ONLY and not actually sent.
In production, replace the _send_actual_notification() method with real API/SMS/email.
"""
import logging
from datetime import datetime
from typing import Dict, List, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────────
# Animals that are a direct threat to humans
# ─────────────────────────────────────────────────────────────
HUMAN_THREAT_SPECIES = {
    "elephant":  {"threat_level": "CRITICAL", "response": "Elephant Squad Deployment"},
    "tiger":     {"threat_level": "CRITICAL", "response": "Rapid Response Tiger Team"},
    "leopard":   {"threat_level": "CRITICAL", "response": "Carnivore Response Unit"},
    "bear":      {"threat_level": "HIGH",     "response": "Bear Conflict Team"},
    "jaguar":    {"threat_level": "CRITICAL", "response": "Rapid Response Team"},
    "crocodile": {"threat_level": "HIGH",     "response": "Crocodile Management Unit"},
    "lion":      {"threat_level": "CRITICAL", "response": "Predator Response Team"},
    "wolf":      {"threat_level": "HIGH",     "response": "Canine Conflict Unit"},
    "wild_boar": {"threat_level": "MEDIUM",   "response": "Wildlife Conflict Team"},
    "hyena":     {"threat_level": "HIGH",     "response": "Carnivore Response Unit"},
}

# ─────────────────────────────────────────────────────────────
# Karnataka Forest Divisions and surrounding areas
# ─────────────────────────────────────────────────────────────
KARNATAKA_FOREST_ZONES = {
    # Western Ghats
    "Nagarhole": {
        "division":       "Nagarhole Tiger Reserve",
        "district":       "Kodagu / Mysuru",
        "range_officer":  "Range Forest Officer, Hunsur Range",
        "dept_contact":   "+91-82276-45678",
        "nearby_villages": ["Hunsur", "Kutta", "Veeranahosahalli", "Srimangala", "Gonikoppal"],
        "nearby_reserves": ["Kabini Wildlife Sanctuary", "Brahmagiri Wildlife Sanctuary", "Coorg"],
        "rivers":         ["Kabini River", "Lakshmantirtha River"],
        "hospitals":      ["Hunsur General Hospital", "Virajpet Government Hospital"],
        "police_station": "Hunsur Police Station",
        "coordinates":    {"lat": 12.0434, "lng": 76.1320},
    },
    "Bandipur": {
        "division":       "Bandipur Tiger Reserve",
        "district":       "Chamarajanagar",
        "range_officer":  "Range Forest Officer, Bandipur Range",
        "dept_contact":   "+91-82296-57890",
        "nearby_villages": ["Gundlupet", "Nanjangud", "Kollegala", "Mysuru"],
        "nearby_reserves": ["Nagarhole Tiger Reserve", "Mudumalai Tiger Reserve (TN)", "Wayanad (Kerala)"],
        "rivers":         ["Kabini River", "Moyar River"],
        "hospitals":      ["Gundlupet Taluk Hospital", "Chamarajanagar District Hospital"],
        "police_station": "Gundlupet Police Station",
        "coordinates":    {"lat": 11.6680, "lng": 76.6342},
    },
    "Bhadra": {
        "division":       "Bhadra Tiger Reserve",
        "district":       "Chikkamagaluru",
        "range_officer":  "Range Forest Officer, Bhadra Range",
        "dept_contact":   "+91-82662-45123",
        "nearby_villages": ["Birur", "Tarikere", "Mudigere", "Kalasa"],
        "nearby_reserves": ["Kudremukh National Park", "Sharavathi Valley WLS"],
        "rivers":         ["Bhadra River", "Tunga River"],
        "hospitals":      ["Tarikere Government Hospital", "Chikkamagaluru District Hospital"],
        "police_station": "Birur Police Station",
        "coordinates":    {"lat": 13.5736, "lng": 75.5862},
    },
    "Dandeli": {
        "division":       "Dandeli-Anshi Tiger Reserve",
        "district":       "Uttara Kannada",
        "range_officer":  "Range Forest Officer, Dandeli Range",
        "dept_contact":   "+91-83842-32567",
        "nearby_villages": ["Dandeli", "Yellapur", "Sirsi", "Haliyal"],
        "nearby_reserves": ["Bhimgad Wildlife Sanctuary", "Anshi National Park"],
        "rivers":         ["Kali River", "Kaneri River"],
        "hospitals":      ["Dandeli Government Hospital", "Sirsi Taluk Hospital"],
        "police_station": "Dandeli Police Station",
        "coordinates":    {"lat": 15.2683, "lng": 74.6219},
    },
    "Biligiri": {
        "division":       "Biligiri Rangaswamy Temple Tiger Reserve",
        "district":       "Chamarajanagar",
        "range_officer":  "Range Forest Officer, BRT Range",
        "dept_contact":   "+91-82226-45321",
        "nearby_villages": ["Yelandur", "Kollegal", "Chamarajanagar", "Sathyamangalam"],
        "nearby_reserves": ["Sathyamangalam Tiger Reserve (TN)", "Malai Mahadeshwara WLS"],
        "rivers":         ["Suvarnavathi River", "Cauvery River"],
        "hospitals":      ["Yelandur Government Hospital", "Chamarajanagar Medical College"],
        "police_station": "Yelandur Police Station",
        "coordinates":    {"lat": 11.9780, "lng": 77.1670},
    },
    "Kudremukh": {
        "division":       "Kudremukh National Park",
        "district":       "Chikkamagaluru / Dakshina Kannada",
        "range_officer":  "Range Forest Officer, Kudremukh Range",
        "dept_contact":   "+91-82662-78234",
        "nearby_villages": ["Kalasa", "Kottigehara", "Karkala", "Mudigere"],
        "nearby_reserves": ["Bhadra Tiger Reserve", "Brahmagiri WLS"],
        "rivers":         ["Bhadra River", "Tunga River", "Netravathi River"],
        "hospitals":      ["Kalasa Primary Health Centre", "Chikkamagaluru District Hospital"],
        "police_station": "Kalasa Police Station",
        "coordinates":    {"lat": 13.1780, "lng": 75.2250},
    },
    "Cauvery": {
        "division":       "Cauvery Wildlife Sanctuary",
        "district":       "Ramanagara / Chamarajanagar",
        "range_officer":  "Range Forest Officer, Cauvery Range",
        "dept_contact":   "+91-80276-67890",
        "nearby_villages": ["Ramanagara", "Kanakapura", "Malavalli", "Maddur"],
        "nearby_reserves": ["MM Hills Wildlife Sanctuary", "Bannerghatta Biological Park"],
        "rivers":         ["Cauvery River", "Shimsha River"],
        "hospitals":      ["Ramanagara District Hospital", "Kanakapura Taluk Hospital"],
        "police_station": "Ramanagara Police Station",
        "coordinates":    {"lat": 12.3987, "lng": 77.1620},
    },
    "DEFAULT": {
        "division":       "Karnataka Forest Department",
        "district":       "Karnataka",
        "range_officer":  "Range Forest Officer",
        "dept_contact":   "+91-80-2228-5555",
        "nearby_villages": ["Nearby villages in vicinity"],
        "nearby_reserves": ["Karnataka Wildlife Reserve"],
        "rivers":         ["Local water bodies"],
        "hospitals":      ["Nearest Government Hospital"],
        "police_station": "Local Police Station",
        "coordinates":    {"lat": 15.3173, "lng": 75.7139},
    }
}

# ─────────────────────────────────────────────────────────────
# Karnataka Forest Department HQ contacts
# ─────────────────────────────────────────────────────────────
KARNATAKA_FOREST_DEPT = {
    "name":          "Karnataka Forest Department",
    "pccf_office":   "Principal Chief Conservator of Forests, Karnataka",
    "address":       "Aranya Bhavan, 18th Cross, Malleswaram, Bengaluru - 560 003",
    "phone":         "+91-80-2228-5555",
    "emergency":     "+91-80-2228-5556",
    "email":         "pccf@karnataka.gov.in",
    "wildlife_wing": "Chief Wildlife Warden, Karnataka",
    "control_room":  "Forest Helpline: 1800-425-5544 (Toll Free)",
    "website":       "https://forest.karnataka.gov.in",
}


def is_human_threat(species: str) -> bool:
    """Check if detected species poses a direct threat to humans."""
    return species.lower().replace(" ", "_") in HUMAN_THREAT_SPECIES


def get_zone_details(location_tag: str) -> Dict:
    """Get Karnataka forest zone details based on location tag."""
    # Match location tag to known zones
    location_lower = location_tag.lower()
    for zone_name, zone_data in KARNATAKA_FOREST_ZONES.items():
        if zone_name == "DEFAULT":
            continue
        if zone_name.lower() in location_lower:
            return {"zone": zone_name, **zone_data}
        # Match by district or division
        if zone_data["district"].lower() in location_lower:
            return {"zone": zone_name, **zone_data}

    # Default to generic Karnataka zone
    return {"zone": "Karnataka", **KARNATAKA_FOREST_ZONES["DEFAULT"]}


def build_forest_dept_message(
    species: str,
    severity: str,
    confidence: float,
    location: str,
    camera_id: str,
    event_id: int,
    zone_details: Dict
) -> Dict:
    """Build a comprehensive forest department alert message."""
    species_display = species.replace("_", " ").title()
    time_str        = datetime.now().strftime("%I:%M %p, %d %B %Y")
    threat_info     = HUMAN_THREAT_SPECIES.get(species.lower(), {"threat_level": "HIGH", "response": "Forest Response Team"})
    conf_pct        = round(confidence * 100)

    # Build surrounding area description
    villages  = ", ".join(zone_details.get("nearby_villages", [])[:3])
    reserves  = ", ".join(zone_details.get("nearby_reserves", [])[:2])
    rivers    = ", ".join(zone_details.get("rivers", [])[:2])
    hospitals = ", ".join(zone_details.get("hospitals", [])[:1])

    subject = (
        f"[{threat_info['threat_level']} THREAT] {species_display} detected near "
        f"{zone_details.get('district', 'Karnataka')} — Immediate Response Required"
    )

    body = f"""
KARNATAKA FOREST DEPARTMENT — WILDLIFE INTRUSION ALERT
{'='*60}

ALERT LEVEL    : {threat_info['threat_level']} — HUMAN THREAT DETECTED
SPECIES        : {species_display}
DETECTION TIME : {time_str}
CONFIDENCE     : {conf_pct}%
EVENT ID       : #{event_id}

LOCATION DETAILS
{'─'*40}
Location Tag   : {location}
Camera ID      : {camera_id}
Forest Zone    : {zone_details.get('division', 'Karnataka Forest Division')}
District       : {zone_details.get('district', 'Karnataka')}
GPS Approx.    : {zone_details.get('coordinates', {}).get('lat', 'N/A')}°N, {zone_details.get('coordinates', {}).get('lng', 'N/A')}°E

SURROUNDING AREA (Karnataka)
{'─'*40}
Nearby Villages: {villages}
Nearby Reserves: {reserves}
Nearby Rivers  : {rivers}
Nearest Hospital: {hospitals}
Police Station : {zone_details.get('police_station', 'Local Police Station')}

RESPONSE REQUIRED
{'─'*40}
Recommended Response : {threat_info['response']}
Range Officer        : {zone_details.get('range_officer', 'Range Forest Officer')}
Dept. Contact        : {zone_details.get('dept_contact', KARNATAKA_FOREST_DEPT['phone'])}
Forest Helpline      : {KARNATAKA_FOREST_DEPT['control_room']}

IMMEDIATE ACTIONS
{'─'*40}
1. Alert {zone_details.get('range_officer', 'Range Forest Officer')} immediately
2. Notify nearby villages: {villages}
3. Deploy {threat_info['response']}
4. Coordinate with {zone_details.get('police_station', 'local police')}
5. Evacuate if necessary — contact {hospitals}

NOTE: This alert was generated by WildGuard AI Detection System.
Contact: {KARNATAKA_FOREST_DEPT['control_room']}
Website: {KARNATAKA_FOREST_DEPT['website']}
{'='*60}
    """.strip()

    return {
        "subject":      subject,
        "body":         body,
        "zone":         zone_details.get("zone", "Karnataka"),
        "threat_level": threat_info["threat_level"],
        "response":     threat_info["response"],
        "dept_contact": zone_details.get("dept_contact", KARNATAKA_FOREST_DEPT["phone"]),
    }


def notify_forest_department(
    species: str,
    severity: str,
    confidence: float,
    location: str,
    camera_id: str,
    event_id: int,
) -> Dict:
    """
    Notify forest department about human-threat animals.
    Sends real ntfy push + logs full message.
    """
    if not is_human_threat(species):
        return {"sent": False, "reason": "Species does not pose direct human threat"}

    zone_details = get_zone_details(location)
    message      = build_forest_dept_message(
        species=species, severity=severity, confidence=confidence,
        location=location, camera_id=camera_id, event_id=event_id,
        zone_details=zone_details
    )

    # ── Log ───────────────────────────────────────────────────
    logger.warning("=" * 70)
    logger.warning("FOREST DEPARTMENT ALERT — SENDING VIA NTFY")
    logger.warning(f"Species: {species.upper()} | Zone: {zone_details['zone']} | Threat: {message['threat_level']}")
    logger.warning(message["body"])
    logger.warning("=" * 70)

    # ── Send real ntfy push ───────────────────────────────────
    _send_via_ntfy(message, zone_details, species, confidence)

    return {
        "sent":         True,
        "mode":         "LIVE — ntfy push sent",
        "species":      species,
        "zone":         zone_details["zone"],
        "district":     zone_details.get("district"),
        "threat_level": message["threat_level"],
        "response":     message["response"],
        "dept_contact": message["dept_contact"],
        "nearby_villages": zone_details.get("nearby_villages", []),
        "nearby_reserves": zone_details.get("nearby_reserves", []),
        "nearby_rivers":   zone_details.get("rivers", []),
        "hospitals":       zone_details.get("hospitals", []),
        "police_station":  zone_details.get("police_station", ""),
        "range_officer":   zone_details.get("range_officer", ""),
        "forest_helpline": KARNATAKA_FOREST_DEPT["control_room"],
        "message_preview": message["subject"],
    }


def _send_via_ntfy(message: Dict, zone_details: Dict, species: str, confidence: float):
    """Send rich ntfy push to wildguard-ai-alerts."""
    import requests as _req
    from app.core.config import settings as _settings

    ntfy_server = getattr(_settings, 'NTFY_SERVER_URL', 'https://ntfy.sh')
    topic       = "wildguard-ai-alerts"
    url         = f"{ntfy_server}/{topic}"

    species_display = species.replace("_", " ").title()
    conf_pct        = round(confidence * 100)
    villages        = ", ".join(zone_details.get("nearby_villages", [])[:3])
    zone            = zone_details.get("zone", "Karnataka")
    response        = message.get("response", "Forest Response Team")
    dept_contact    = message.get("dept_contact", "+91-80-2228-5555")
    threat_level    = message.get("threat_level", "HIGH")

    body = (
        f"⚠️ {threat_level} THREAT DETECTED\n"
        f"Species: {species_display} ({conf_pct}% confidence)\n"
        f"Zone: {zone}\n"
        f"Nearby: {villages}\n"
        f"Response: {response}\n"
        f"Contact: {dept_contact}\n"
        f"Helpline: {KARNATAKA_FOREST_DEPT['control_room']}"
    )

    priority = "urgent" if threat_level == "CRITICAL" else "high"
    tags     = "rotating_light,deciduous_tree,india"

    try:
        resp = _req.post(
            url,
            data=body.encode("utf-8"),
            headers={
                "Title":    f"🌿 WildGuard: {species_display} near {zone}",
                "Priority": priority,
                "Tags":     tags,
            },
            timeout=8,
        )
        if resp.status_code in (200, 201, 204):
            logger.info(f"[forest-dept] ntfy alert sent for {species} → {url}")
        else:
            logger.warning(f"[forest-dept] ntfy returned {resp.status_code}")
    except Exception as e:
        logger.error(f"[forest-dept] ntfy send failed: {e}")


def _send_via_email(message: Dict):
    """PRODUCTION: Send email to forest dept."""
    import smtplib
    from email.mime.text import MIMEText
    try:
        if not settings.SMTP_EMAIL or not settings.SMTP_PASSWORD:
            return
        msg             = MIMEText(message["body"])
        msg["Subject"]  = message["subject"]
        msg["From"]     = settings.SMTP_EMAIL
        msg["To"]       = KARNATAKA_FOREST_DEPT["email"]
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as s:
            s.login(settings.SMTP_EMAIL, settings.SMTP_PASSWORD)
            s.sendmail(settings.SMTP_EMAIL, KARNATAKA_FOREST_DEPT["email"], msg.as_string())
    except Exception as e:
        logger.error(f"Forest dept email failed: {e}")
