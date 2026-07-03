from functools import wraps
from flask import session, jsonify, request
import hashlib
import secrets

def hash_password(password):
    """Simple password hashing (use bcrypt in production)"""
    salt = secrets.token_hex(16)
    return f"{salt}:{hashlib.sha256((password + salt).encode()).hexdigest()}"

def verify_password(password, hashed):
    """Verify password against hash"""
    salt, hash_value = hashed.split(':')
    return hash_value == hashlib.sha256((password + salt).encode()).hexdigest()

def login_required(role=None):
    """Decorator for role-based authentication"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if 'user_id' not in session:
                return jsonify({'error': 'Authentication required'}), 401
            
            if role and session.get('role') != role:
                return jsonify({'error': 'Access denied'}), 403
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

def student_login_required(f):
    return login_required('student')(f)

def driver_login_required(f):
    return login_required('driver')(f)

def mto_login_required(f):
    return login_required('mto')(f)