---
name: "Color Contrast Checker Maintenance Workflow"
description: "Instructions for correctly planning and implementing new features for this project."
---

# `SKILL.md` - Maintenance Workflow

This skill defines the structured workflow you must follow to maintain the integrity of the `ColorContrastChecker` application.

## 1. Planning Phase (Mandatory)

Before writing any application code for a new feature request:

- Review `.antigravityrules` and `GEMINI.md`.
- Detail the exact components to be modified in `implementation_plan.md`.
- Create a specific checklist in `task.md`.
- **STOP AND WAIT:** Use `notify_user` and state you await user approval of the plan.

## 2. Execution Phase (Post-Approval)

Once the user confirms the plan:

- Keep the component self-contained.
- Utilize only existing Tailwind CSS utilities. Do not introduce raw CSS.
- Ensure state behaves predictably (e.g. parse shorthand HEX mathematically).

## 3. Verification

- **Never perform experimental or generic `npm audit fix` executions.**
- Verify compilation strictly via `npm run build`.
- Final visual/focus validation is ultimately performed by the user.
