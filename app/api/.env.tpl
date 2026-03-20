# ========== DeepSeek 模型配置 ==========
# API Key: https://platform.deepseek.com/api_keys
DEEPSEEK_API_KEY=sk-5b673252d9684d

# 模型名称: deepseek-chat | deepseek-reasoner
DEEPSEEK_MODEL=deepseek-chat

# 可选: 温度(0-1)、最大 token 数
DEEPSEEK_TEMPERATURE=0
DEEPSEEK_MAX_TOKENS=4096

# 连接失败时可选配置:
# LLM_PROXY=http://127.0.0.1:7890   # 代理（国内需代理访问 DeepSeek）
# LLM_TIMEOUT=60                   # 请求超时秒数，默认 60

# ========== MySQL 数据库配置 ==========
# 格式: mysql+pymysql://user:password@host:port/database
MYSQL_URI=mysql+pymysql://root:root@127.0.0.1:3306/aidba

# 或分别配置:
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=root
MYSQL_DATABASE=aidba

# ========== 服务配置 ==========
API_HOST=0.0.0.0
API_PORT=8000

# ========== 数据源密码加密（可选） ==========
# 配置后，数据源密码将加密存储。可用 python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())" 生成
# ENCRYPTION_KEY=
