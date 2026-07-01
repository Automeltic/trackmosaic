import networkx as nx
from typing import List, Dict, Any
from app.api.analyze import TileInput, DependencyInput, Suggestion


class DependencyAnalyzer:
    def __init__(self):
        self.graph = nx.DiGraph()

    def analyze(
        self,
        tiles: List[TileInput],
        dependencies: List[DependencyInput]
    ) -> List[Suggestion]:
        suggestions = []
        project_id = ""

        if tiles:
            project_id = getattr(tiles[0], 'project_id', '') or ""

        self.graph.clear()
        for tile in tiles:
            self.graph.add_node(tile.id, tile=tile)

        for dep in dependencies:
            if dep.type == "blocks":
                self.graph.add_edge(dep.source_tile_id, dep.target_tile_id)
            elif dep.type == "blocked_by":
                self.graph.add_edge(dep.target_tile_id, dep.source_tile_id)

        try:
            cycles = list(nx.simple_cycles(self.graph))
            if cycles:
                suggestions.append(Suggestion(
                    id=f"suggestion-dep-cycle-{project_id}",
                    project_id=project_id,
                    type="dependency_analysis",
                    message=f"Found {len(cycles)} circular dependency cycle(s). This may cause scheduling issues.",
                    data={"cycles": [[t.id for t in cycle] for cycle in cycles]}
                ))
        except Exception:
            pass

        if self.graph.number_of_nodes() > 0:
            try:
                topo_order = list(nx.topological_sort(self.graph))
                unreachable = []
                for tile in tiles:
                    if tile.id not in self.graph:
                        unreachable.append(tile.id)

                if unreachable:
                    suggestions.append(Suggestion(
                        id=f"suggestion-dep-unreachable-{project_id}",
                        project_id=project_id,
                        type="dependency_analysis",
                        message=f"{len(unreachable)} tile(s) are not connected to any dependency chain.",
                        data={"unreachable_tile_ids": unreachable}
                    ))
            except nx.NetworkXError:
                suggestions.append(Suggestion(
                    id=f"suggestion-dep-cycle-error-{project_id}",
                    project_id=project_id,
                    type="dependency_analysis",
                    message="Dependency graph contains cycles. Please resolve circular dependencies.",
                    data={}
                ))

        blocked_tiles = set()
        for dep in dependencies:
            if dep.type == "blocked_by":
                blocked_tiles.add(dep.target_tile_id)

        if blocked_tiles:
            blocked_tiles_with_status = [
                t.id for t in tiles if t.id in blocked_tiles and t.status == "todo"
            ]
            if blocked_tiles_with_status:
                suggestions.append(Suggestion(
                    id=f"suggestion-dep-blocked-{project_id}",
                    project_id=project_id,
                    type="dependency_analysis",
                    message=f"{len(blocked_tiles_with_status)} task(s) are blocked and cannot be started yet.",
                    data={"blocked_tile_ids": blocked_tiles_with_status}
                ))

        source_counts = {}
        for dep in dependencies:
            if dep.type == "blocks":
                source_counts[dep.source_tile_id] = source_counts.get(dep.source_tile_id, 0) + 1

        high_dependency_sources = [
            tile_id for tile_id, count in source_counts.items() if count >= 3
        ]
        if high_dependency_sources:
            suggestions.append(Suggestion(
                id=f"suggestion-dep-high-{project_id}",
                project_id=project_id,
                type="dependency_analysis",
                message=f"{len(high_dependency_sources)} task(s) are dependencies for many other tasks. Completing these will unlock multiple items.",
                data={"high_dependency_tile_ids": high_dependency_sources}
            ))

        return suggestions
