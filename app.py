from flask import Flask, request, jsonify, send_from_directory, session
from werkzeug.security import check_password_hash
import sqlite3, json, os, uuid
from functools import wraps

BASE = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get("DATA_DIR", BASE)
os.makedirs(DATA_DIR, exist_ok=True)
DB = os.path.join(DATA_DIR, "ambe_mobile.db")
UPLOAD_DIR = os.path.join(DATA_DIR, "images", "uploads")
CONFIG = os.path.join(BASE, "admin_config.json")

app = Flask(__name__)

def get_config():
    if not os.path.exists(CONFIG):
        return {}
    with open(CONFIG) as f:
        return json.load(f)

config = get_config()
app.secret_key = os.environ.get("SECRET_KEY") or config.get("secret_key")
if not app.secret_key:
    raise RuntimeError("SECRET_KEY is missing. Set it in the environment.")

app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=bool(os.environ.get("RENDER") or os.environ.get("PYTHONANYWHERE_DOMAIN"))
)

def init_db():
    with sqlite3.connect(DB) as con:
        con.execute("""
        CREATE TABLE IF NOT EXISTS finance_enquiries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            model TEXT NOT NULL,
            message TEXT DEFAULT '',
            status TEXT DEFAULT 'Pending',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """)

init_db()


def init_products_db():
    with sqlite3.connect(DB) as con:
        con.execute("""
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                brand TEXT NOT NULL,
                description TEXT DEFAULT '',
                price TEXT DEFAULT 'कीमत के लिए संपर्क करें',
                image TEXT DEFAULT '',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)

init_products_db()

def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if not session.get("admin"):
            return jsonify({"error": "Login required"}), 401
        return fn(*args, **kwargs)
    return wrapper

@app.route("/")
def home():
    return send_from_directory(BASE, "index.html")

@app.route("/admin")
def admin_panel():
    return send_from_directory(BASE, "admin.html")

@app.route("/<path:path>")
def files(path):
    path = path.replace("\\", "/")
    allowed_root_files = {"style.css", "script.js", "admin-check.js", "favicon.ico"}

    if path in allowed_root_files:
        return send_from_directory(BASE, path)

    if path.startswith("images/uploads/") and ".." not in path.split("/"):
        return send_from_directory(UPLOAD_DIR, path[len("images/uploads/"):])

    if path.startswith("images/") and ".." not in path.split("/"):
        return send_from_directory(BASE, path)

    return jsonify({"error": "Not found"}), 404

@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    cfg = get_config()
    password_hash = os.environ.get("ADMIN_PASSWORD_HASH") or cfg.get("password_hash", "")
    if not password_hash or not check_password_hash(
        password_hash, str(data.get("password", ""))
    ):
        return jsonify({"error": "Wrong password"}), 401
    session.clear()
    session["admin"] = True
    return jsonify({"success": True})

@app.route("/api/logout", methods=["POST"])
@admin_required
def logout():
    session.clear()
    return jsonify({"success": True})

@app.route("/api/session")
def session_status():
    return jsonify({"logged_in": bool(session.get("admin"))})

@app.route("/api/finance-enquiries", methods=["POST"])
def add_enquiry():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()[:80]
    phone = str(data.get("phone", "")).strip()
    model = str(data.get("model", "")).strip()[:100]
    message = str(data.get("message", "")).strip()[:500]

    if not name or not model or not phone.isdigit() or len(phone) != 10:
        return jsonify({"error": "Valid name, model and 10-digit phone required"}), 400

    with sqlite3.connect(DB) as con:
        con.execute(
            "INSERT INTO finance_enquiries (name, phone, model, message) VALUES (?, ?, ?, ?)",
            (name, phone, model, message)
        )
    return jsonify({"success": True, "message": "Enquiry received"})

@app.route("/api/finance-enquiries", methods=["GET"])
@admin_required
def get_enquiries():
    with sqlite3.connect(DB) as con:
        con.row_factory = sqlite3.Row
        rows = con.execute(
            "SELECT * FROM finance_enquiries ORDER BY id DESC"
        ).fetchall()
    return jsonify([dict(row) for row in rows])

@app.route("/api/finance-enquiries/<int:enquiry_id>", methods=["PATCH"])
@admin_required
def update_enquiry(enquiry_id):
    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status not in ["Pending", "Contacted", "Approved", "Rejected"]:
        return jsonify({"error": "Invalid status"}), 400
    with sqlite3.connect(DB) as con:
        cur = con.execute(
            "UPDATE finance_enquiries SET status=? WHERE id=?",
            (status, enquiry_id)
        )
    if cur.rowcount == 0:
        return jsonify({"error": "Enquiry not found"}), 404
    return jsonify({"success": True})


@app.route("/api/products", methods=["GET"])
def list_products():
    with sqlite3.connect(DB) as con:
        con.row_factory = sqlite3.Row
        rows = con.execute("SELECT * FROM products ORDER BY id ASC").fetchall()
    return jsonify([dict(row) for row in rows])

@app.route("/api/products", methods=["POST"])
@admin_required
def add_product():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()[:100]
    brand = str(data.get("brand", "")).strip()[:40]
    description = str(data.get("description", "")).strip()[:300]
    price = str(data.get("price", "कीमत के लिए संपर्क करें")).strip()[:80]
    image = str(data.get("image", "")).strip().replace("\\", "/")[:240]
    if not name or not brand:
        return jsonify({"error": "Product name and brand are required"}), 400
    if image.startswith("/") or ".." in image.split("/"):
        return jsonify({"error": "Invalid image path"}), 400
    with sqlite3.connect(DB) as con:
        cur = con.execute(
            "INSERT INTO products (name, brand, description, price, image) VALUES (?, ?, ?, ?, ?)",
            (name, brand, description, price or "कीमत के लिए संपर्क करें", image)
        )
    return jsonify({"success": True, "id": cur.lastrowid}), 201

@app.route("/api/products/<int:product_id>", methods=["PUT"])
@admin_required
def edit_product(product_id):
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()[:100]
    brand = str(data.get("brand", "")).strip()[:40]
    description = str(data.get("description", "")).strip()[:300]
    price = str(data.get("price", "कीमत के लिए संपर्क करें")).strip()[:80]
    image = str(data.get("image", "")).strip().replace("\\", "/")[:240]
    if not name or not brand:
        return jsonify({"error": "Product name and brand are required"}), 400
    if image.startswith("/") or ".." in image.split("/"):
        return jsonify({"error": "Invalid image path"}), 400
    with sqlite3.connect(DB) as con:
        cur = con.execute(
            "UPDATE products SET name=?, brand=?, description=?, price=?, image=? WHERE id=?",
            (name, brand, description, price or "कीमत के लिए संपर्क करें", image, product_id)
        )
    if cur.rowcount == 0:
        return jsonify({"error": "Product not found"}), 404
    return jsonify({"success": True})

@app.route("/api/products/<int:product_id>", methods=["DELETE"])
@admin_required
def delete_product(product_id):
    with sqlite3.connect(DB) as con:
        cur = con.execute("DELETE FROM products WHERE id=?", (product_id,))
    if cur.rowcount == 0:
        return jsonify({"error": "Product not found"}), 404
    return jsonify({"success": True})


@app.route("/api/upload-image", methods=["POST"])
@admin_required
def upload_image():
    file = request.files.get("image")
    if not file or not file.filename:
        return jsonify({"error": "Please select an image"}), 400

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".jpg", ".jpeg", ".png", ".webp"]:
        return jsonify({"error": "Only JPG, PNG and WEBP allowed"}), 400

    content = file.read(5 * 1024 * 1024 + 1)
    if len(content) > 5 * 1024 * 1024:
        return jsonify({"error": "Image must be under 5 MB"}), 400

    valid = (
        (ext in [".jpg", ".jpeg"] and content.startswith(bytes.fromhex("FFD8FF"))) or
        (ext == ".png" and content.startswith(bytes.fromhex("89504E470D0A1A0A"))) or
        (ext == ".webp" and content.startswith(b"RIFF") and content[8:12] == b"WEBP")
    )
    if not valid:
        return jsonify({"error": "Invalid image file"}), 400

    folder = UPLOAD_DIR
    os.makedirs(folder, exist_ok=True)
    filename = uuid.uuid4().hex + ext
    with open(os.path.join(folder, filename), "wb") as f:
        f.write(content)

    return jsonify({"success": True, "image": "images/uploads/" + filename}), 201

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 8000)), debug=False)
