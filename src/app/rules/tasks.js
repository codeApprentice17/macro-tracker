// Business rules take what they need as arguments and touch no page or database, so they test easily.

export const taskProblem = ({ title }) => (title ? "" : "Enter the task.");

// Soonest first, and tasks without a date last
export const sortTasks = (tasks) =>
  [...tasks].sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.title.localeCompare(b.title));
