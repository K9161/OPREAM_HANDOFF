# OPREAM — Frontend Design System

## Brand and surfaces

| Token | Value | Usage |
|---|---|---|
| `--opream-primary` | `#1d4ed8` | Primary actions and links |
| `--opream-primary-dark` | `#1e3a8a` | Deep administrative backgrounds |
| `--opream-teal` | `#0f766e` | Institutional accents and success states |
| `--opream-surface` | `#ffffff` | Cards and panels |
| `--opream-background` | `#faf9ff` | Application background |
| `--opream-border` | `#e2e8f0` | Dividers and controls |
| `--opream-text` | `#1e293b` | Primary text |
| `--opream-muted` | `#64748b` | Secondary text |
| `--opream-danger` | `#b91c1c` | Destructive and error states |
| `--opream-success` | `#047857` | Successful outcomes |

## Typography

- Typeface: IBM Plex Sans
- Dashboard body: 15px baseline
- Small metadata: 12–13px
- Page titles: 20–30px
- Page headings and modal titles: semibold or bold
- English and Arabic layouts are supported through `dir`.

## Controls

- Buttons use clear default, hover, disabled, and loading states.
- Form fields use visible labels, 12px+ border contrast, and focus rings.
- Password fields provide show/hide actions.
- Destructive actions use confirmation dialogs.
- Tables and cards remain readable at 320px viewport width.

## Reusable states

`StateComponents.jsx` provides:

- `LoadingState`
- `EmptyState`
- `ErrorState`

These components should be used across API-backed modules to avoid inconsistent loading, empty, and error presentation.
