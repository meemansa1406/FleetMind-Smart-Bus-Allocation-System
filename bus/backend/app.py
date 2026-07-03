from flask import Flask, send_from_directory, session, jsonify
from flask_cors import CORS
from datetime import timedelta
import os

# Import blueprints
from student_routes import student_bp
from driver_routes import driver_bp
from mto_routes import mto_bp

app = Flask(__name__, static_folder='../frontend', static_url_path='')
app.config['SECRET_KEY'] = 'bus-system-secret-2024'
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(hours=24)

CORS(app, supports_credentials=True, origins='*')

# Register blueprints
app.register_blueprint(student_bp)
app.register_blueprint(driver_bp)
app.register_blueprint(mto_bp)

# Serve frontend files - FIXED ROUTES
@app.route('/')
def serve_index():
    return send_from_directory('../frontend', 'index.html')

@app.route('/index.html')
def serve_index_html():
    return send_from_directory('../frontend', 'index.html')

@app.route('/student.html')
def serve_student():
    return send_from_directory('../frontend', 'student.html')

@app.route('/driver.html')
def serve_driver():
    return send_from_directory('../frontend', 'driver.html')

@app.route('/mto.html')
def serve_mto():
    return send_from_directory('../frontend', 'mto.html')

@app.route('/css/<path:path>')
def serve_css(path):
    return send_from_directory('../frontend/css', path)

@app.route('/js/<path:path>')
def serve_js(path):
    return send_from_directory('../frontend/js', path)

@app.route('/test')
def test():
    return jsonify({'message': 'Server is running!'})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)