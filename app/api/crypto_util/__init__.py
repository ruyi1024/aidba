"""
加解密工具 - 用于数据源密码等敏感信息
"""
import base64
import hashlib
import os
from typing import Optional

from cryptography.fernet import Fernet, InvalidToken


def _get_fernet() -> Optional[Fernet]:
    """获取 Fernet 实例，ENCRYPTION_KEY 未配置时返回 None（不加密）"""
    key_str = os.getenv("ENCRYPTION_KEY", "").strip()
    if not key_str:
        return None
    try:
        # 支持 Fernet 格式（44 字符 base64）或任意密钥派生
        if len(key_str) == 44 and key_str.replace("-", "").replace("_", "").replace("=", "").isalnum():
            return Fernet(key_str.encode())
        digest = hashlib.sha256(key_str.encode()).digest()
        key = base64.urlsafe_b64encode(digest)
        return Fernet(key)
    except Exception:
        return None


def encrypt_password(plain: str) -> str:
    """加密密码。未配置 ENCRYPTION_KEY 时返回原文。"""
    if not plain:
        return plain
    fernet = _get_fernet()
    if fernet is None:
        return plain
    try:
        return fernet.encrypt(plain.encode()).decode()
    except Exception:
        return plain


def decrypt_password(cipher: str) -> str:
    """解密密码。解密失败或未配置密钥时返回原文（兼容旧数据）。"""
    if not cipher:
        return cipher
    fernet = _get_fernet()
    if fernet is None:
        return cipher
    try:
        return fernet.decrypt(cipher.encode()).decode()
    except InvalidToken:
        return cipher  # 明文存储的旧数据
    except Exception:
        return cipher
