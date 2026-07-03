from flask import Blueprint, request, jsonify, session
from auth import mto_login_required
from models import MTO, Student, Bus, Database, BusMerge
from ai_allocation import AIAllocator
from datetime import datetime
import json

mto_bp = Blueprint('mto', __name__, url_prefix='/api/mto')

@mto_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    user = MTO.verify_login(username, password)
    
    if user:
        session['user_id'] = user['id']
        session['role'] = 'mto'
        session['name'] = user['full_name']
        return jsonify({
            'success': True,
            'user': {
                'username': user['username'],
                'name': user['full_name']
            }
        })
    
    return jsonify({'error': 'Invalid credentials'}), 401

@mto_bp.route('/dashboard', methods=['GET'])
@mto_login_required
def get_dashboard():
    travel_requests = MTO.get_all_travel_requests()
    available_buses = MTO.get_available_buses()
    ai_result = AIAllocator.optimize_bus_usage(travel_requests, available_buses)
    all_buses = Bus.get_all()
    
    return jsonify({
        'mto_name': session.get('name'),
        'travel_requests': travel_requests,
        'available_buses': available_buses,
        'all_buses': all_buses,
        'ai_suggestions': ai_result['suggestions'],
        'ai_metrics': ai_result['metrics'],
        'total_requests': len(travel_requests),
        'available_buses_count': len(available_buses)
    })

@mto_bp.route('/allocate', methods=['POST'])
@mto_login_required
def allocate_buses():
    data = request.json
    allocations = data.get('allocations', [])
    
    db = Database()
    cursor = db.get_cursor()
    
    for allocation in allocations:
        route_name = allocation.get('route')
        bus_id = allocation.get('bus_id')
        shift = allocation.get('shift', 'Half-Day')
        student_ids = allocation.get('student_ids', [])
        
        cursor.execute("""
            INSERT INTO bus_allocations (bus_id, route_name, shift, allocation_date, mto_approved)
            VALUES (%s, %s, %s, %s, TRUE)
        """, (bus_id, route_name, shift, datetime.now().date()))
        
        allocation_id = cursor.lastrowid
        
        for student_id in student_ids:
            cursor.execute("""
                INSERT INTO verified_boarding_list (allocation_id, student_id, bus_id, route_name, shift)
                VALUES (%s, %s, %s, %s, %s)
            """, (allocation_id, student_id, bus_id, route_name, shift))
            
            cursor.execute("""
                UPDATE travel_requests 
                SET status = 'Approved' 
                WHERE student_id = %s AND route_name = %s
            """, (student_id, route_name))
    
    db.commit()
    cursor.close()
    db.close()
    
    return jsonify({'success': True, 'message': f'Allocated {len(allocations)} buses successfully'})

@mto_bp.route('/buses', methods=['GET'])
@mto_login_required
def get_buses():
    buses = Bus.get_all()
    return jsonify({'buses': buses})

@mto_bp.route('/update-bus', methods=['POST'])
@mto_login_required
def update_bus():
    data = request.json
    bus_id = data.get('bus_id')
    maintenance_needed = data.get('maintenance_needed', False)
    
    db = Database()
    cursor = db.get_cursor()
    cursor.execute("""
        UPDATE buses SET maintenance_needed = %s, is_ready = NOT %s
        WHERE id = %s
    """, (maintenance_needed, maintenance_needed, bus_id))
    db.commit()
    cursor.close()
    db.close()
    
    return jsonify({'success': True})

@mto_bp.route('/record-merge', methods=['POST'])
@mto_login_required
def record_merge():
    data = request.json
    
    merge_id = BusMerge.create_merge(
        source_route=data['sourceRoute'],
        target_route=data['targetRoute'],
        target_bus=data['targetBus'],
        student_ids=data['studentIds'],
        student_names=data['studentNames']
    )
    
    return jsonify({'success': True, 'merge_id': merge_id})
@mto_bp.route('/reset-day', methods=['POST'])
@mto_login_required
def reset_day():
    """Reset all data for new day"""
    db = Database()
    cursor = db.get_cursor()
    
    try:
        # Clear travel requests for today
        today = datetime.now().date()
        cursor.execute("DELETE FROM travel_requests WHERE request_date = %s", (today,))
        
        # Clear verified boarding list for today
        cursor.execute("DELETE FROM verified_boarding_list WHERE DATE(verified_at) = %s OR verified_at IS NULL", (today,))
        
        # Clear bus allocations for today
        cursor.execute("DELETE FROM bus_allocations WHERE allocation_date = %s", (today,))
        
        # Clear bus merges (optional - keep or delete)
        # cursor.execute("DELETE FROM bus_merges")
        
        db.commit()
        cursor.close()
        db.close()
        
        return jsonify({'success': True, 'message': 'Day reset successfully'})
    except Exception as e:
        db.rollback()
        cursor.close()
        db.close()
        return jsonify({'success': False, 'error': str(e)}), 500

@mto_bp.route('/logout', methods=['POST'])
@mto_login_required
def logout():
    session.clear()
    return jsonify({'success': True})