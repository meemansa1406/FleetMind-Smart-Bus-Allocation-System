import os

class Config:
    SECRET_KEY = 'bus-automation-system-2026'
    
    DB_CONFIG = {
        'host': 'localhost',
        'user': 'root',
        'password': 'jkrmr@12111$',  # ← PUT YOUR PASSWORD
        'database': 'bus_automation',
        'port': 3306
    }
    
    SESSION_TYPE = 'filesystem'
    PERMANENT_SESSION_LIFETIME = 86400
    
    CUTOFF_HOUR = 9
    CUTOFF_MINUTE = 0
    
    DEBUG = True
    JSON_AS_ASCII = False