# routing.py

def shortest_path(graph, start, end):
    """
    Simple Dijkstra algorithm placeholder
    graph = {node: {neighbor: weight}}
    Returns list of nodes in shortest path
    """
    import heapq

    queue = [(0, start, [])]
    seen = set()

    while queue:
        (cost, v1, path) = heapq.heappop(queue)
        if v1 in seen:
            continue

        path = path + [v1]
        if v1 == end:
            return path

        seen.add(v1)
        for v2, c in graph.get(v1, {}).items():
            if v2 not in seen:
                heapq.heappush(queue, (cost + c, v2, path))
    return None
