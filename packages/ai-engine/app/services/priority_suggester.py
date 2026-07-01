from typing import List, Optional
from app.api.analyze import TileInput, DependencyInput, Suggestion


class PrioritySuggester:
    def suggest(
        self,
        tiles: List[TileInput],
        dependencies: List[DependencyInput]
    ) -> List[Suggestion]:
        suggestions = []
        project_id = ""
        if tiles:
            project_id = getattr(tiles[0], 'project_id', '') or ""

        todo_tiles = [t for t in tiles if t.status == "todo"]
        in_progress_tiles = [t for t in tiles if t.status == "in_progress"]
        done_tiles = [t for t in tiles if t.status == "done"]

        if not in_progress_tiles and todo_tiles:
            sorted_by_priority = sorted(todo_tiles, key=lambda t: t.priority, reverse=True)

            blockers = set()
            for dep in dependencies:
                if dep.type == "blocks":
                    blockers.add(dep.source_tile_id)

            available_tiles = [t for t in sorted_by_priority if t.id not in blockers]

            if available_tiles:
                top_tiles = available_tiles[:3]
                suggestions.append(Suggestion(
                    id=f"suggestion-priority-start-{project_id}",
                    project_id=project_id,
                    type="priority",
                    message="No tasks in progress. Consider starting one of these high-priority tasks.",
                    data={
                        "suggested_tile_ids": [t.id for t in top_tiles],
                        "reason": "high_priority_available"
                    }
                ))

        if len(in_progress_tiles) > 3:
            high_priority_in_progress = [
                t for t in in_progress_tiles if t.priority >= 7
            ]
            if len(high_priority_in_progress) > 1:
                suggestions.append(Suggestion(
                    id=f"suggestion-priority-focus-{project_id}",
                    project_id=project_id,
                    type="priority",
                    message=f"{len(high_priority_in_progress)} high-priority tasks are in progress. Consider focusing on fewer tasks.",
                    data={
                        "tile_ids": [t.id for t in high_priority_in_progress],
                        "reason": "too_many_parallel_high_priority"
                    }
                ))

        todo_tiles_sorted = sorted(todo_tiles, key=lambda t: t.priority, reverse=True)

        if len(todo_tiles_sorted) > 5:
            cascading_tiles = []
            for i, tile in enumerate(todo_tiles_sorted[:5]):
                depends_on = [
                    dep.source_tile_id for dep in dependencies
                    if dep.target_tile_id == tile.id and dep.type == "blocks"
                ]
                if not depends_on or all(
                    any(t.id == dep_id and t.status == "done"
                        for t in tiles)
                    for dep_id in depends_on
                ):
                    cascading_tiles.append(tile)

            if cascading_tiles:
                suggestions.append(Suggestion(
                    id=f"suggestion-priority-cascade-{project_id}",
                    project_id=project_id,
                    type="priority",
                    message="Suggested work order based on priorities and resolved dependencies.",
                    data={
                        "suggested_tile_ids": [t.id for t in cascading_tiles],
                        "reason": "priority_with_dependencies"
                    }
                ))

        if done_tiles:
            completion_rate = len(done_tiles) / len(tiles) * 100
            if completion_rate >= 80 and todo_tiles:
                suggestions.append(Suggestion(
                    id=f"suggestion-priority-almost-done-{project_id}",
                    project_id=project_id,
                    type="priority",
                    message=f"Project is {completion_rate:.0f}% complete. {len(todo_tiles)} tasks remaining.",
                    data={
                        "completion_rate": completion_rate,
                        "remaining_tiles": len(todo_tiles)
                    }
                ))

        return suggestions
