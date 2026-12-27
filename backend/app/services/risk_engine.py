from datetime import datetime
from typing import List, Dict, Tuple

# Species Inherent Hazard Matrix
# (Species -> Inherent Severity & Base Ecological Danger Description)
SPECIES_HAZARD_MAP = {
    "elephant": {
        "hazard": "HIGH",
        "weight": 3.0,
        "hazard_desc": "High physical danger, massive agricultural destruction, and human safety threat"
    },
    "leopard": {
        "hazard": "HIGH",
        "weight": 3.0,
        "hazard_desc": "Apex predator presenting immediate threat to humans and livestock"
    },
    "bear": {
        "hazard": "HIGH",
        "weight": 3.0,
        "hazard_desc": "Aggressive omnivore capable of inflicting critical injuries"
    },
    "wild_boar": {
        "hazard": "MEDIUM",
        "weight": 2.0,
        "hazard_desc": "Significant crop raiding and agricultural damage; aggressive when startled"
    },
    "monkey": {
        "hazard": "LOW",
        "weight": 1.2,
        "hazard_desc": "Settlement nuisance, crop raiding and potential disease vector"
    },
    "deer": {
        "hazard": "LOW",
        "weight": 1.0,
        "hazard_desc": "Herbivorous grazer with low threat to human safety; minor crop foraging"
    },
    "cow": {
        "hazard": "LOW",
        "weight": 0.8,
        "hazard_desc": "Domestic livestock straying into boundary area"
    },
    "horse": {
        "hazard": "LOW",
        "weight": 0.8,
        "hazard_desc": "Stray domestic animal"
    },
    "sheep": {
        "hazard": "LOW",
        "weight": 0.6,
        "hazard_desc": "Domestic herd grazing"
    },
    "dog": {
        "hazard": "LOW",
        "weight": 1.0,
        "hazard_desc": "Feral or domestic canine intrusion"
    }
}

class WildlifeRiskEngine:
    """
    Transparent, explainable, rule-based risk categorization engine.
    
    Academic Note: Model confidence reflects algorithmic certainty of identification,
    NOT the level of physical hazard. Risk is derived from species ecological profile,
    density of detection (herd count), and temporal context.
    """

    @classmethod
    def evaluate_risk(
        cls,
        detections: List[Dict],
        event_time: datetime = None
    ) -> Tuple[str, str]:
        """
        Calculates composite risk level ('LOW', 'MEDIUM', 'HIGH') and an
        explainable rationale text.
        """
        if not detections:
            return "LOW", "No wildlife detected. Normal perimeter conditions."

        if event_time is None:
            event_time = datetime.utcnow()

        # Group detections by species
        species_counts: Dict[str, int] = {}
        species_max_conf: Dict[str, float] = {}

        for det in detections:
            s_name = det.get("species", "unknown").lower()
            species_counts[s_name] = species_counts.get(s_name, 0) + 1
            conf = det.get("confidence", 0.0)
            if conf > species_max_conf.get(s_name, 0.0):
                species_max_conf[s_name] = conf

        total_animals = len(detections)
        max_severity_weight = 0.0
        reasons = []

        is_high_hazard_present = False
        is_medium_hazard_present = False

        for s_name, count in species_counts.items():
            meta = SPECIES_HAZARD_MAP.get(s_name, {
                "hazard": "MEDIUM",
                "weight": 1.8,
                "hazard_desc": "Unclassified wildlife species with indeterminate risk"
            })
            base_weight = meta["weight"]
            conf = species_max_conf[s_name]

            # Herd / pack density multiplier
            density_multiplier = 1.0
            if count >= 5:
                density_multiplier = 1.8 # Large herd / troop
            elif count >= 3:
                density_multiplier = 1.4 # Small group
            elif count >= 2:
                density_multiplier = 1.2

            effective_weight = base_weight * density_multiplier
            if effective_weight > max_severity_weight:
                max_severity_weight = effective_weight

            if meta["hazard"] == "HIGH":
                is_high_hazard_present = True
            elif meta["hazard"] == "MEDIUM":
                is_medium_hazard_present = True

            reasons.append(
                f"{count} {s_name.replace('_', ' ').capitalize()} "
                f"(Inherent Hazard: {meta['hazard']}, Confidence: {conf:.1%}) - {meta['hazard_desc']}"
            )

        # Nocturnal intrusion check (18:00 to 06:00 local)
        hour = event_time.hour
        is_night = (hour >= 18 or hour < 6)
        if is_night:
            max_severity_weight *= 1.25 # Impaired human visibility elevates threat

        # Determine Final Level
        if is_high_hazard_present or max_severity_weight >= 3.0:
            final_level = "HIGH"
        elif is_medium_hazard_present or max_severity_weight >= 2.0 or total_animals >= 4:
            final_level = "MEDIUM"
        else:
            final_level = "LOW"

        # Generate Explainable Rationale
        timing_note = " (Night intrusion factor applied: +25% severity due to reduced visibility)" if is_night else ""
        herd_note = f" Detected {total_animals} animal(s) in perimeter."
        full_reason = (
            f"Risk Level: {final_level}.{herd_note}{timing_note} "
            f"Species Breakdown: {'; '.join(reasons)}."
        )

        return final_level, full_reason

