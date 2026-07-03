from collections import defaultdict
import math

class AIAllocator:
    """AI-Assisted Bus Allocation Logic"""
    
    @staticmethod
    def group_students_by_route(students_data):
        """Group students by route and shift"""
        route_groups = defaultdict(lambda: {'Half-Day': 0, 'Full-Day': 0, 'students': []})
        
        for student in students_data:
            route = student['route_name']
            shift = student['shift']
            route_groups[route][shift] += 1
            route_groups[route]['students'].append(student)
        
        return route_groups
    
    @staticmethod
    def suggest_allocations(route_groups, available_buses):
        """
        AI logic to suggest optimal bus allocation
        Minimizes fuel wastage by matching student count with bus capacity
        """
        suggestions = []
        
        for route, data in route_groups.items():
            half_day_count = data['Half-Day']
            full_day_count = data['Full-Day']  # Full-day uses regular morning buses
            
            # Only need allocation for half-day trips
            if half_day_count == 0:
                suggestions.append({
                    'route': route,
                    'students': half_day_count,
                    'suggested_bus': None,
                    'message': 'No half-day students on this route',
                    'shift': 'Half-Day'
                })
                continue
            
            # Find best fitting bus
            best_bus = None
            best_fit_score = float('inf')
            
            for bus in available_buses:
                capacity = bus['capacity']
                
                # Calculate waste percentage
                if capacity >= half_day_count:
                    waste = capacity - half_day_count
                    waste_percentage = (waste / capacity) * 100
                    
                    # Prefer buses with waste less than 30%
                    if waste_percentage < 30 and waste_percentage < best_fit_score:
                        best_fit_score = waste_percentage
                        best_bus = bus
                    # If no good fit, take closest match
                    elif best_bus is None and waste_percentage < best_fit_score:
                        best_fit_score = waste_percentage
                        best_bus = bus
            
            if best_bus:
                suggestions.append({
                    'route': route,
                    'students': half_day_count,
                    'suggested_bus': best_bus,
                    'waste_seats': best_bus['capacity'] - half_day_count,
                    'efficiency': f"{((half_day_count / best_bus['capacity']) * 100):.1f}%",
                    'shift': 'Half-Day'
                })
            else:
                # No suitable bus - need to suggest split
                suggestions.append({
                    'route': route,
                    'students': half_day_count,
                    'suggested_bus': None,
                    'message': f"Need {half_day_count} seats - Consider multiple buses or request additional bus",
                    'shift': 'Half-Day'
                })
        
        return suggestions
    
    @staticmethod
    def calculate_metrics(suggestions):
        """Calculate overall efficiency metrics"""
        total_students = sum(s['students'] for s in suggestions if s['suggested_bus'])
        total_capacity = sum(s['suggested_bus']['capacity'] for s in suggestions if s['suggested_bus'])
        
        if total_capacity > 0:
            efficiency = (total_students / total_capacity) * 100
        else:
            efficiency = 0
        
        return {
            'total_students': total_students,
            'total_capacity': total_capacity,
            'efficiency_percentage': round(efficiency, 2),
            'total_buses_used': len([s for s in suggestions if s['suggested_bus']]),
            'fuel_saved_estimate': round((100 - efficiency) * 0.5, 2)  # Estimated fuel saved in liters
        }
    
    @staticmethod
    def optimize_bus_usage(students_data, available_buses):
        """Main AI allocation function"""
        route_groups = AIAllocator.group_students_by_route(students_data)
        suggestions = AIAllocator.suggest_allocations(route_groups, available_buses)
        metrics = AIAllocator.calculate_metrics(suggestions)
        
        return {
            'suggestions': suggestions,
            'metrics': metrics,
            'timestamp': '2024-01-01 12:00:00'  # Use actual timestamp
        }