# =============================================================================
# Aidba API — environment template
# =============================================================================
# Copy to `.env` and adjust values. Do not commit `.env` with real credentials.

# -----------------------------------------------------------------------------
# HTTP server
# -----------------------------------------------------------------------------
API_HOST=0.0.0.0
API_PORT=8000

# -----------------------------------------------------------------------------
# MySQL (application database)
# -----------------------------------------------------------------------------
# Preferred: full SQLAlchemy URL (PyMySQL). When set, host/user/password/database
# are derived from this string unless parsing fails.
MYSQL_URI=mysql+pymysql://root:password@127.0.0.1:3306/aidba

# Fallback / explicit fields (used if MYSQL_URI is empty or parsing fails).
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=password
MYSQL_DATABASE=aidba

# -----------------------------------------------------------------------------
# LLM client (optional tunables only)
# -----------------------------------------------------------------------------
# Provider base URL, API keys, and model IDs are managed in the web UI
# (Settings → Models) and stored in the database—not in this file.
LLM_TEMPERATURE=0
LLM_MAX_TOKENS=4096
# LLM_PROXY=http://127.0.0.1:7890
# LLM_TIMEOUT=60
# Aliases read by the app: DEEPSEEK_TEMPERATURE, DEEPSEEK_MAX_TOKENS,
# OPENAI_PROXY, HTTP_PROXY (see config/settings.py).

# -----------------------------------------------------------------------------
# Datasource password encryption (optional)
# -----------------------------------------------------------------------------
# When set, datasource passwords are persisted with Fernet symmetric encryption.
# Generate a key:
#   python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
# ENCRYPTION_KEY=
