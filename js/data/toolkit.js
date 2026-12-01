import { confirmed, toolkitGroups, toolkitTools } from "./content.js";

export const groups = confirmed(toolkitGroups);
export const tools = confirmed(toolkitTools);

export function toolsFor(groupId) {
  return tools.filter((tool) => tool.group === groupId);
}
