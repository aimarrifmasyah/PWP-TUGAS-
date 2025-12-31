import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app import app, User
import json

with app.app_context():
    users = [u.to_safe_dict() for u in User.query.all()]
    print(json.dumps(users, ensure_ascii=False))
