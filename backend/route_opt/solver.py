try:
    from ortools.constraint_solver import pywrapcp, routing_enums_pb2
    ORTOOLS_AVAILABLE = True
except:
    ORTOOLS_AVAILABLE = False

def solve_vrp_ortools(time_matrix, num_vehicles, depot_index=0):
    n = len(time_matrix)
    manager = pywrapcp.RoutingIndexManager(n, num_vehicles, depot_index)
    routing = pywrapcp.RoutingModel(manager)

    def time_cb(from_i, to_i):
        f, t = manager.IndexToNode(from_i), manager.IndexToNode(to_i)
        return int(time_matrix[f][t])

    cb_idx = routing.RegisterTransitCallback(time_cb)
    routing.SetArcCostEvaluatorOfAllVehicles(cb_idx)

    demand_evaluator_index = routing.RegisterUnaryTransitCallback(lambda i: 1 if manager.IndexToNode(i) != depot_index else 0)
    routing.AddDimensionWithVehicleCapacity(
        demand_evaluator_index,
        0,  # no slack
        [max(1, (n // num_vehicles))] * num_vehicles,
        True,
        'Capacity'
    )

    search_params = pywrapcp.DefaultRoutingSearchParameters()
    search_params.first_solution_strategy = routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    search_params.time_limit.seconds = 10
    sol = routing.SolveWithParameters(search_params)
    if not sol:
        return None

    routes = []
    for v in range(num_vehicles):
        idx = routing.Start(v)
        r = []
        while not routing.IsEnd(idx):
            r.append(manager.IndexToNode(idx))
            idx = sol.Value(routing.NextVar(idx))
        routes.append(r)
    return routes

def solve_vrp_greedy(time_matrix, num_vehicles, depot_index=0):
    n = len(time_matrix)
    patients = list(range(1, n))
    vehicles = [[] for _ in range(num_vehicles)]
    locs = [0]*num_vehicles
    while patients:
        for v in range(num_vehicles):
            if not patients:
                break
            best = min(patients, key=lambda p: time_matrix[locs[v]][p])
            vehicles[v].append(best)
            locs[v] = best
            patients.remove(best)
    return [[0]+r for r in vehicles]



def solve_vrp(time_matrix, num_vehicles):
    if ORTOOLS_AVAILABLE:
        try:
            return solve_vrp_ortools(time_matrix, num_vehicles)
        except:
            return solve_vrp_greedy(time_matrix, num_vehicles)
    else:
        return solve_vrp_greedy(time_matrix, num_vehicles)
