from collections import defaultdict
from typing import List, Dict, Any
from app.api.analyze import TileInput, Suggestion


class ResourceAllocator:
    def suggest(self, tiles: List[TileInput]) -> List[Suggestion]:
        suggestions = []
        project_id = ""
        if tiles:
            project_id = getattr(tiles[0], 'project_id', '') or ""

        assignee_workload: Dict[str, List[TileInput]] = defaultdict(list)
        for tile in tiles:
            if tile.assignee_id:
                assignee_workload[tile.assignee_id].append(tile)

        overloaded_assignees = []
        for assignee_id, assigned_tiles in assignee_workload.items():
            in_progress_count = sum(1 for t in assigned_tiles if t.status == "in_progress")
            if in_progress_count >= 3:
                overloaded_assignees.append({
                    "assignee_id": assignee_id,
                    "in_progress_count": in_progress_count,
                    "total_count": len(assigned_tiles)
                })

        if overloaded_assignees:
            suggestions.append(Suggestion(
                id=f"suggestion-resource-overloaded-{project_id}",
                project_id=project_id,
                type="resource_allocation",
                message=f"{len(overloaded_assignees)} team member(s) have 3+ tasks in progress. Consider redistributing work.",
                data={"overloaded_assignees": overloaded_assignees}
            ))

        idle_assignees = []
        for assignee_id, assigned_tiles in assignee_workload.items():
            has_in_progress = any(t.status == "in_progress" for t in assigned_tiles)
            if not has_in_progress and assigned_tiles:
                idle_assignees.append({
                    "assignee_id": assignee_id,
                    "todo_count": sum(1 for t in assigned_tiles if t.status == "todo"),
                    "done_count": sum(1 for t in assigned_tiles if t.status == "done")
                })

        if idle_assignees:
            suggestions.append(Suggestion(
                id=f"suggestion-resource-idle-{project_id}",
                project_id=project_id,
                type="resource_allocation",
                message=f"{len(idle_assignees)} team member(s) have no tasks in progress.",
                data={"idle_assignees": idle_assignees}
            ))

        unassigned_tiles = [t for t in tiles if not t.assignee_id and t.status == "todo"]
        if unassigned_tiles:
            suggestions.append(Suggestion(
                id=f"suggestion-resource-unassigned-{project_id}",
                project_id=project_id,
                type="resource_allocation",
                message=f"{len(unassigned_tiles)} task(s) are not assigned to anyone.",
                data={"unassigned_tile_ids": [t.id for t in unassigned_tiles]}
            ))

        if assignee_workload:
            avg_workload = sum(len(tiles) for tiles in assignee_workload.values()) / len(assignee_workload)
            workload_imbalance: Dict[str, float] = {}
            for assignee_id, assigned_tiles in assignee_workload.items():
                deviation = len(assigned_tiles) - avg_workload
                if abs(deviation) >= 2:
                    workload_imbalance[assignee_id] = deviation

            if workload_imbalance:
                suggestions.append(Suggestion(
                    id=f"suggestion-resource-balance-{project_id}",
                    project_id=project_id,
                    type="resource_allocation",
                    message="Workload is unevenly distributed among team members.",
                    data={
                        "avg_workload": avg_workload,
                        "imbalance": workload_imbalance
                    }
                ))

        return suggestions
