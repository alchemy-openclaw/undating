"""
Undating API -- FastAPI backend
Speed dating anywhere. Location-aware, push-notified, time-boxed micro-dates.
"""
import json
import os
import time
import random
import string
import secrets
import sqlite3
import math
import base64
from contextlib import contextmanager
from urllib.parse import urlencode
from urllib.request import Request as UrllibRequest, urlopen

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
API_PREFIX = "/api"
DB_PATH = os.environ.get("UNDATING_DB", "undating.db")

TWILIO_ACCOUNT_SID = os.environ.get("TWILIO_ACCOUNT_SID", "")
TWILIO_AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN", "")
TWILIO_FROM_NUMBER = os.environ.get("TWILIO_FROM_NUMBER", "")

# 30 min default undate duration
UNDATE_DURATION_SECONDS = 30 * 60
# Users within this many meters are "nearby"
NEARBY_RADIUS_METERS = 500

# ---------------------------------------------------------------------------
# Database
# ---------------------------------------------------------------------------
@contextmanager
def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()

def init_db():
    with db() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                phone           TEXT UNIQUE NOT NULL,
                display_name    TEXT NOT NULL,
                avatar_url      TEXT,
                bio             TEXT,
                age             INTEGER,
                gender          TEXT,
                session_token   TEXT,
                push_token      TEXT,
                latitude        REAL,
                longitude       REAL,
                location_at     TEXT,
                available       INTEGER DEFAULT 1,
                created_at      TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS undates (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                requester_id    INTEGER NOT NULL REFERENCES users(id),
                target_id       INTEGER NOT NULL REFERENCES users(id),
                status          TEXT NOT NULL DEFAULT 'pending',
                -- pending, accepted, active, declined, completed, expired
                duration_seconds INTEGER DEFAULT 1800,
                started_at      TEXT,
                expires_at      TEXT,
                ended_by        INTEGER REFERENCES users(id),
                venue_label     TEXT,
                latitude        REAL,
                longitude       REAL,
                created_at      TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS messages (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                undate_id       INTEGER NOT NULL REFERENCES undates(id),
                sender_id       INTEGER NOT NULL REFERENCES users(id),
                body             TEXT NOT NULL,
                created_at      TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS feedback (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                undate_id       INTEGER NOT NULL REFERENCES undates(id),
                reviewer_id     INTEGER NOT NULL REFERENCES users(id),
                rating          INTEGER NOT NULL,
                left_gracefully INTEGER NOT NULL DEFAULT 1,
                comment         TEXT,
                created_at      TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS phone_verifications (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                phone           TEXT NOT NULL,
                code            TEXT NOT NULL,
                expires_at      TEXT NOT NULL,
                verified        INTEGER DEFAULT 0,
                created_at      TEXT NOT NULL DEFAULT (datetime('now'))
            );
        """)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def normalize_phone(phone: str) -> str:
    digits = "".join(c for c in phone if c.isdigit())
    if len(digits) == 10:
        return f"+1{digits}"
    if len(digits) == 11 and digits[0] == "1":
        return f"+{digits}"
    return f"+{digits}" if digits else phone

def generate_code() -> str:
    return "".join(random.choices(string.digits, k=6))

def send_sms(to: str, body: str) -> bool:
    if not TWILIO_ACCOUNT_SID or not TWILIO_AUTH_TOKEN:
        print(f"[SMS] (no Twilio) To: {to} | Body: {body}")
        return True
    url = f"https://api.twilio.com/2010-04-01/Accounts/{TWILIO_ACCOUNT_SID}/Messages.json"
    data = urlencode({"From": TWILIO_FROM_NUMBER, "To": to, "Body": body}).encode()
    req = UrllibRequest(url, data=data, method="POST")
    creds = base64.b64encode(f"{TWILIO_ACCOUNT_SID}:{TWILIO_AUTH_TOKEN}".encode()).decode()
    req.add_header("Authorization", f"Basic {creds}")
    with urlopen(req, timeout=10) as resp:
        return resp.status == 201

def send_push(tokens: list[str], title: str, body: str, data: dict | None = None) -> None:
    if not tokens:
        return
    messages = [{"to": t, "title": title, "body": body, "sound": "default", **({"data": data} if data else {})} for t in tokens]
    payload = json.dumps(messages).encode()
    req = UrllibRequest("https://exp.host/--/api/v2/push/send", data=payload, method="POST")
    req.add_header("Accept", "application/json")
    req.add_header("Content-Type", "application/json")
    with urlopen(req, timeout=10) as resp:
        pass

def notify_user(conn, user_id: int, title: str, body: str, data: dict | None = None):
    row = conn.execute("SELECT push_token FROM users WHERE id=?", (user_id,)).fetchone()
    if row and row["push_token"]:
        send_push([row["push_token"]], title, body, data)

def haversine_meters(lat1, lon1, lat2, lon2) -> float:
    R = 6371000
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi/2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam/2)**2
    return 2 * R * math.asin(math.sqrt(a))

def get_user_by_token(conn, token: str) -> sqlite3.Row | None:
    return conn.execute("SELECT * FROM users WHERE session_token=?", (token,)).fetchone()

# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------
class PhoneSendCodeRequest(BaseModel):
    phone: str

class PhoneVerifyRequest(BaseModel):
    phone: str
    code: str

class ProfileSetupRequest(BaseModel):
    display_name: str
    avatar_url: str | None = None
    bio: str | None = None
    age: int | None = None
    gender: str | None = None

class LocationUpdate(BaseModel):
    latitude: float
    longitude: float

class AvailabilityUpdate(BaseModel):
    available: bool

class UndateRequest(BaseModel):
    target_id: int
    venue_label: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    duration_seconds: int = UNDATE_DURATION_SECONDS

class UndateAction(BaseModel):
    action: str  # accept, decline, end

class MessageCreate(BaseModel):
    body: str

class FeedbackCreate(BaseModel):
    rating: int  # 1-5
    left_gracefully: bool = True
    comment: str | None = None

class DeviceRegister(BaseModel):
    push_token: str
    platform: str | None = None

# ---------------------------------------------------------------------------
# App + WebSocket manager
# ---------------------------------------------------------------------------
app = FastAPI(title="Undating API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

class UndateConnectionManager:
    """Manages WS connections grouped by undate_id for real-time messaging + state."""
    def __init__(self):
        self._rooms: dict[int, set[WebSocket]] = {}

    def join(self, undate_id: int, ws: WebSocket):
        self._rooms.setdefault(undate_id, set()).add(ws)

    def leave(self, undate_id: int, ws: WebSocket):
        room = self._rooms.get(undate_id)
        if room:
            room.discard(ws)
            if not room:
                del self._rooms[undate_id]

    async def broadcast(self, undate_id: int, message: dict):
        room = self._rooms.get(undate_id)
        if not room:
            return
        text = json.dumps(message)
        dead = []
        for ws in room:
            try:
                await ws.send_text(text)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.leave(undate_id, ws)

undate_manager = UndateConnectionManager()

@app.on_event("startup")
def startup():
    init_db()

@app.get(f"{API_PREFIX}/health")
def health():
    return {"status": "ok"}

# ---------------------------------------------------------------------------
# Auth: phone verification
# ---------------------------------------------------------------------------
@app.post(f"{API_PREFIX}/phone/send-code")
def send_phone_code(req: PhoneSendCodeRequest):
    phone = normalize_phone(req.phone)
    code = generate_code()
    expires = time.time() + 600
    with db() as conn:
        conn.execute("UPDATE phone_verifications SET verified=1 WHERE phone=? AND verified=0", (phone,))
        conn.execute("INSERT INTO phone_verifications (phone, code, expires_at) VALUES (?, ?, ?)",
                     (phone, code, str(expires)))
    send_sms(phone, f"Undating code: {code}")
    return {"status": "sent"}

@app.post(f"{API_PREFIX}/phone/verify")
def verify_phone(req: PhoneVerifyRequest):
    phone = normalize_phone(req.phone)
    with db() as conn:
        row = conn.execute(
            "SELECT * FROM phone_verifications WHERE phone=? AND code=? AND verified=0 ORDER BY created_at DESC LIMIT 1",
            (phone, req.code)
        ).fetchone()
        if not row:
            raise HTTPException(400, "Invalid or expired code")
        if float(row["expires_at"]) < time.time():
            raise HTTPException(400, "Code expired")
        conn.execute("UPDATE phone_verifications SET verified=1 WHERE id=?", (row["id"],))
        # Create user if doesn't exist
        user = conn.execute("SELECT * FROM users WHERE phone=?", (phone,)).fetchone()
        if not user:
            conn.execute("INSERT INTO users (phone, display_name) VALUES (?, ?)", (phone, phone[-4:]))
            user = conn.execute("SELECT * FROM users WHERE phone=?", (phone,)).fetchone()
        token = secrets.token_hex(16)
        conn.execute("UPDATE users SET session_token=? WHERE id=?", (token, user["id"]))
    return {"verified": True, "token": token, "user_id": user["id"]}

# ---------------------------------------------------------------------------
# Dependency: token auth
# ---------------------------------------------------------------------------
def require_auth(request: Request) -> sqlite3.Row:
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
    if not token:
        raise HTTPException(401, "Missing auth token")
    with db() as conn:
        user = get_user_by_token(conn, token)
    if not user:
        raise HTTPException(401, "Invalid auth token")
    return user

# ---------------------------------------------------------------------------
# Profile + device registration
# ---------------------------------------------------------------------------
@app.post(f"{API_PREFIX}/profile")
def setup_profile(req: ProfileSetupRequest, user=Depends(require_auth)):
    with db() as conn:
        conn.execute(
            "UPDATE users SET display_name=?, avatar_url=?, bio=?, age=?, gender=? WHERE id=?",
            (req.display_name, req.avatar_url, req.bio, req.age, req.gender, user["id"])
        )
    return {"status": "updated"}

@app.get(f"{API_PREFIX}/profile")
def get_profile(user=Depends(require_auth)):
    return dict(user)

@app.post(f"{API_PREFIX}/devices/register")
def register_device(req: DeviceRegister, user=Depends(require_auth)):
    with db() as conn:
        conn.execute("UPDATE users SET push_token=? WHERE id=?", (req.push_token, user["id"]))
    return {"status": "registered"}

# ---------------------------------------------------------------------------
# Location + availability
# ---------------------------------------------------------------------------
@app.post(f"{API_PREFIX}/location")
def update_location(req: LocationUpdate, user=Depends(require_auth)):
    with db() as conn:
        conn.execute(
            "UPDATE users SET latitude=?, longitude=?, location_at=datetime('now') WHERE id=?",
            (req.latitude, req.longitude, user["id"])
        )
    return {"status": "updated"}

@app.post(f"{API_PREFIX}/availability")
def set_availability(req: AvailabilityUpdate, user=Depends(require_auth)):
    with db() as conn:
        conn.execute("UPDATE users SET available=? WHERE id=?", (1 if req.available else 0, user["id"]))
    return {"status": "updated"}

@app.get(f"{API_PREFIX}/nearby")
def get_nearby(user=Depends(require_auth)):
    """List available users within NEARBY_RADIUS_METERS of the caller."""
    if user["latitude"] is None or user["longitude"] is None:
        return {"users": []}
    with db() as conn:
        rows = conn.execute(
            "SELECT id, display_name, avatar_url, bio, age, gender, latitude, longitude, location_at "
            "FROM users WHERE available=1 AND id != ? AND latitude IS NOT NULL",
            (user["id"],)
        ).fetchall()
    nearby = []
    for r in rows:
        dist = haversine_meters(user["latitude"], user["longitude"], r["latitude"], r["longitude"])
        if dist <= NEARBY_RADIUS_METERS:
            nearby.append({
                **dict(r),
                "distance_meters": round(dist),
                "latitude": r["latitude"],
                "longitude": r["longitude"],
            })
    nearby.sort(key=lambda u: u["distance_meters"])
    return {"users": nearby}

# ---------------------------------------------------------------------------
# Undate lifecycle
# ---------------------------------------------------------------------------
@app.post(f"{API_PREFIX}/undates")
def create_undate(req: UndateRequest, user=Depends(require_auth)):
    """Request an undate with a nearby user. Sends push notification to target."""
    if req.target_id == user["id"]:
        raise HTTPException(400, "Cannot undate yourself")
    with db() as conn:
        target = conn.execute("SELECT * FROM users WHERE id=?", (req.target_id,)).fetchone()
        if not target:
            raise HTTPException(404, "User not found")
        if not target["available"]:
            raise HTTPException(400, "User is not available right now")
        # Check for existing pending/active undate between these two
        existing = conn.execute(
            "SELECT id FROM undates WHERE (requester_id=? AND target_id=? OR requester_id=? AND target_id=?) "
            "AND status IN ('pending','active')",
            (user["id"], req.target_id, req.target_id, user["id"])
        ).fetchone()
        if existing:
            raise HTTPException(409, "Undate already in progress")
        cur = conn.execute(
            "INSERT INTO undates (requester_id, target_id, venue_label, latitude, longitude, duration_seconds) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (user["id"], req.target_id, req.venue_label, req.latitude, req.longitude, req.duration_seconds)
        )
        undate_id = cur.lastrowid
        notify_user(conn, req.target_id, "Undate request",
                    f"{user['display_name']} wants to undate you!",
                    {"type": "undate_request", "undate_id": undate_id})
    return {"undate_id": undate_id, "status": "pending"}

@app.post(f"{API_PREFIX}/undates/{{undate_id}}/action")
async def undate_action(undate_id: int, req: UndateAction, user=Depends(require_auth)):
    """Accept, decline, or end an undate."""
    with db() as conn:
        undate = conn.execute("SELECT * FROM undates WHERE id=?", (undate_id,)).fetchone()
        if not undate:
            raise HTTPException(404, "Undate not found")
        if req.action == "accept":
            if undate["target_id"] != user["id"]:
                raise HTTPException(403, "Only the target can accept")
            if undate["status"] != "pending":
                raise HTTPException(400, "Undate is not pending")
            conn.execute(
                "UPDATE undates SET status='active', started_at=datetime('now'), "
                "expires_at=datetime('now', '+' || duration_seconds || ' seconds') WHERE id=?",
                (undate_id,)
            )
            notify_user(conn, undate["requester_id"], "Undate accepted!",
                        f"{user['display_name']} accepted your undate request.",
                        {"type": "undate_accepted", "undate_id": undate_id})
        elif req.action == "decline":
            if undate["target_id"] != user["id"]:
                raise HTTPException(403, "Only the target can decline")
            conn.execute("UPDATE undates SET status='declined' WHERE id=?", (undate_id,))
            notify_user(conn, undate["requester_id"], "Undate declined",
                        f"{user['display_name']} declined your undate request.",
                        {"type": "undate_declined", "undate_id": undate_id})
        elif req.action == "end":
            if user["id"] not in (undate["requester_id"], undate["target_id"]):
                raise HTTPException(403, "Not a participant")
            conn.execute(
                "UPDATE undates SET status='completed', ended_by=? WHERE id=?",
                (user["id"], undate_id)
            )
            other_id = undate["target_id"] if user["id"] == undate["requester_id"] else undate["requester_id"]
            notify_user(conn, other_id, "Undate ended",
                        f"{user['display_name']} ended the undate.",
                        {"type": "undate_ended", "undate_id": undate_id})
        else:
            raise HTTPException(400, "Invalid action. Use: accept, decline, end")
    await undate_manager.broadcast(undate_id, {"type": f"undate_{req.action}", "undate_id": undate_id})
    return {"status": "ok"}

@app.get(f"{API_PREFIX}/undates")
def list_undates(user=Depends(require_auth)):
    """List all undates for the current user (pending, active, completed)."""
    with db() as conn:
        rows = conn.execute(
            "SELECT u.*, "
            "u1.display_name AS requester_name, u1.avatar_url AS requester_avatar, "
            "u2.display_name AS target_name, u2.avatar_url AS target_avatar "
            "FROM undates u "
            "JOIN users u1 ON u.requester_id = u1.id "
            "JOIN users u2 ON u.target_id = u2.id "
            "WHERE u.requester_id=? OR u.target_id=? "
            "ORDER BY u.created_at DESC",
            (user["id"], user["id"])
        ).fetchall()
    return {"undates": [dict(r) for r in rows]}

# ---------------------------------------------------------------------------
# Messaging (REST + WebSocket)
# ---------------------------------------------------------------------------
@app.get(f"{API_PREFIX}/undates/{{undate_id}}/messages")
def get_messages(undate_id: int, user=Depends(require_auth)):
    with db() as conn:
        undate = conn.execute("SELECT * FROM undates WHERE id=?", (undate_id,)).fetchone()
        if not undate:
            raise HTTPException(404, "Undate not found")
        if user["id"] not in (undate["requester_id"], undate["target_id"]):
            raise HTTPException(403, "Not a participant")
        rows = conn.execute(
            "SELECT m.*, u.display_name AS sender_name, u.avatar_url AS sender_avatar "
            "FROM messages m JOIN users u ON m.sender_id = u.id "
            "WHERE m.undate_id=? ORDER BY m.created_at ASC",
            (undate_id,)
        ).fetchall()
    return {"messages": [dict(r) for r in rows]}

@app.post(f"{API_PREFIX}/undates/{{undate_id}}/messages")
async def send_message(undate_id: int, req: MessageCreate, user=Depends(require_auth)):
    with db() as conn:
        undate = conn.execute("SELECT * FROM undates WHERE id=?", (undate_id,)).fetchone()
        if not undate:
            raise HTTPException(404, "Undate not found")
        if user["id"] not in (undate["requester_id"], undate["target_id"]):
            raise HTTPException(403, "Not a participant")
        if undate["status"] not in ("active", "completed"):
            raise HTTPException(400, "Undate must be active or completed to message")
        cur = conn.execute(
            "INSERT INTO messages (undate_id, sender_id, body) VALUES (?, ?, ?)",
            (undate_id, user["id"], req.body)
        )
        msg_id = cur.lastrowid
        msg = conn.execute(
            "SELECT m.*, u.display_name AS sender_name, u.avatar_url AS sender_avatar "
            "FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id=?",
            (msg_id,)
        ).fetchone()
        other_id = undate["target_id"] if user["id"] == undate["requester_id"] else undate["requester_id"]
        notify_user(conn, other_id, f"{user['display_name']}",
                    req.body[:100],
                    {"type": "message", "undate_id": undate_id})
    msg_dict = dict(msg)
    await undate_manager.broadcast(undate_id, {"type": "message", **msg_dict})
    return msg_dict

@app.websocket(f"{API_PREFIX}/undates/{{undate_id}}/ws")
async def undate_ws(ws: WebSocket, undate_id: int):
    with db() as conn:
        undate = conn.execute("SELECT * FROM undates WHERE id=?", (undate_id,)).fetchone()
    if not undate:
        await ws.close(code=4004)
        return
    await ws.accept()
    undate_manager.join(undate_id, ws)
    try:
        while True:
            data = await ws.receive_text()
            # Client sends {"body": "..."} -- we don't authenticate WS; token check on REST side
            # For production, validate token from query param
            parsed = json.loads(data)
            if "body" in parsed:
                # Persist via REST is the canonical path; WS is for receiving
                await ws.send_text(json.dumps({"type": "info", "detail": "Send messages via REST POST"}))
    except WebSocketDisconnect:
        pass
    finally:
        undate_manager.leave(undate_id, ws)

# ---------------------------------------------------------------------------
# Feedback
# ---------------------------------------------------------------------------
@app.post(f"{API_PREFIX}/undates/{{undate_id}}/feedback")
def submit_feedback(undate_id: int, req: FeedbackCreate, user=Depends(require_auth)):
    with db() as conn:
        undate = conn.execute("SELECT * FROM undates WHERE id=?", (undate_id,)).fetchone()
        if not undate:
            raise HTTPException(404, "Undate not found")
        if user["id"] not in (undate["requester_id"], undate["target_id"]):
            raise HTTPException(403, "Not a participant")
        if undate["status"] != "completed":
            raise HTTPException(400, "Feedback only available after undate completes")
        existing = conn.execute(
            "SELECT id FROM feedback WHERE undate_id=? AND reviewer_id=?",
            (undate_id, user["id"])
        ).fetchone()
        if existing:
            raise HTTPException(409, "Feedback already submitted")
        if not 1 <= req.rating <= 5:
            raise HTTPException(400, "Rating must be 1-5")
        conn.execute(
            "INSERT INTO feedback (undate_id, reviewer_id, rating, left_gracefully, comment) "
            "VALUES (?, ?, ?, ?, ?)",
            (undate_id, user["id"], req.rating, 1 if req.left_gracefully else 0, req.comment)
        )
    return {"status": "submitted"}

@app.get(f"{API_PREFIX}/undates/{{undate_id}}/feedback")
def get_feedback(undate_id: int, user=Depends(require_auth)):
    with db() as conn:
        undate = conn.execute("SELECT * FROM undates WHERE id=?", (undate_id,)).fetchone()
        if not undate:
            raise HTTPException(404, "Undate not found")
        if user["id"] not in (undate["requester_id"], undate["target_id"]):
            raise HTTPException(403, "Not a participant")
        rows = conn.execute(
            "SELECT f.*, u.display_name AS reviewer_name "
            "FROM feedback f JOIN users u ON f.reviewer_id = u.id "
            "WHERE f.undate_id=?",
            (undate_id,)
        ).fetchall()
    return {"feedback": [dict(r) for r in rows]}
