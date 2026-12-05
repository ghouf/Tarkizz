"""Attendance KPI calculations. Roster data is supplied separately."""


def calculate_attendance_kpis(check_ins, roster=None):
    """Calculate attendance only when the authoritative roster is available."""
    present_ids = {record.get("studentId") for record in check_ins if record.get("studentId")}
    if roster is None:
        return {"present": len(present_ids), "rosterSize": None, "attendanceRate": None}
    roster_ids = {person.get("studentId") for person in roster if person.get("studentId")}
    present = len(present_ids & roster_ids)
    size = len(roster_ids)
    return {"present": present, "rosterSize": size,
            "attendanceRate": round(present / size, 4) if size else None}
